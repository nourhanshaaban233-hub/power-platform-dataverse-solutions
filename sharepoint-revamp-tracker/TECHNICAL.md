# How the SharePoint Revamp Tracker works inside

This guide explains the logic with diagrams and tables. You can follow each part in the **[live demo](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html)**.

[1. Tables](#1-tables) · [2. Progress](#2-how-progress-is-calculated) · [3. Dashboard](#3-dashboard) · [4. Bulk update](#4-bulk-update) · [5. One edit](#5-one-edit) · [6. New activity](#6-a-new-activity-for-every-channel) · [7. History](#7-history-the-log-and-the-daily-numbers) · [8. Page and data](#8-how-the-page-reads-and-writes) · [9. Python](#9-python-scripts) · [10. Limits](#10-limits)

## 1. Tables

The wording and the points of an activity are stored **once**, in the master list. A channel only stores its own answers: person, dates, status and blocker.

```mermaid
flowchart TB
    CL[(Cluster)] --> TM[(Team)] --> CH[(Channel plan)]
    CH -->|one row for<br/>each activity| CC[(<b>Channel checklist</b><br/>person, dates, status, blocker)]
    MI[(<b>Checklist master</b><br/>name, points, owner title)] -->|read by| CC
    OT[(Owner title)] --> MI
    RU[(Rule)] <-->|many to many| MI
    PR[(Project or tool)] --> PS[(Project step)]
    MI -.->|waits for| PR
    CC --> AL[(Change log)]
    CC --> SN[(Daily numbers)]
    class CL,TM,CH view
    class CC,MI step
    class OT,RU choice
    class PR,PS stop
    class AL,SN data
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

11 tables, 92 columns, 18 lookups, 2 many-to-many links and 10 alternate keys. These four keys protect the data:

| Key | Made of | What it prevents |
|---|---|---|
| **Channel and activity** | Channel + activity | The same activity twice on one channel, even if a script runs again |
| **Activity code** | Code | Two activities with the same code |
| **Project step** | Project + step number | Two steps with the same number |
| **Daily number** | Date + what is measured | Two records for one day, when two people open the page together |

## 2. How progress is calculated

```mermaid
flowchart LR
    R[Channel checklist<br/>rows] --> F{"Status is N/A<br/>or Out of scope?"}
    F -->|Yes| X[Not counted]
    F -->|No| P["<b>Applicable points</b><br/>points of the activity"]
    F -->|No| E["<b>Earned points</b><br/>points × % done"]
    P & E --> S["<b>Progress</b><br/>earned ÷ applicable"]
    class R data
    class F choice
    class X stop
    class P,E step
    class S good
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Example | Points | % done | Applicable | Earned |
|---|---:|---:|---:|---:|
| Move the content, Done | 10 | 100 | 10 | 10 |
| Check the navigation, In Progress | 5 | 40 | 5 | 2 |
| Train the owners, N/A | 5 | | 0 | 0 |
| **Channel** | | | **15** | **12 = 80%** |

- **Add first, divide last.** A cluster is the sum of its points, not the average of its channels. A cluster with many channels counts correctly.
- **Two numbers, not one.** Channel work uses points. Tools use steps done ÷ steps. The page shows them side by side, because one good number could hide a tool that stands still.
- **100 points is a signal.** A badge says if the active points add up to 100. The page never changes the points by itself.

## 3. Dashboard

```mermaid
flowchart LR
    D[Rows in memory] --> A["<b>In scope?</b><br/>Channels to add or keep"]
    A --> B["<b>Period</b><br/>7 days, week, month<br/>or own dates"]
    B --> C1[Delivered and due]
    A --> C2[Blockers and<br/>their reasons]
    A --> C3[Progress by cluster<br/>and kind of work]
    A --> C4[Load by person]
    class D data
    class A,B step
    class C1,C2,C3,C4 view
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Part | Functions | Input | Output | Rule |
|---|---|---|---|---|
| **Main numbers** | `score` `projScore` `renderEstate` | Checklist rows, project steps | Two percentages | Retired activities and N/A rows are left out |
| **Delivered and due** | `renderOvWeek` `deliveredWindow` | Rows and a period | One table with counts on its filters | "Delivered" uses the real end date, not the plan |
| **Bottlenecks** | `bottlenecks` `renderBlockers` | Open rows with a blocker or an unfinished step before them | Reasons, with the most common first | A reason that holds two items or more is a bottleneck |
| **Progress tables** | `renderDash` `renderOverviewCharts` | Points by cluster and kind of work | Bars and percentages | The same calculation at every level |

Three signals look alike, but they are different things:

| Signal | Who sets it | Meaning |
|---|---|---|
| **Blocked** | A person | Somebody cannot continue, and the reason is written |
| **Waiting** | The page | A step or a tool before it is not finished |
| **Past due** | The date | The due date passed. It does not say why |

## 4. Bulk update

```mermaid
flowchart TB
    A["<b>Choose the changes</b><br/>status and four dates"] --> Q{"Do the choices<br/>agree?"}
    Q -->|No| A2[Say what is wrong] --> A
    Q -->|Yes| B["<b>Choose the activities</b><br/>filter, group, tick"]
    B --> P["<b>Plan each row</b><br/>before and after"]
    P --> R{"Result of the plan"}
    R -->|Different| W[Will change]
    R -->|Same| S[Already like this]
    R -->|Breaks a rule| E[Cannot apply,<br/>with the reason]
    W --> G["<b>Save</b><br/>4 at a time,<br/>1 request for each row"]
    G --> K{"Saved?"}
    K -->|Yes| L[(Row and change log)]
    K -->|No| U[Put the old value back<br/>on the screen]
    L -.->|Undo this batch| G
    class A,B view
    class P,G step
    class Q,R,K choice
    class W,S good
    class A2,E,U stop
    class L data
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

**What the plan does with each choice**

| You choose | The page also does | It refuses |
|---|---|---|
| **Done** | Sets 100%. Fills an empty actual end with today | An actual end before the actual start |
| **An actual end** | Sets Done and 100% | A bulk change to In Progress or Blocked with an actual end |
| **An actual start** | Moves Not Started to In Progress | |
| **Not Started** | Sets 0% and clears the actual dates | An actual start or end at the same time |
| **Blocked** | Writes the reason where the remark is empty. Keeps a remark that is already there | |
| **Planned dates** | Changes only the dates | A planned end before the planned start |

| Part | Functions | Input | Output |
|---|---|---|---|
| **Form** | `buFormHTML` `buFormError` `buChosen` | Status and dates | The changes, or a message |
| **List** | `baBuild` `baPass` `baListHTML` `baSync` | All rows and eight filters | Groups with tick boxes and counts |
| **Plan** | `buPlan` | One row and the changes | Before, after, changed fields, reason if refused |
| **Save and undo** | `buRun` `dvSaveFields` | Planned rows | Saved rows, one log line for each field, a list of failures |
| **Bulk assign** | `openBulkAssign` `baRun` | Person and rows | New person on each row |

**Why it is quick and safe:** each row is one request with all its changed fields. The page draws again once, at the end. If one row fails, the others are still saved and the failed one is named.

## 5. One edit

```mermaid
sequenceDiagram
    actor P as Person
    participant T as Tracker page
    participant D as Dataverse
    P->>T: Change one field
    T->>T: Apply the rules (start date, end date, status)
    T->>D: Save only the changed fields
    D-->>T: Saved
    T->>D: Add a line to the change log
    T->>D: Read the row again
    D-->>T: What is really stored
    T-->>P: "Saved" on the row
```

There is no save button and no form. The page asks for a confirmation only when an action touches many channels: add, retire, delete, or change the points.

| Action | Keeps the rows | Can be undone |
|---|---|---|
| **Retire** an activity | Yes | Yes, it comes back with the same points |
| **Delete** an activity | No | No. The page first says how many rows will go, and how many are Done |

## 6. A new activity for every channel

```mermaid
flowchart TB
    A[Write the activity<br/>once] --> B{"<b>Confirm</b><br/>channels, points,<br/>new progress"}
    B -->|Yes| C[(Master list)]
    C --> D[Create one row<br/>for each channel]
    D --> E["<b>Count the rows</b><br/>in Dataverse"]
    E --> F{"All there?"}
    F -->|Yes| G[Say how many<br/>were confirmed]
    F -->|No| H[Say how many<br/>are missing]
    class A view
    class B,F choice
    class C data
    class D,E step
    class G good
    class H stop
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

The last count is important. It shows what is stored, not what the page tried to store. Functions: `addMasterItem`, `dvAddChecklistItem`, `dvCreateRows`.

## 7. History: the log and the daily numbers

| | Change log | Daily numbers |
|---|---|---|
| **What it keeps** | Who, when, which field, old value, new value | Progress of the whole move, each cluster, team and tool every day, and each channel every week |
| **Written by** | Every save on the page | The first person who opens the page that day |
| **It answers** | "What was the status at the start of the week?" | "Did the number go down?" |
| **It cannot see** | Changes made outside this page | What happened between two days |
| **Functions** | `dvWriteLog` `statusAtStart` | `snapshotToday` `renderSnapshots` |

They complete each other: the daily numbers are measured from the data, so they are right even for a change that the log did not see. No timer and no extra licence are needed.

## 8. How the page reads and writes

```mermaid
flowchart TB
    O[Open the page] --> W[Who am I?]
    W --> R["<b>Read the tables</b><br/>in pages of 5,000 rows"]
    R --> J["<b>Join in memory</b><br/>plan, master, answers"]
    J --> V[Draw the open screen]
    V --> E[Edit] --> S["<b>Save</b><br/>changed fields only"] --> RR[Read the row again] --> V
    class O,V view
    class W,R,J,S,RR step
    class E choice
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Part | Functions | Rule |
|---|---|---|
| **Read** | `query` `pageAll` `loadOptions` | The names of choices come from the metadata, not from the code |
| **Write** | `create` `patch` `del` | Links are saved with the ID of the row |
| **Refresh** | `dvReload` `scheduleReload` | A refresh waits until all saves are finished, so it never removes a change |
| **Download** | `exportCSV` `exportWeekly` `exportProjectsXlsx` | The file has the names and codes that you see on the page |

## 9. Python scripts

```mermaid
flowchart LR
    S["<b>Schema</b><br/>tables and columns<br/>as one list"] --> C["<b>Create</b><br/>only what is missing"]
    S --> V["<b>Check</b><br/>tables, links, keys"]
    C --> V --> L["<b>Load</b><br/>dry run first,<br/>then write"]
    B["<b>Build</b><br/>page and data layer"] --> T[Test the script] --> P["<b>Publish</b><br/>backup first"] --> H["<b>Compare</b><br/>live page and local file"]
    class S data
    class C,L,B,P step
    class V,T,H good
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

| Script | Input | Output | Safety rule |
|---|---|---|---|
| **Create tables** | Schema list | Tables, columns, links and keys inside one solution | It only adds. It never changes or removes a column, so it can run again |
| **Check tables** | The same list | What is missing, and if each key is ready | It only reads. The list that builds is the list that checks |
| **Load the plan** | Approved channel plan and activities | One row for each channel and activity | Dry run is the default. The plan itself is never changed |
| **Build the page** | Page parts and data layer | One HTML file | It stops if a fix that was made before is no longer in the page |
| **Publish** | The HTML file | The live page | It saves a backup first, and touches only the allowed file |
| **Compare** | Local file and live page | Same or different | It compares the SHA-256 value of both files |

Libraries: `requests` for the Dataverse Web API (with a new try when the network fails), `hashlib` for the comparison, `re` and `json` for the build.

## 10. Limits

- The change log sees only the changes made on this page. The daily numbers cover the rest.
- The rules on the page help the person who edits. The security roles in Dataverse are the real protection.
- The page loads all the rows and works in memory. This is fast for thousands of rows. For much more data, the filters should move to the server.
- In the demo, a small invented database in the browser takes the place of Dataverse. Nothing you change is sent anywhere.

---

[Back to the project](README.md)
