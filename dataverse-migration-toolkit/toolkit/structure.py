"""Step 1. Is the target built like the source? Adds missing columns only when asked."""
from .files import write_csv
from .rules import ORDER

SKIP = ("LogicalName", "@odata.type")


def compare(source, target):
    found = []
    for table in ORDER:
        a, b = source.table(table), target.table(table)
        if b is None:
            found.append([table, "", "Table is missing", "", ""])
            continue
        for name, col in a["columns"].items():
            other = b["columns"].get(name)
            if other is None:
                found.append([table, name, "Column is missing", col["AttributeType"], ""])
                continue
            for key, value in col.items():
                if key not in SKIP and other.get(key) != value:
                    found.append([table, name, key + " is different", value, other.get(key)])
        for name in b["columns"].keys() - a["columns"].keys():
            found.append([table, name, "Only in the target", "", b["columns"][name]["AttributeType"]])
        for name in a["links"].keys() - b["links"].keys():
            found.append([table, name, "Link is missing", a["links"][name]["to"], ""])
    return found


def run(ctx, apply=False):
    ctx.say("Comparing %d tables, %s with %s" % (len(ORDER), ctx.source.name, ctx.target.name))
    found = compare(ctx.source, ctx.target)
    for table, column, what, a, b in found:
        ctx.say("  %-18s %-18s %-24s %s%s" % (table, column, what, a, " -> %s" % b if b not in ("", None) else ""))
    ctx.say("%d difference(s). List: %s" % (len(found), write_csv(ctx.out / "1_structure.csv",
                                                                 ["table", "column", "difference", "source", "target"], found)))
    missing = [x for x in found if x[2] == "Column is missing"]
    if missing and not apply:
        ctx.say("Nothing changed. Add --apply to create the missing columns. Existing columns are never changed.")
    for table, column, *_ in missing if apply else []:
        result = ctx.target.add_column(table, ctx.source.table(table)["columns"][column])
        ctx.log("ADD_COLUMN", table, column, "", result)
        ctx.say("  created %s.%s: %s" % (table, column, result))
    return found
