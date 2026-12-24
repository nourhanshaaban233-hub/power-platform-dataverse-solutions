"""The rules of this move, in one place. A new move changes this file, not the steps."""
import re

# Parents first, so a link always finds its row.
ORDER = ["demo_channelplan", "demo_folder", "demo_report", "demo_submission", "demo_file"]
LABEL = {"demo_channelplan": "Channels", "demo_folder": "Folders", "demo_report": "Reports",
         "demo_submission": "Submissions", "demo_file": "Files"}

# Which teams move in this round, and how each table follows from the one above it.
TEAMS = {"people", "quality"}
FOLLOWS = {"demo_folder": ("demo_plan", "demo_channelplan"), "demo_report": ("demo_folder", "demo_folder"),
           "demo_submission": ("demo_report", "demo_report"), "demo_file": ("demo_submission", "demo_submission")}

# A submission points to its latest file, and the file points to the submission. The first link is filled at the end.
FILL_LATER = {("demo_submission", "demo_latestfile")}

# Tables outside the move are only read. People are matched by e-mail, everything else by name.
MATCH_BY = {"systemuser": "internalemailaddress"}

BATCH = 100
THREADS = 4


def too_many(errors, planned):
    """Stop the run when more than 5 rows, or more than 1 in 100, fail."""
    return errors > max(5, planned // 100)


def same(text):
    """Compare names without caring about capitals or extra spaces."""
    return re.sub(r"\s+", " ", str(text or "")).strip().lower()


# One report stored as many rows: "X D1" ... "X D26", "X W1" ... "X W4", "X Q1", "X S1".
PERIOD = re.compile(r"(?i)(?:^|(?<=[\s_\-(]))([DWQS])\s?([0-9]{1,2})(?=$|[\s_\-)])")
KIND = {"D": "day", "W": "week", "Q": "quarter", "S": "half year"}


def without_period(name):
    return re.sub(r"\s{2,}", " ", PERIOD.sub("", name or "")).strip(" -_")
