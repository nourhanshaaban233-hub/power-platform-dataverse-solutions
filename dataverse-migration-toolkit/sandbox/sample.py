"""Invented data for two environments: Test holds the new work, Live already holds a part of it under other IDs."""
import uuid

make_id = lambda *parts: str(uuid.uuid5(uuid.NAMESPACE_URL, "sandbox/" + "/".join(map(str, parts))))
TEXT, WHOLE = "String", "Integer"

# table: (set name, key, name column, {column: (type, longest text)}, {link column: table it points to})
TABLES = {
    "demo_department": ("demo_departments", "demo_departmentid", "demo_name", {"demo_name": (TEXT, 100)}, {}),
    "demo_position": ("demo_positions", "demo_positionid", "demo_name", {"demo_name": (TEXT, 100)}, {}),
    "systemuser": ("systemusers", "systemuserid", "fullname", {"fullname": (TEXT, 100), "internalemailaddress": (TEXT, 100)}, {}),
    "demo_channelplan": ("demo_channelplans", "demo_channelplanid", "demo_name",
                         {"demo_name": (TEXT, 200), "demo_team": (TEXT, 100), "demo_channel": (TEXT, 100), "demo_sourcerow": (WHOLE, None)}, {}),
    "demo_folder": ("demo_folders", "demo_folderid", "demo_name", {"demo_name": (TEXT, 200), "demo_path": (TEXT, 400)},
                    {"demo_plan": "demo_channelplan", "demo_owner": "demo_position"}),
    "demo_report": ("demo_reports", "demo_reportid", "demo_name",
                    {"demo_name": (TEXT, 200), "demo_key": (TEXT, 200), "demo_frequency": (TEXT, 20), "demo_reviewday": (TEXT, 20)},
                    {"demo_folder": "demo_folder", "demo_department": "demo_department", "demo_sentby": "demo_position"}),
    "demo_submission": ("demo_submissions", "demo_submissionid", "demo_name", {"demo_name": (TEXT, 200), "demo_status": (TEXT, 20)},
                        {"demo_report": "demo_report", "demo_submittedby": "systemuser", "demo_latestfile": "demo_file"}),
    "demo_file": ("demo_files", "demo_fileid", "demo_name", {"demo_name": (TEXT, 200), "demo_version": (WHOLE, None)},
                  {"demo_submission": "demo_submission"}),
}
TEAMS = {"People": ["General", "Hiring", "Training", "Shifts"], "Quality": ["General", "Audits", "Policies"], "Finance": ["General", "Budgets"]}
FOLDERS = {"General": ["Plans", "Minutes"], "Hiring": ["Interviews", "Offers", "Reports"], "Training": ["Courses", "Attendance", "Reports"],
           "Shifts": ["Rosters", "Handover", "Reports"], "Audits": ["Checklists", "Findings", "Reports"], "Policies": ["Drafts", "Approved"],
           "Budgets": ["Plans", "Reports"]}
# team, channel, folder, report, period letter, how many rows, how often, sent by
REPORTS = [("People", "Shifts", "Handover", "Shift Handover", "D", 26, "Daily", "Shift Lead"),
           ("People", "Shifts", "Reports", "Staffing Report", "W", 4, "Weekly", "Shift Lead"),
           ("Quality", "Audits", "Reports", "Audit Summary", "Q", 4, "Quarterly", "Quality Lead"),
           ("People", "Hiring", "Reports", "Open Positions", "", 1, "Monthly", "Hiring Lead"),
           ("People", "Training", "Reports", "Course Results", "", 1, "Monthly", "Training Lead"),
           ("People", "Training", "Attendance", "Attendance List", "", 1, "Weekly", "Training Lead"),
           ("Quality", "Audits", "Findings", "Open Findings", "", 1, "Weekly", "Quality Lead"),
           ("Quality", "Policies", "Approved", "Policy Register", "", 1, "Quarterly", "Policy Owner"),
           ("People", "Hiring", "Offers", "Offer Tracker W2 W1", "", 1, "Weekly", "Hiring Lead"),
           ("Finance", "Budgets", "Reports", "Budget Report", "", 1, "Monthly", "Finance Lead")]
OWNER = {"Hiring": "Hiring Lead", "Training": "Training Lead", "Shifts": "Shift Lead", "Audits": "Quality Lead", "Policies": "Policy Owner",
         "Budgets": "Finance Lead"}
PEOPLE = ["Lina Haddad", "Omar Nasser", "Sara Kamal", "Adam Fouad"]


def structure(env):
    tables = {}
    for table, (set_name, key, name, columns, links) in TABLES.items():
        cols = {key: {"LogicalName": key, "AttributeType": "Uniqueidentifier"}}
        for c, (kind, longest) in columns.items():
            cols[c] = {"LogicalName": c, "AttributeType": kind, "@odata.type": "Microsoft.Dynamics.CRM.%sAttributeMetadata" % kind,
                       **({"MaxLength": longest} if longest else {})}
        tables[table] = {"set": set_name, "id": key, "name": name, "columns": cols, "links": dict(links)}
    if env == "Live":                                           # Live is a little behind
        del tables["demo_report"]["columns"]["demo_reviewday"]
        tables["demo_folder"]["columns"]["demo_path"]["MaxLength"] = 250
    return tables


def rows(env):
    data = {t: {} for t in TABLES}

    def add(table, row_id, **values):
        data[table][row_id] = {TABLES[table][1]: row_id, "createdon": "2026-01-05T08:00:00Z", **values}
        return row_id
    test = env == "Test"
    # Outside tables: the same things, other IDs. Two rows with one name, and one position that is not in Live.
    department = {n: add("demo_department", make_id(env, "department", n), demo_name=n) for n in TEAMS}
    positions = ["Shift Lead", "Quality Lead", "Hiring Lead", "Training Lead", "Finance Lead"] + (["Policy Owner"] if test else [])
    position = {n: add("demo_position", make_id(env, "position", n), demo_name=n) for n in positions}
    if not test:
        add("demo_position", make_id(env, "position", "Training Lead", 2), demo_name="Training lead")
    users = {n: add("systemuser", make_id(env, "user", n), fullname=n, internalemailaddress=n.lower().replace(" ", ".") + "@example.com")
             for n in PEOPLE}

    plan, number = {}, 0
    for team, channels in TEAMS.items():
        for channel in channels:
            number += 1
            plan[team, channel] = make_id("plan", team, channel)
            if test:
                add("demo_channelplan", plan[team, channel], demo_name="%s | %s" % (team, channel), demo_team=team,
                    demo_channel=channel, demo_sourcerow=number)
    if not test:
        live = [(plan["People", "General"], "People", "General", 1),                       # same ID
                (make_id("live-plan", 1), "People", "Recruitment", 2),                      # renamed, same source row
                (make_id("live-plan", 2), "Quality", "General", None),                      # same names
                (make_id("live-plan", 3), "Quality", "Policies", None), (make_id("live-plan", 4), "Quality", "policies", None),
                (make_id("live-plan", 5), "Finance", "General", None)]
        for row_id, team, channel, source_row in live:
            add("demo_channelplan", row_id, demo_name="%s | %s" % (team, channel), demo_team=team, demo_channel=channel, demo_sourcerow=source_row)
        for name in FOLDERS["General"]:
            add("demo_folder", make_id("folder", "People", "General", name), demo_name=name, demo_path="General/" + name, demo_plan=plan["People", "General"])
        old = make_id("folder", "People", "General", "Minutes")
        add("demo_report", make_id("live-report", 1), demo_name="Staffing Report", demo_key="Staffing Report", demo_frequency="Yearly",
            demo_folder=old, demo_department=department["People"])                          # its key is already in use
        return data

    for team, channels in TEAMS.items():
        for channel in channels:
            for name in FOLDERS[channel]:
                add("demo_folder", make_id("folder", team, channel, name), demo_name=name, demo_path="%s/%s" % (channel, name),
                    demo_plan=plan[team, channel], demo_owner=position.get(OWNER.get(channel)))
    day = 0
    for team, channel, folder, name, letter, many, often, sent_by in REPORTS:
        for i in range(1, many + 1):
            full = "%s %s%d" % (name, letter, i) if letter else name
            report = add("demo_report", make_id("report", team, full), demo_name=full, demo_key=full, demo_frequency=often,
                         demo_reviewday="Sunday" if often == "Weekly" else None, demo_folder=make_id("folder", team, channel, folder),
                         demo_department=department[team], demo_sentby=position[sent_by])
            for n in range(1, {"D": 5, "W": 4, "Q": 3}.get(letter, 6) + (1 if i == 2 else 0)):
                day += 1
                who = PEOPLE[day % len(PEOPLE)]
                sent = make_id("submission", full, n)
                last = make_id("file", full, n, 2 if n % 3 == 0 else 1)
                add("demo_submission", sent, demo_name="%s, sent %d" % (full, n), demo_status=["Approved", "Approved", "Submitted"][n % 3],
                    demo_report=report, demo_submittedby=users[who], demo_latestfile=last)
                for version in range(1, 3 if n % 3 == 0 else 2):
                    add("demo_file", make_id("file", full, n, version), demo_name="%s %d v%d.xlsx" % (full, n, version), demo_version=version, demo_submission=sent)
    return data


def world():
    return {env: {"tables": structure(env), "rows": rows(env)} for env in ("Test", "Live")}
