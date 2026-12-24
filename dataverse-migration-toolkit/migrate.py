"""Move rows from one Dataverse environment to another. Every step is a dry run until you add --apply.

    python migrate.py structure      compare the tables of the two environments
    python migrate.py dry-run        decide what happens to each row, and write the list
    python migrate.py copy           create the missing rows, then count them
    python migrate.py undo-copy      remove only what the copy created
    python migrate.py merge          turn D1...D26 or W1...W4 into one report
    python migrate.py undo-merge     put every merged row back from the backup
    python migrate.py change-log     one workbook with everything that was changed
    python migrate.py reset          start the practice data again

Without settings it works on invented practice data on this computer.
"""
import argparse
import csv
import datetime
import json
import os
import pathlib
import sys
import threading
from collections import Counter

from toolkit import copy, merge, plan, structure
from toolkit.client import Dataverse, Stopped
from toolkit.files import write_book
from toolkit.rules import ORDER

HERE = pathlib.Path(__file__).resolve().parent
MAY_WRITE = {"structure": ORDER, "copy": ORDER, "undo-copy": ORDER, "merge": ["demo_report", "demo_submission"],
             "undo-merge": ["demo_report", "demo_submission"]}
STEPS = ["structure", "dry-run", "copy", "undo-copy", "merge", "undo-merge", "change-log", "reset"]


class Context:
    """What every step needs: the two environments, the output folder, the log and the screen."""

    def __init__(self, step, source, target, out, apply=False, say=print):
        writable = MAY_WRITE.get(step, ()) if apply else ()
        self.step, self.out, self.say, self.lock = step, pathlib.Path(out), say, threading.Lock()
        self.source, self.target = Dataverse("Test", *source), Dataverse("Live", *target, writable=writable)
        self.out.mkdir(exist_ok=True)

    @staticmethod
    def now():
        return datetime.datetime.now().isoformat(timespec="seconds")

    def log(self, action, table, before, after, result):
        path = self.out / "change_log.csv"
        new = not path.exists()
        with self.lock, open(path, "a", newline="", encoding="utf-8") as f:
            csv.writer(f).writerows(([["time", "step", "action", "table", "before", "after", "result"]] if new else [])
                                    + [[self.now(), self.step, action, table, before, after, result]])


def change_log(ctx):
    path = ctx.out / "change_log.csv"
    if not path.exists():
        raise Stopped("Nothing has been changed yet.")
    with open(path, encoding="utf-8") as f:
        rows = list(csv.reader(f))
    count = Counter((r[1], r[2], r[3]) for r in rows[1:])
    book = write_book(ctx.out / "change_log.xlsx", {
        "Summary": (["Step", "Action", "Table", "Lines"], [[*k, n] for k, n in count.items()]), "All changes": (rows[0], rows[1:])},
        mark=lambda title, row: title == "All changes" and ("ERROR" in row[6] or row[2] == "STOPPED"))
    ctx.say("%d changes in %s" % (len(rows) - 1, book))


def run(step, ctx, apply=False):
    if step == "structure":
        return structure.run(ctx, apply)
    if step == "dry-run":
        return plan.run(ctx)
    if step == "change-log":
        return change_log(ctx)
    return {"copy": copy.run, "undo-copy": copy.undo, "merge": merge.run, "undo-merge": merge.undo}[step](ctx, apply)


def main():
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument("step", choices=STEPS)
    cli.add_argument("--apply", action="store_true", help="really write. Without it nothing changes")
    cli.add_argument("--out", default=HERE / "run", type=pathlib.Path, help="folder for lists, backups and logs")
    args = cli.parse_args()
    real = [(os.environ.get(p + "_URL"), os.environ.get(p + "_TOKEN", "")) for p in ("SOURCE", "TARGET")]
    if all(url for url, _ in real):
        if args.step == "reset":
            raise Stopped("reset is only for the practice data.")
        return run(args.step, Context(args.step, *real, args.out, args.apply), args.apply)
    if any(url for url, _ in real):
        raise Stopped("Set both SOURCE_URL and TARGET_URL, or none of them.")

    from sandbox.sample import world
    from sandbox.server import Sandbox
    args.out.mkdir(exist_ok=True)
    state = args.out / "practice_data.json"
    if args.step == "reset":
        for name in [p for p in args.out.iterdir() if p.is_file() and p.name.split("_")[0] in {"1", "2", "3", "4", "5", "change", "practice"}]:
            name.unlink()
        return print("Practice data is new again.")
    box = Sandbox(json.loads(state.read_text(encoding="utf-8")) if state.exists() else world())
    try:
        ctx = Context(args.step, (box.url + "/test",), (box.url + "/live",), args.out, args.apply)
        ctx.target.identity = "practice data"         # the practice server gets a new port each time
        run(args.step, ctx, args.apply)
    finally:
        box.close()
        state.write_text(json.dumps(box.world), encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
