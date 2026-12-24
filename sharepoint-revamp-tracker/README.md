# 🧭 SharePoint Revamp Tracker: One Checklist for Every Channel

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="overview-dark.svg">
  <img src="overview-light.svg" width="480" alt="Run a big SharePoint move from one page. Dashboard with the progress of channels and tools, and the status of the work. 11 database tables. 3 steps to change many tasks.">
</picture>
</p>

Moving hundreds of Teams channels to a new SharePoint structure means the same work, again and again, for each channel. This page plans that work, follows it and reports it.

- **Problem:** The plan was an Excel file with a copy of the checklist for each site. The copies became different and the formulas broke.
- **What I did:** Designed the Dataverse tables, built the page on top of them, and wrote the Python scripts that create the tables, load the plan and publish the page.
- **Result:** One master checklist that every channel reads, a live dashboard, and a bulk update that changes many activities in one step.

**[▶ Try the live demo](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html)** · **[Start the guided tour](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html?tour)** · **[Technical guide](TECHNICAL.md)**

*Dataverse, JavaScript, Python, SharePoint, Microsoft Teams*

> **Work project.** The design and logic are real. The company, people and numbers in the demo are invented.

---

## 📊 The dashboard

<p align="center"><a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html"><img src="prototype-dashboard.png" width="620" alt="Overview page: progress of channels and of tools, status of all activities, progress by cluster and by workstream"></a></p>

| Question | Where the answer is |
|---|---|
| **How far are we?** | Two numbers side by side: work on channels, and tools built once. They are never mixed into one average |
| **What is late, or due this week?** | One table with a count on each filter: delivered, due, blocked, past due |
| **What is stuck?** | Blocked items grouped by reason, so one answer can free many of them |
| **Where should I help?** | Progress by cluster, by kind of work, by tool and by person |

## ⚡ Bulk update

Change the status or dates of many activities together, across any teams and channels.

<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html"><img src="prototype-bulk-pick.png" width="49%" alt="Bulk update, step two: filters on top and the activities grouped by team and channel, four of them selected"></a>
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html"><img src="prototype-bulk-review.png" width="49%" alt="Bulk update, step three: counts of what will change, and the old and new value of each activity"></a>
</p>

```mermaid
flowchart LR
    A["<b>1 · Changes</b><br/>Status and four dates:<br/>leave, set or clear"] --> B["<b>2 · Activities</b><br/>Filter, then tick a team,<br/>a channel or one row"]
    B --> C{"<b>3 · Review</b><br/>Old value and new value"}
    C -->|Will change| D["<b>Save</b><br/>Four at a time"]
    C -->|Already like this| E[Left alone]
    C -->|Cannot apply| F[Shown with the reason]
    D --> G[(Dataverse<br/>and change log)]
    G -.->|Undo this batch| D
    class A,B view
    class C choice
    class D step
    class E good
    class F stop
    class G data
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

- **The same rules as one edit.** *Done* also fills the end date. An end date before the start date is refused, and the page says why.
- **Nothing is hidden.** The page shows every change before it is saved, and "Undo this batch" puts the old values back.
- **Bulk assign** works in the same three steps, to give many activities to one person.

## 🗂️ Everything else in the tracker

| Page | What you can do |
|---|---|
| **Weekly report** | See what was delivered, due, late or blocked in any week or month, copy the summary, download it for Excel |
| **Channel workbench** | Open one channel from the tree and fill in person, dates, status and blocker. Each field saves by itself |
| **By assignee** | See who holds which team and when, and the progress of each lead and their people |
| **Projects & tools** | Follow what is built once, and how many channel activities wait for it |
| **Checklist master** | Add an activity once and send it to every channel. The page shows the effect before you confirm |
| **Project rules** | Keep the rules with a reason and an owner. Each rule appears on the activities it belongs to |

## How it fits together

```mermaid
flowchart LR
    PL[(Approved<br/>channel plan)] --> PG
    PY["<b>Python scripts</b><br/>Create tables, load plan,<br/>publish page, check it"] --> DV[(<b>Dataverse</b><br/>11 tables)]
    DV <-->|Web API| PG["<b>Tracker page</b><br/>7 screens in one file"]
    PG --> LG[(Change log)]
    PG --> SN[(Daily numbers)]
    LG & SN --> WR[Weekly report]
    class PL,DV,LG,SN data
    class PY step
    class PG,WR view
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    classDef good fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
```

The **[technical guide](TECHNICAL.md)** explains the tables, how progress is calculated, the bulk update, the change log and the Python scripts.

---

[← All Power Platform solutions](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)
