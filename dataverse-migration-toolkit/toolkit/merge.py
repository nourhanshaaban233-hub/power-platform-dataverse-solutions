"""Steps 5 and 6. One report stored as many rows (D1...D26, W1...W4) becomes one report, with a full way back."""
import json
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor

from .client import SHOWN, Stopped
from .files import write_book
from .rules import KIND, PERIOD, THREADS, same, without_period

REPORT, SUBMISSION = "demo_report", "demo_submission"
BACKUP = "5_merge_backup.json"
NOT_COMPARED = {"demo_reportid", "demo_name", "demo_key", "createdon"}


class Merge:
    def __init__(self, env):
        self.reports, self.submissions = env.rows(REPORT), env.rows(SUBMISSION)
        self.count = Counter(s.get("_demo_report_value") for s in self.submissions)
        sets, self.left = defaultdict(list), []
        for r in self.reports:
            periods = PERIOD.findall(r["demo_name"])
            if len(periods) > 1:
                self.left.append([r["demo_name"], "Two period words in the name"])
            elif periods:
                sets[self._same_report(r, periods[0][0].upper())].append(r)
        self.left += [[v[0]["demo_name"], "No other row belongs to it"] for v in sets.values() if len(v) == 1]
        in_a_set = {r["demo_reportid"] for v in sets.values() if len(v) > 1 for r in v}
        used = {same(r["demo_key"]) for r in self.reports if r["demo_reportid"] not in in_a_set}
        self.sets = [self._decide(v, used) for v in sets.values() if len(v) > 1]
        self.moves = [{"submission": s["demo_submissionid"], "from": s["_demo_report_value"], "to": g["keep"]["demo_reportid"]}
                      for g in self.sets for s in self.submissions
                      if s.get("_demo_report_value") in {r["demo_reportid"] for r in g["go"]}]

    @staticmethod
    def _same_report(row, kind):
        """Rows are one report only when the name without its period and every other column and link are equal."""
        rest = tuple(sorted((k, str(v)) for k, v in row.items() if "@" not in k and k not in NOT_COMPARED and v is not None))
        return same(without_period(row["demo_name"])), kind, rest

    def _decide(self, rows, used):
        number = lambda r: int(PERIOD.search(r["demo_name"]).group(2))
        rows.sort(key=lambda r: (-self.count[r["demo_reportid"]], number(r)))           # keep the row people used most
        keep, name, key = rows[0], without_period(rows[0]["demo_name"]), without_period(rows[0]["demo_key"])
        clash = same(key) in used
        if clash:
            key = "%s - %s" % (key, keep.get("_demo_folder_value" + SHOWN) or "copy")
        used.add(same(key))
        return {"keep": keep, "go": rows[1:], "name": name, "key": key, "clash": clash,
                "kind": KIND[PERIOD.search(keep["demo_name"]).group(1).upper()]}


def run(ctx, apply=False):
    if (ctx.out / BACKUP).exists():
        raise Stopped("STOPPED: a merge is already in place. Run undo-merge before a new one.")
    m, env = Merge(ctx.target), ctx.target
    go = [r for g in m.sets for r in g["go"]]
    ctx.say("%s: %d reports, %d of them are really %d" % (env.name, len(m.reports), len(go) + len(m.sets), len(m.sets)))
    for g in m.sets:
        ctx.say("  %-26s %2d rows, one per %-9s -> 1%s" % (g["name"], len(g["go"]) + 1, g["kind"], "   key changed, it was in use" if g["clash"] else ""))
    ctx.say("  submissions to move: %d. Left as it is: %d" % (len(m.moves), len(m.left)))
    book = write_book(ctx.out / "5_merge_plan.xlsx", {
        "Keep": (["Name now", "New name", "New key", "Rows in the set", "Key was in use"],
                 [[g["keep"]["demo_name"], g["name"], g["key"], len(g["go"]) + 1, "Yes" if g["clash"] else ""] for g in m.sets]),
        "Would go": (["Name", "Becomes part of", "Submissions to move first"],
                     [[r["demo_name"], g["name"], m.count[r["demo_reportid"]]] for g in m.sets for r in g["go"]]),
        "Left as it is": (["Name", "Why"], m.left)}, mark=lambda title, row: title == "Would go" and row[2] > 0)
    if not m.sets:
        ctx.say("Nothing to merge.")
        return m
    if not apply:
        ctx.say("Nothing changed. Read %s, then add --apply." % book)
        return m
    _save_backup(ctx, m, go)
    in_backup, may_go = {r["demo_reportid"] for g in m.sets for r in [g["keep"], *g["go"]]}, {r["demo_reportid"] for r in go}

    results = [env.change("PATCH", REPORT, g["keep"]["demo_reportid"], {"demo_name": g["name"], "demo_key": g["key"]}) for g in m.sets]
    for g, r in zip(m.sets, results):
        ctx.log("RENAME", REPORT, g["keep"]["demo_name"], g["name"], r)
    _all_fine(results, "rename", "Nothing was deleted")
    nav, target = env.table(SUBMISSION)["links"]["demo_report"]["nav"], env.table(REPORT)["set"]
    results = [env.change("PATCH", SUBMISSION, x["submission"], {nav + "@odata.bind": "/%s(%s)" % (target, x["to"])}) for x in m.moves]
    ctx.log("MOVE", SUBMISSION, "%d submissions" % len(m.moves), "to the report that stays", "%d moved" % results.count("OK"))
    _all_fine(results, "move of submissions", "Nothing was deleted")
    ctx.say("  renamed %d, moved %d submissions" % (len(m.sets), len(m.moves)))

    # Read again: the plan is some seconds old, and a new submission may have arrived.
    still = [s for s in env.rows(SUBMISSION) if s.get("_demo_report_value") in may_go]
    if still:
        raise Stopped("STOPPED: %d submission(s) still use a report that would go. Nothing was deleted." % len(still))

    def delete(row):
        if row["demo_reportid"] not in may_go or row["demo_reportid"] not in in_backup:
            raise Stopped("STOPPED by guard: %s is not in the backup" % row["demo_name"])
        return env.change("DELETE", REPORT, row["demo_reportid"])
    with ThreadPoolExecutor(THREADS) as pool:
        results = list(pool.map(delete, go))
    for r, result in zip(go, results):
        ctx.log("DELETE", REPORT, r["demo_name"], "", result)
    _all_fine(results, "delete", "Run undo-merge")
    ctx.say("  deleted %d rows. Reports now: %d" % (len(go), len(env.rows(REPORT, ["demo_reportid"]))))
    return m


def _save_backup(ctx, m, go):
    """Every column of every row that will change. The file is read back before the first write."""
    data = {"environment": ctx.target.identity, "time": ctx.now(), "rows": [r for g in m.sets for r in [g["keep"], *g["go"]]],
            "kept": [g["keep"]["demo_reportid"] for g in m.sets], "deleted": [r["demo_reportid"] for r in go], "moved": m.moves}
    path = ctx.out / BACKUP
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    back = {r["demo_reportid"] for r in json.loads(path.read_text(encoding="utf-8"))["rows"]}
    if back != set(data["kept"]) | set(data["deleted"]):
        raise Stopped("STOPPED: the backup is not complete. Nothing was changed.")
    ctx.log("BACKUP", REPORT, "%d rows" % len(back), BACKUP, "OK")
    ctx.say("  backup saved and read back: %d rows in %s" % (len(back), BACKUP))


def _all_fine(results, what, then):
    if results.count("OK") != len(results):
        first = next(r for r in results if r != "OK")
        raise Stopped("STOPPED: %s failed for %d row(s) (%s). %s." % (what, len(results) - results.count("OK"), first, then))


def undo(ctx, apply=False):
    path, env = ctx.out / BACKUP, ctx.target
    if not path.exists():
        raise Stopped("There is no merge to undo.")
    data = json.loads(path.read_text(encoding="utf-8"))
    if data["environment"] != env.identity:
        raise Stopped("STOPPED: this backup belongs to another environment.")
    rows, t = {r["demo_reportid"]: r for r in data["rows"]}, env.table(REPORT)
    ctx.say("From the backup: create again %d, rename back %d, move back %d submissions" % (len(data["deleted"]), len(data["kept"]), len(data["moved"])))
    if not apply:
        ctx.say("Nothing changed. Add --apply.")
        return None

    def body(r):
        b = {c: r[c] for c in [t["id"], *t["columns"]] if r.get(c) is not None}
        b.update({info["nav"] + "@odata.bind": "/%s(%s)" % (env.table(info["to"])["set"], r["_%s_value" % c])
                  for c, info in t["links"].items() if r.get("_%s_value" % c)})
        return b
    here = {r["demo_reportid"] for r in env.rows(REPORT, ["demo_reportid"])}
    bodies = [body(rows[i]) for i in data["deleted"] if i not in here]                   # safe to run twice
    names = [env.change("PATCH", REPORT, i, {c: rows[i][c] for c in ("demo_name", "demo_key")}) for i in data["kept"]]
    _all_fine(names, "rename back", "Run undo-merge again")
    made = env.create_many(REPORT, bodies) if bodies else []
    _all_fine(["OK" if 0 < s < 400 else msg for s, msg in made], "create again", "Run undo-merge again")
    nav = env.table(SUBMISSION)["links"]["demo_report"]["nav"]
    moved = [env.change("PATCH", SUBMISSION, x["submission"], {nav + "@odata.bind": "/%s(%s)" % (t["set"], x["from"])}) for x in data["moved"]]
    _all_fine(moved, "move back", "Run undo-merge again")
    ctx.log("UNDO_MERGE", REPORT, "%d rows back" % len(made), "%d renamed back, %d submissions back" % (len(names), len(moved)), "OK")
    path.rename(ctx.out / BACKUP.replace(".json", "_undone_%s.json" % ctx.now().replace(":", "")))
    ctx.say("  created again %d with their old IDs, renamed back %d, moved back %d" % (len(made), len(names), len(moved)))
    return data
