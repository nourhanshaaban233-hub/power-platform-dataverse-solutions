"""Steps 3 and 4. Copy what the dry run marks CREATE, count the result, and take the copy out again if needed."""
import csv
import json
from concurrent.futures import ThreadPoolExecutor

from .client import Stopped
from .plan import Plan
from .rules import BATCH, FILL_LATER, LABEL, ORDER, THREADS, too_many

CREATED = "3_created_rows.csv"


def created_rows(ctx):
    path = ctx.out / CREATED
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _note(ctx, name, head, rows):
    path, new = ctx.out / name, not (ctx.out / name).exists()
    with open(path, "a", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows(([head] if new else []) + rows)


def body_for(plan, table, row):
    """The row as the target needs it: same ID, columns both sides have, links to the target's own rows."""
    a, b = plan.source.table(table), plan.target.table(table)
    body = {b["id"]: row[a["id"]]}
    body.update({c: row[c] for c in a["columns"] if c in b["columns"] and c != a["id"] and row.get(c) is not None})
    body.update({b["links"][column]["nav"] + "@odata.bind": "/%s(%s)" % (plan.target.table(to)["set"], goes_to)
                 for column, to, _, goes_to, _ in plan.links(table, row) if goes_to and (table, column) not in FILL_LATER})
    return body


def _send(ctx, table, chunk):
    """Send one batch. Every row that is now in the target is written down before the next batch starts."""
    key, good, bad = ctx.target.table(table)["id"], [], []
    for body, (status, message) in zip(chunk, ctx.target.create_many(table, chunk)):
        again = "duplicate" in message.lower() and ctx.target.exists(table, body[key])
        if 0 < status < 400 or again:
            good.append(body[key])
        else:
            bad.append([table, body[key], status, message])
    with ctx.lock:
        _note(ctx, CREATED, ["time", "table", "id"], [[ctx.now(), table, i] for i in good])
        if bad:
            _note(ctx, "3_errors.csv", ["table", "id", "status", "message"], bad)
    return good, bad


def run(ctx, apply=False):
    if (ctx.out / "5_merge_backup.json").exists():
        raise Stopped("STOPPED: reports were merged after the copy. Copying now would bring the merged rows back. Run undo-merge first.")
    plan = Plan(ctx.source, ctx.target)
    todo = {t: [r for r in plan.rows[t] if plan.action(t, r) == "CREATE"] for t in ORDER}
    ctx.say("Fresh dry run: %s" % ", ".join("%s %d" % (LABEL[t].lower(), len(todo[t])) for t in ORDER))
    if not apply:
        ctx.say("Nothing changed. Add --apply to create these rows.")
        return None
    if plan.lost_columns():
        raise Stopped("STOPPED: the target has no column %s. Run structure --apply first." % ", ".join(plan.lost_columns()))
    before = {t: len(plan.there[t]) for t in ORDER}
    created, stop = {}, None
    for table in ORDER:
        bodies = [body_for(plan, table, row) for row in todo[table]]
        chunks = [bodies[i:i + BATCH] for i in range(0, len(bodies), BATCH)]
        good, bad = _send(ctx, table, chunks[0]) if chunks else ([], [])      # the first batch goes alone
        if bad and not good:
            stop = "%s: the first batch failed completely (%s)" % (LABEL[table], bad[0][3])
        elif chunks[1:]:
            with ThreadPoolExecutor(THREADS) as pool:
                for g, b in pool.map(lambda c: _send(ctx, table, c), chunks[1:]):
                    good, bad = good + g, bad + b
        if not stop and too_many(len(bad), len(bodies)):
            stop = "%s: %d rows failed (first: %s)" % (LABEL[table], len(bad), bad[0][3])
        created[table] = good
        ctx.log("COPY", table, "%d rows planned" % len(bodies), "%d batches" % len(chunks), "%d created, %d errors" % (len(good), len(bad)))
        ctx.say("  %-12s planned %4d   created %4d   errors %d" % (LABEL[table], len(bodies), len(good), len(bad)))
        if stop:
            ctx.log("STOPPED", table, "", "", stop)
            break
    if not stop:
        for table, column in FILL_LATER:
            _fill(ctx, plan, table, column)
    fine = _count(ctx, before, created)
    if stop:
        raise Stopped("STOPPED: %s. The rows created so far are in %s, undo-copy removes them." % (stop, CREATED))
    ctx.say("Copy finished. %s" % ("Every count is right." if fine else "CHECK the counts above."))
    return created


def _fill(ctx, plan, table, column):
    """The links left for the end. Only on rows this copy created, also in an earlier run that was stopped."""
    a, b = plan.source.table(table), ctx.target.table(table)
    to, nav, value = b["links"][column]["to"], b["links"][column]["nav"], "_%s_value" % column
    mine, files = {r["id"] for r in created_rows(ctx) if r["table"] == table}, {r[ctx.target.table(to)["id"]] for r in ctx.target.rows(to)}
    empty = {r[b["id"]] for r in ctx.target.rows(table) if r[b["id"]] in mine and not r.get(value)}
    wanted = [(r[a["id"]], r[value]) for r in plan.rows[table] if r[a["id"]] in empty and r.get(value)]
    results = [ctx.target.change("PATCH", table, row_id, {nav + "@odata.bind": "/%s(%s)" % (ctx.target.table(to)["set"], goes_to)})
               for row_id, goes_to in wanted if goes_to in files]
    ctx.log("FILL_LINK", table, column, "", "%d of %d" % (results.count("OK"), len(wanted)))
    ctx.say("  latest file filled on %d of %d submissions" % (results.count("OK"), len(wanted)))


def _count(ctx, before, created):
    fine = True
    for table in [t for t in ORDER if t in created]:
        now, expected = len(ctx.target.rows(table, [ctx.target.table(table)["id"]])), before[table] + len(created[table])
        fine &= now == expected
        ctx.log("COUNT", table, "%d rows now" % now, "%d expected" % expected, "OK" if now == expected else "DIFFERENT")
        ctx.say("  %-12s rows now %4d   expected %4d   %s" % (LABEL[table], now, expected, "OK" if now == expected else "<-- CHECK"))
    return fine


def undo(ctx, apply=False):
    """Remove only rows the copy created. Stops if anything else has started to use them."""
    if (ctx.out / "5_merge_backup.json").exists():
        raise Stopped("STOPPED: reports were merged after the copy. Run undo-merge first.")
    if not created_rows(ctx):
        raise Stopped("There is no copy to undo.")
    mine = {t: {r["id"] for r in created_rows(ctx) if r["table"] == t} for t in ORDER}
    now = {t: [r for r in ctx.target.rows(t)] for t in ORDER}
    here = {t: [r for r in now[t] if r[ctx.target.table(t)["id"]] in mine[t]] for t in ORDER}
    ctx.say("Created by the copy and still there: %s" % ", ".join("%s %d" % (LABEL[t].lower(), len(here[t])) for t in ORDER))
    used = [(t, r[ctx.target.table(t)["name"]]) for t in ORDER for r in now[t] if r[ctx.target.table(t)["id"]] not in mine[t]
            for c, link in ctx.target.table(t)["links"].items() if link["to"] in ORDER and r.get("_%s_value" % c) in mine[link["to"]]]
    if used:
        raise Stopped("STOPPED: %d newer row(s) use the copied rows, for example '%s'. Nothing was removed." % (len(used), used[0][1]))
    if not apply:
        ctx.say("Nothing changed. Add --apply to remove them, children first.")
        return None
    backup = ctx.out / "4_undo_copy_backup.json"
    backup.write_text(json.dumps(here, ensure_ascii=False, indent=1), encoding="utf-8")
    assert {t: len(v) for t, v in json.loads(backup.read_text(encoding="utf-8")).items()} == {t: len(v) for t, v in here.items()}
    ctx.say("  backup saved and read back: %s" % backup.name)
    failed = 0
    for table in reversed(ORDER):
        key = ctx.target.table(table)["id"]
        with ThreadPoolExecutor(THREADS) as pool:
            results = list(pool.map(lambda r: ctx.target.change("DELETE", table, r[key]), here[table]))
        failed += len(results) - results.count("OK")
        ctx.log("UNDO_COPY", table, "%d rows" % len(results), "", "%d removed" % results.count("OK"))
        ctx.say("  %-12s removed %d of %d" % (LABEL[table], results.count("OK"), len(results)))
    if failed:
        raise Stopped("STOPPED: %d row(s) could not be removed. Run undo-copy again." % failed)
    (ctx.out / CREATED).rename(ctx.out / CREATED.replace(".csv", "_undone_%s.csv" % ctx.now().replace(":", "")))
    ctx.say("The target is back to the rows it had before the copy.")
    return here
