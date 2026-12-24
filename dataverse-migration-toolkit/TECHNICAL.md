# How the migration toolkit works inside

This guide explains the logic with diagrams and tables. You can follow each part in the **[live demo](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html)**.

[1. Parts](#1-parts) · [2. Compare](#2-compare-the-structure) · [3. Dry run](#3-dry-run) · [4. Links](#4-where-does-a-link-go) · [5. Copy](#5-copy) · [6. Undo the copy](#6-undo-the-copy) · [7. Merge](#7-merge) · [8. Undo the merge](#8-undo-the-merge) · [9. Safety](#9-safety-rules-in-one-place) · [10. Practice data](#10-practice-data) · [11. Limits](#11-limits)

## 1. Parts

```mermaid
flowchart TB
    M["<b>migrate.py</b><br/>Reads the command,<br/>opens the two systems"] --> S["<b>Steps</b><br/>structure, plan,<br/>copy, merge"]
    R["<b>rules.py</b><br/>Order, teams, limits,<br/>name patterns"] --> S
    S --> C["<b>client.py</b><br/>Pages, retries,<br/>batches, guard"]
    C -->|read only| T[(Test)]
    C -->|read and write| L[(Live)]
    S --> F["<b>Files</b><br/>Lists, backups,<br/>change log"]
    class M view
    class S,C step
    class R choice
    class T,L data
    class F good
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| File | Input | Output | Rule |
|---|---|---|---|
| `migrate.py` | The command, and the addresses of the two systems | One step, started | Without `--apply` the client gets no right to write |
| `rules.py` | | Order of tables, teams of this round, limits | A new round changes this file, not the steps |
| `client.py` | Table and rows | Answers of the Web API | Knows nothing about the project |
| `structure.py` `plan.py` `copy.py` `merge.py` | Two clients | Changes and lists | One file for each kind of step |

**Tables of the practice data**

```mermaid
flowchart LR
    CH[(Channel)] --> FO[(Folder)] --> RE[(Report)] --> SU[(Submission)] --> FI[(File)]
    SU -.->|latest file| FI
    PO[(Position)] --> FO
    PO --> RE
    DE[(Department)] --> RE
    US[(Person)] --> SU
    class CH,FO,RE,SU,FI step
    class PO,DE,US view
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

Purple tables move. Blue tables are only read: the toolkit never creates, changes or deletes a department, a position or a person.

## 2. Compare the structure

```mermaid
flowchart LR
    A[Definition of each table<br/>in Test and Live] --> B{"Same?"}
    B -->|Column is missing| C["Add it<br/>with --apply"]
    B -->|Type or length differs| D[Show it,<br/>never change it]
    B -->|Table is missing| E[Show it. Tables come<br/>with a solution]
    B -->|Yes| F[Nothing to do]
    class A data
    class B choice
    class C step
    class D,E stop
    class F good
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Functions | Input | Output | Rule |
|---|---|---|---|
| `compare` | Columns and links of both sides | One line for each difference | Looks at type, length and links |
| `add_column` | The definition from Test | A new column in Live | Only adds. An existing column is never changed |

The copy checks this again. If Live has no place for a value, the copy stops, because the value would be lost quietly.

## 3. Dry run

The dry run reads both systems, takes only the teams of this round, and gives each row one answer.

```mermaid
flowchart TB
    A[Row in Test] --> B{"Team in<br/>this round?"}
    B -->|No| X[Left out]
    B -->|Yes| C{"Same ID<br/>in Live?"}
    C -->|Yes| S[<b>SKIP</b><br/>never overwritten]
    C -->|No| D{"Is it<br/>a channel?"}
    D -->|No| N[<b>CREATE</b>]
    D -->|Yes| E{"Same source row, or same<br/>team and channel name?"}
    E -->|One match| U[<b>REUSE</b><br/>the one in Live]
    E -->|None| N
    E -->|Two or more| Q[<b>ASK</b><br/>a person decides]
    class A data
    class B,C,D,E choice
    class X stop
    class S,U good
    class N step
    class Q stop
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Functions | Input | Output | Rule |
|---|---|---|---|
| `_in_scope` | All rows of Test | Rows of this round | Folders follow their channel, reports follow their folder, and so on |
| `_match_channels` | Channels of both sides | One channel in Live for each channel in Test | Capitals and extra spaces do not count |
| `lost_columns` | Rows and columns | Columns Live does not have | Shown as a warning, and the copy stops on it |
| `write_book` | The decisions | An Excel file with 4 sheets | Yellow rows need a person |

**Why three ways to find a channel?** In the practice data "Hiring" was renamed "Recruitment" in Live. The ID is different and the name is different, but both came from row 2 of the same plan.

## 4. Where does a link go?

A row points to other rows. Those rows can have another ID in Live, so each link is worked out before the copy.

```mermaid
flowchart TB
    A[Link in Test] --> B{"Points to"}
    B -->|A channel| C[The matched<br/>channel in Live]
    B -->|A table that moves| D{"In Live, or in<br/>this round?"}
    B -->|A department, position<br/>or person| E{"Same ID, or one<br/>exact match?"}
    B -->|The latest file| F[Filled at the end]
    D -->|Yes| K[Kept]
    D -->|No| X[Left empty,<br/>with the reason]
    E -->|Yes| K2[Points to<br/>that row]
    E -->|None, or two| X2[Left empty,<br/>with the reason]
    class A data
    class B,D,E choice
    class C,K,K2 good
    class F step
    class X,X2 stop
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Points to | Matched by | Example |
|---|---|---|
| **A person** | E-mail | Two people can have the same name |
| **Department or position** | Name | "Shift Lead" is the same position with another ID |
| **Two rows with one name** | Nothing | "Training Lead" and "Training lead": the link stays empty and is listed |

## 5. Copy

```mermaid
flowchart TB
    A["<b>New dry run</b><br/>on fresh data"] --> B["<b>First 100 rows</b><br/>alone"]
    B --> C{"All failed?"}
    C -->|Yes| X[Stop]
    C -->|No| D["<b>The other rows</b><br/>100 in a request,<br/>4 requests together"]
    D --> W[Write each new ID<br/>to the list]
    W --> E{"Too many<br/>errors?"}
    E -->|Yes| X
    E -->|No| G[Next table]
    G --> H["<b>Fill the links</b><br/>left for the end"]
    H --> I["<b>Count Live</b><br/>and compare"]
    class A view
    class B,D,G,H step
    class C,E choice
    class X stop
    class W data
    class I good
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Functions | Input | Output | Rule |
|---|---|---|---|
| `body_for` | One row and its links | The row as Live needs it | Keeps the old ID. An empty link is left out |
| `create_many` | Up to 100 rows | One answer for each row | One bad row does not stop the other 99 |
| `too_many` | Errors and planned rows | Go on, or stop | Stops at more than 5 errors, or more than 1 in 100 if that is higher |
| `_fill` | Links left for the end | Filled links | Only on rows this copy created |
| `_count` | Rows before, rows created | OK or CHECK | Counts Live again. It does not trust its own list |

- **Parents first.** Channels, folders, reports, submissions, files. A link always finds its row.
- **A circle needs two steps.** A submission points to its latest file, and the file points to the submission. The first link is filled after both exist.
- **Safe to run again.** Rows that are in Live already are skipped. If the connection breaks after a row was created, the copy sees the row and does not make a second one.

## 6. Undo the copy

| Check | What happens |
|---|---|
| **Was it created by this copy?** | Only IDs in the list of created rows are removed |
| **Does a newer row use it?** | The undo stops and names the row. Nothing is removed |
| **Were reports merged after it?** | The undo stops and asks for the merge undo first |
| **Is there a backup?** | All columns are saved and read back before the first delete |

Files go first and channels last, the opposite order of the copy.

## 7. Merge

```mermaid
flowchart TB
    A[Reports in Live] --> B{"Period in the name?<br/>D1, W1, Q1, S1"}
    B -->|None| Z[Left as it is]
    B -->|Two of them| Z
    B -->|One| C["<b>Group</b><br/>same name without it, and<br/>all other columns the same"]
    C --> D["<b>Keep one</b><br/>the row with the<br/>most submissions"]
    D --> E["<b>Backup</b><br/>save, then read back"]
    E --> F[Rename the row<br/>that stays]
    F --> G[Move the submissions<br/>to it]
    G --> H{"Read again: does anything<br/>still use the others?"}
    H -->|Yes| X[Stop, nothing<br/>is deleted]
    H -->|No| I[Delete the others]
    class A data
    class B,H choice
    class C,D,F,G step
    class E,I good
    class Z view
    class X stop
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Functions | Input | Output | Rule |
|---|---|---|---|
| `without_period` | "Shift Handover D7" | "Shift Handover" | The letter and number must stand alone, so "D7" is found and "AD72" is not |
| `_same_report` | One report | The key of its group | Folder, department, sender and frequency must be the same too |
| `_decide` | One group | The row to keep, its new name and key | If the new key is in use, the folder name is added |
| `delete` | One row | A deleted row | Refused if the row is not in the backup |

| Practice data | Before | After |
|---|---:|---:|
| Shift Handover, one row a day | 26 | 1 |
| Staffing Report, one row a week | 4 | 1 |
| Audit Summary, one row a quarter | 4 | 1 |
| Submissions in total | 157 | 157 |

"Offer Tracker W2 W1" has two periods in its name. The toolkit does not guess and leaves it for a person.

## 8. Undo the merge

```mermaid
flowchart LR
    A[(Backup)] --> B{"From this<br/>system?"}
    B -->|No| X[Stop]
    B -->|Yes| C[Old names back]
    C --> D[Deleted rows back,<br/>with their old IDs]
    D --> E[Submissions back<br/>to their old row]
    class A data
    class B choice
    class X stop
    class C,D step
    class E good
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

The old IDs matter: anything outside the system that saved a link to a report works again.

## 9. Safety rules in one place

| Rule | Where | What it prevents |
|---|---|---|
| **Test run first** | `migrate.py` | A change by mistake. Only `--apply` gives the right to write |
| **Guard on every write** | `guard` in `client.py` | Changing a table outside the step. The source is always read-only |
| **First batch alone** | `copy.py` | The same mistake on thousands of rows |
| **Stop on too many errors** | `rules.py` | A half-broken copy that goes on for an hour |
| **Backup is read back** | `merge.py` `copy.py` | A backup that exists but is empty |
| **Read again before a delete** | `merge.py` | Losing a submission that arrived in the last minute |
| **Steps know their order** | `copy.py` `merge.py` | A copy after a merge, which would bring the merged rows back |
| **Wait and try again** | `_call` in `client.py` | Stopping because the service was busy. 5 tries, and it waits as long as the service asks |

## 10. Practice data

The folder `sandbox` holds a small server that answers like the Dataverse Web API, only for the calls used here. It gives pages of rows, refuses unknown columns, text that is too long and links to missing rows, and clears the links to a deleted row.

| Part | Functions | What it is for |
|---|---|---|
| `sample.py` | `structure` `rows` | Invented teams, folders, reports and people, with the usual problems built in |
| `server.py` | `handle` `_values` `_page` | The checks and answers of the real service |

The live demo is a recording of this practice run: every line in its terminal was printed by the toolkit.

## 11. Limits

- This is a small version of the work. The original scripts covered 21 tables, and each kind of move had its own script.
- This version was tested on the practice server only. A real move needs your own tables in `rules.py` and a sign-in token.
- A missing table is shown, not created. Tables should come with a solution, so both systems stay the same.
- The change log keeps the old and new names of merged reports. For copied rows it keeps the numbers, and the IDs are in the list of created rows.
- The undo works as long as the files of the run are kept.

---

[Back to the project](README.md)
