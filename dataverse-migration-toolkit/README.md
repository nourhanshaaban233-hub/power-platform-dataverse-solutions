# 🔁 Dataverse Migration Toolkit: Move Data Without Surprises

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="overview-dark.svg">
  <img src="overview-light.svg" width="480" alt="Move data to the live system without surprises. The toolkit after a copy: every count is right. 5 steps, 2 undo steps.">
</picture>
</p>

Python scripts that move SharePoint and Teams planning data from a test system to the live one. Live is already in use, so every step looks first, writes with limits and keeps a way back.

- **Problem:** The live system already held a part of the data, under other IDs. A plain copy would make doubles and break links.
- **What I did:** Wrote Python scripts on the Dataverse Web API: a dry run for every row, a guarded copy, a backup, an undo and a change log.
- **Result:** Data moves in small rounds, team by team. Each round is read before it runs, counted after it, and can be taken back.

**[▶ Try the live demo](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html)** · **[Start the guided tour](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html?tour)** · **[Technical guide](TECHNICAL.md)**

*Python, Dataverse Web API, OData, openpyxl*

> **Work project.** The logic and rules are real. This is a small clean version: the tables, names and data are invented, and it runs on a practice database on your computer.

---

## 🧭 Five steps

```mermaid
flowchart LR
    A["<b>1 · Compare</b><br/>Built the<br/>same way?"] --> B["<b>2 · Dry run</b><br/>A person<br/>reads the list"]
    B --> C["<b>3 · Copy</b><br/>Create, then<br/>count again"]
    C --> D["<b>4 · Merge</b><br/>26 daily rows<br/>become 1 report"]
    D --> E["<b>5 · Log</b><br/>All changes<br/>in one file"]
    D -.->|Undo| C
    C -.->|Undo| B
    class A,B view
    class C,D step
    class E good
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

<p align="center"><a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html"><img src="prototype-copy.png" width="620" alt="After the copy: the terminal shows planned, created and counted rows, and the live system shows which channels were there and which were copied"></a></p>

| Question | How the toolkit answers it |
|---|---|
| **Will anything change now?** | No. Every step is a test run until you add `--apply` |
| **Is this row already in Live?** | It looks for the same ID, then the same source row, then the same names |
| **What if two rows match?** | It does not guess. The row is marked yellow for a person |
| **Can a script touch the wrong table?** | No. Each step has a short list of tables it may change. Anything else stops it |
| **Did everything arrive?** | Live is counted again after the copy and compared with the plan |
| **Can I go back?** | Yes. The copy and the merge each have an undo, with the old IDs |

## 🧩 One report, not twenty-six

A daily report was stored as 26 rows: "Shift Handover D1", "Shift Handover D2" and so on. The merge keeps one row, moves the submissions of the other 25 to it, and only then deletes them.

<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html"><img src="prototype-dry-run.png" width="49%" alt="The dry run list: rows to create, rows to use again, and yellow rows that need a decision"></a>
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html"><img src="prototype-merge.png" width="49%" alt="After the merge: 41 reports became 10, and one report holds the submissions of all days"></a>
</p>

## ▶️ Run it yourself

You need Python 3.10 or newer. Download the folder, install the one library in `requirements.txt`, and run the steps. Nothing leaves your computer.

| Order | Command | What you get |
|---:|---|---|
| 1 | `python migrate.py structure --apply` | The missing column is added to Live |
| 2 | `python migrate.py dry-run` | `2_dry_run.xlsx`, the list to read |
| 3 | `python migrate.py copy --apply` | 410 new rows, counted |
| 4 | `python migrate.py merge --apply` | 41 reports become 10, with a backup |
| 5 | `python migrate.py undo-merge --apply` | The 31 deleted rows are back |
| 6 | `python migrate.py undo-copy --apply` | Live is as it was |
| 7 | `python migrate.py change-log` | `change_log.xlsx`, every change |

The **[technical guide](TECHNICAL.md)** explains each rule with diagrams.

---

[← All Power Platform solutions](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)
