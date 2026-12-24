"""Step 2. The dry run: decides what happens to every row, and writes nothing to either environment."""
from collections import Counter, defaultdict

from .client import LOGICAL, SHOWN
from .files import write_book
from .rules import FILL_LATER, FOLLOWS, LABEL, MATCH_BY, ORDER, TEAMS, same


class Plan:
    """Reads both environments fresh, then answers two questions: create this row? where does this link go?"""

    def __init__(self, source, target):
        self.source, self.target = source, target
        self.key = {t: source.table(t)["id"] for t in ORDER}
        everything = {t: source.rows(t) for t in ORDER}
        self.rows = self._in_scope(everything)
        self.moving = {t: {r[self.key[t]] for r in self.rows[t]} for t in ORDER}
        self.there = {t: {r[self.key[t]] for r in target.rows(t, [self.key[t]])} for t in ORDER}
        self.channel, self.why = self._match_channels(everything["demo_channelplan"])
        self._outside = {}

    def _in_scope(self, everything):
        picked = {"demo_channelplan": [r for r in everything["demo_channelplan"] if same(r["demo_team"]) in TEAMS]}
        for table, (link, parent) in FOLLOWS.items():
            parents = {r[self.key[parent]] for r in picked[parent]}
            picked[table] = [r for r in everything[table] if r.get("_%s_value" % link) in parents]
        return picked

    def _match_channels(self, source_rows):
        """A channel may already be in the target with another ID: same ID, then same source row, then same names."""
        key, live = self.key["demo_channelplan"], self.target.rows("demo_channelplan")
        by_row = {r["demo_sourcerow"]: r[key] for r in live if r.get("demo_sourcerow") is not None}
        names = lambda r: (same(r["demo_team"]), same(r["demo_channel"]))
        goes_to, why = {}, {}
        for r in source_rows:
            if r[key] in self.there["demo_channelplan"]:
                goes_to[r[key]], why[r[key]] = r[key], "REUSE, same ID"
            elif r.get("demo_sourcerow") in by_row:
                goes_to[r[key]], why[r[key]] = by_row[r["demo_sourcerow"]], "REUSE, same source row"
        free = defaultdict(list)
        for r in live:
            if r[key] not in goes_to.values():
                free[names(r)].append(r[key])
        waiting = Counter(names(r) for r in source_rows if r[key] not in goes_to)
        for r in source_rows:
            if r[key] in goes_to:
                continue
            match = free[names(r)]
            if len(match) == 1 and waiting[names(r)] == 1:
                goes_to[r[key]], why[r[key]] = match.pop(), "REUSE, same names"
            elif match:
                goes_to[r[key]], why[r[key]] = None, "ASK, two channels have this name"
            elif r[key] in self.moving["demo_channelplan"]:
                goes_to[r[key]], why[r[key]] = r[key], "CREATE"
            else:
                goes_to[r[key]], why[r[key]] = None, "NOT IN THIS ROUND"
        return goes_to, why

    def lost_columns(self):
        """Columns with values that the target does not have. Their values would not be copied."""
        return ["%s.%s" % (t, c) for t in ORDER for c in self.source.table(t)["columns"]
                if c not in self.target.table(t)["columns"] and any(r.get(c) is not None for r in self.rows[t])]

    def action(self, table, row):
        row_id = row[self.key[table]]
        if table == "demo_channelplan":
            return self.why[row_id]
        return "SKIP, already there" if row_id in self.there[table] else "CREATE"

    def outside(self, table):
        """Rows of a table the move only reads, indexed by the text used to match them."""
        if table not in self._outside:
            a, b = self.source.table(table), self.target.table(table)
            text = MATCH_BY.get(table, a["name"])
            by_text = defaultdict(list)
            for r in self.target.rows(table, [b["id"], text]):
                by_text[same(r[text])].append(r[b["id"]])
            self._outside[table] = {"text": {r[a["id"]]: r[text] for r in self.source.rows(table, [a["id"], text])},
                                    "ids": {i for ids in by_text.values() for i in ids}, "by_text": by_text,
                                    "how": "e-mail" if table in MATCH_BY else "name"}
        return self._outside[table]

    def link(self, table, column, to, value):
        """Where a link must point in the target. Returns (target ID or None, reason)."""
        if (table, column) in FILL_LATER:
            return (value, "FILLED AT THE END") if value in self.moving[to] else (None, "EMPTY, its row is not in this round")
        if to == "demo_channelplan":
            return self.channel[value], "KEPT" if self.channel[value] == value else (
                "MOVED to the channel already there" if self.channel[value] else "EMPTY, " + self.why[value].lower())
        if to in ORDER:
            here = value in self.there[to] or value in self.moving[to]
            return (value, "KEPT") if here else (None, "EMPTY, its row is not in this round")
        other = self.outside(to)
        if value in other["ids"]:
            return value, "KEPT"
        match = other["by_text"].get(same(other["text"].get(value)), [])
        if len(match) == 1:
            return match[0], "MATCHED by " + other["how"]
        return None, "EMPTY, %s in the target" % ("two rows have this name" if match else "not found")

    def links(self, table, row):
        for column, info in self.source.table(table)["links"].items():
            value = row.get("_%s_value" % column)
            if value:
                to = row.get("_%s_value%s" % (column, LOGICAL)) or info["to"]
                yield column, to, value, *self.link(table, column, to, value)


def run(ctx):
    ctx.say("Reading %s and %s. This step has no permission to write." % (ctx.source.name, ctx.target.name))
    plan = Plan(ctx.source, ctx.target)
    summary, rows, empty, matched = [], [], [], {}
    for table in ORDER:
        name, actions, reasons = plan.source.table(table)["name"], Counter(), Counter()
        for row in plan.rows[table]:
            action, notes = plan.action(table, row), []
            actions[action.split(",")[0]] += 1
            for column, to, value, goes_to, reason in plan.links(table, row) if action == "CREATE" else ():
                shown = row.get("_%s_value%s" % (column, SHOWN)) or value
                reasons[reason.split(" ")[0].strip(",")] += 1
                if reason.startswith("EMPTY"):
                    empty.append([LABEL[table], row[name], column, to, shown, reason[7:]])
                    notes.append("%s: %s" % (column, reason))
                elif reason.startswith("MATCHED"):
                    matched[to, shown] = [to, shown, goes_to, reason]
            rows.append([LABEL[table], row[name], action, "; ".join(notes), row[plan.key[table]]])
        summary.append([LABEL[table], len(plan.rows[table]), actions["CREATE"], actions["SKIP"] + actions["REUSE"], actions["ASK"],
                        sum(reasons.values()) - reasons["EMPTY"], reasons["MATCHED"], reasons["EMPTY"]])
    head = ["Table", "In this round", "Create", "Already there", "Ask", "Links filled", "matched by name or e-mail", "Links left empty"]
    ctx.say("  %-12s %7s %7s %8s %5s %7s %8s %7s" % ("", "round", "create", "already", "ask", "links", "matched", "empty"))
    for s in summary:
        ctx.say("  %-12s %7d %7d %8d %5d %7d %8d %7d" % tuple(s))
    for column in plan.lost_columns():
        ctx.say("  WARNING: the target has no column %s, its values would be lost. Run structure --apply first." % column)
    book = write_book(ctx.out / "2_dry_run.xlsx", {
        "Summary": (head, summary),
        "Rows": (["Table", "Name", "What will happen", "Links left empty", "ID"], rows),
        "Links left empty": (["Table", "Row", "Column", "Points to", "Value in the source", "Why"], empty),
        "Matched": (["Table (not changed)", "Value in the source", "ID in the target", "How"], list(matched.values()))},
        mark=lambda title, row: title == "Rows" and (row[2].startswith("ASK") or bool(row[3])))
    ctx.say("Nothing changed. Read %s before the copy: yellow rows need a decision." % book)
    return summary, empty
