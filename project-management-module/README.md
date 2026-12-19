# 🗂️ Strategic Project Management Module

**One place to run the organisation's whole project portfolio**, from the idea to approval, milestones, tasks, revenue, escalations and executive reporting. This end-to-end **Power Platform** solution covers the Dataverse data model, a custom single-page app inside a model-driven app, 13 Power Automate flows, a no-code compliance engine and an embedded Power BI monitoring dashboard.

![Power Apps](https://img.shields.io/badge/Power%20Apps-Model--driven%20%2B%20web%20resources-742774?logo=powerapps&logoColor=white)
![Dataverse](https://img.shields.io/badge/Dataverse-22%20tables-0B556A)
![Power Automate](https://img.shields.io/badge/Power%20Automate-13%20flows-0066FF?logo=powerautomate&logoColor=white)
![Power BI](https://img.shields.io/badge/Power%20BI-embedded%20dashboard-F2C811?logo=powerbi&logoColor=black)
![JavaScript](https://img.shields.io/badge/JavaScript-25k%20lines%20SPA-F7DF1E?logo=javascript&logoColor=black)

> **Work project, published as a sanitised case study.** Architecture, data model, logic and automation are real. Environment addresses, IDs, people and all business data were removed.

🎯 **Where it fits:** this module is the *Execute* stage of the full **[Strategy Execution Cycle](../strategy-execution-cycle/README.md)** (themes → strategies → moves → projects → KPIs → quarterly review).

📚 **Deep dives:** [Data model](docs/data-model.md) · [Automation flows](docs/automation-flows.md) · [Compliance Monitor](docs/compliance-monitor.md) · [Core logic excerpts](src/core-logic-excerpts.js)

## 🖥️ Interactive prototype

**[▶ Open the live prototype](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/project-management-module/prototype.html)**. It runs in the browser on synthetic data and shows how the app behaves: filter the portfolio, create a project with the **New project** wizard (it lands as *Pending approval*), open a project to move milestones on the Kanban, approve or hold it, and build a rule in the **Compliance Monitor**.

<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/project-management-module/prototype.html"><img src="prototype-portfolio.png" width="49%" alt="Project portfolio view"></a>
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/project-management-module/prototype.html#project=1"><img src="prototype-project.png" width="49%" alt="Project detail with milestone Kanban"></a>
</p>

---

## The business problem

Strategic projects lived in spreadsheets and e-mails. Leadership couldn't see, in one place:

- which projects exist, **why** (which strategy and objective), and who sponsors and owns them;
- whether they are **on schedule**, which milestones and tasks are late, and what is blocked;
- what each project is expected to **earn or save**, against actuals;
- which issues need **escalation**, and whether project owners keep their updates current.

## What the solution does

| Capability | How |
|---|---|
| **Intake & approval** | 4-step wizard (details → categorisation → roles → review), approval flow with Outlook + Teams notifications, reject and resubmit |
| **Strategic alignment** | Every project links to a strategy, a department objective, KPIs, region, BU, department and function |
| **Planning** | Milestones and tasks with sub-tasks, dependencies and date validation; standard milestone and task templates for technology projects |
| **Execution tracking** | Kanban and list views, delayed-task alerts, progress rolled up task → milestone → project, weekly SPI snapshots |
| **Change control** | Hold requests with approve / reject / return, cancellation requests with review, cancelled items kept for history but excluded from progress |
| **Value tracking** | Revenue management per month (target vs actual) and KPI assignment per project |
| **Escalations & updates** | Escalations with a daily reminder; leader, objective and task updates with gap levels |
| **Governance** | Role-based access (module, region, BU, department admins + project roles), column security on approval status, compliance rules with breakdowns and Teams escalation |
| **Reporting** | Embedded Power BI monitoring dashboard and one-click Excel export of the portfolio |

## Solution architecture

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph USERS["👥 Users"]
        PO[Project owners]
        PMO[Strategy / PMO office]
        EX[Executives & sponsors]
        AD[Module · region · BU ·<br/>department admins]
    end
    subgraph APP["🧩 Model-driven app · Project Module"]
        PV[Projects-View<br/>single-page app<br/>web resource]
        CM[Compliance Monitor<br/>rule engine<br/>web resource]
        ST[Setup tables<br/>milestones · tasks · roles ·<br/>templates · updates]
        MD[Monitoring Dashboard<br/>embedded Power BI]
    end
    subgraph DV["🗄️ Dataverse"]
        CORE[(Projects · milestones ·<br/>tasks · updates)]
        STRAT[(Strategy · objectives ·<br/>KPIs)]
        VAL[(Revenue · KPI assignment ·<br/>weekly SPI)]
        GOV[(Roles · escalations ·<br/>policies · rules)]
    end
    subgraph PA["⚡ Power Automate · 13 flows"]
        F1[Approval & lifecycle]
        F2[Progress & SPI]
        F3[Escalations & alerts]
    end
    O365[📧 Outlook]
    TEAMS[💬 Teams]
    USERS --> APP
    PV & CM & ST --> DV
    DV --> MD
    DV -- row events &<br/>schedules --> PA
    PA --> DV
    PA --> O365 & TEAMS
    CM -- webhooks --> TEAMS
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class PO,PMO,EX,AD c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class PV,CM,ST,MD c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class CORE,STRAT,VAL,GOV c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class F1,F2,F3 c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class O365 c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class TEAMS c5
    style USERS fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style APP fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style DV fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style PA fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

## Data model (core)

22 tables in total. Here is the spine; the full list with column counts is in **[docs/data-model.md](docs/data-model.md)**.

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
erDiagram
    STRATEGY ||--o{ DEPARTMENT_OBJECTIVES : "broken into"
    DEPARTMENT_OBJECTIVES ||--o{ PROJECTS : "delivered by"
    MAIN_PROJECTS ||--o{ SUB_PROJECTS : groups
    SUB_PROJECTS ||--o{ PROJECTS : classifies
    PROJECTS ||--o{ MILESTONES : "planned as"
    MILESTONES ||--o{ TASKS : contains
    TASKS ||--o{ TASKS : "sub-task / depends on"
    PROJECTS ||--o{ UPDATES : "progress notes"
    PROJECTS ||--o{ ESCALATIONS : raises
    PROJECTS ||--o{ STAKEHOLDERS : involves
    PROJECTS ||--o{ KPI_ASSIGNMENT : "targets"
    KPIS ||--o{ KPI_ASSIGNMENT : measured
    PROJECTS ||--o{ REVENUE_MANAGEMENT : "monthly value"
    PROJECTS ||--o{ WEEKLY_SPI : "weekly snapshot"
    PROJECT_ROLE }o--|| BUSINESS_UNIT : "scoped to"
    POLICIES ||--o{ RULES : defines
    RULES ||--o{ COMPLIANCE_RULE : "checked by"
    PROJECTS {
        string name
        choice category "revenue · non-revenue · cost saving"
        choice strategic_type
        choice status
        choice approval_status "secured column"
        decimal planned_progress
        decimal spi
        lookup sponsor_owner_pmo
        lookup region_bu_department_function
    }
    TASKS {
        string title
        date baseline_start_end
        int progress "0-100"
        choice service_level "on time · delayed"
        lookup milestone
        lookup parent_or_dependent_task
        lookup assignee
    }
```

## Project lifecycle

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
stateDiagram-v2
    [*] --> Pending: Wizard submitted
    Pending --> Approved: Approval flow
    Pending --> Rejected
    Rejected --> Pending: Resubmit
    Approved --> NotStarted
    NotStarted --> InProgress: Started-project flow
    InProgress --> Delayed: A task's service level is delayed
    Delayed --> InProgress: Recovered
    InProgress --> OnHold: Hold request approved
    OnHold --> InProgress: Returned from hold
    InProgress --> Completed: All active milestones done
    InProgress --> CancelPending: Cancel request
    CancelPending --> UnderReview
    UnderReview --> Cancelled: Canceled
    Completed --> [*]
    Cancelled --> [*]
```

## How progress is calculated

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    T1[Task progress<br/>0–100] --> AVG[Average of<br/>ACTIVE tasks<br/>cancelled excluded]
    AVG --> MS{Milestone status}
    MS -->|any delayed task| D[🔴 Delayed]
    MS -->|100%| DN[✅ Done]
    MS -->|cancelled or all<br/>tasks cancelled| X[⚪ Excluded]
    MS -->|otherwise| IP[🔵 In progress]
    AVG --> PP[Project progress]
    PL[Planned progress<br/>from milestone dates] --> SPI[SPI<br/>actual vs planned]
    PP --> SPI
    SPI --> W[(Weekly SPI<br/>snapshot)]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class T1,PP c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class AVG,PL c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class MS,SPI c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class D,W c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class DN c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class X c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class IP c6
```

Cancelled tasks stay visible for history but never count towards progress or delay, so cancelling work doesn't distort the numbers. See [`getMilestoneStatus`](src/core-logic-excerpts.js).

## Security model

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    U([Signed-in user]) --> MA{Module admin?}
    MA -->|yes| ALL[All projects · full edit]
    MA -->|no| INV[Projects I'm involved in<br/>sponsor · owner · assignee ·<br/>stakeholder · escalation]
    MA -->|no| SC{Scoped admin role}
    SC -->|Region admin| R[All BUs in my regions]
    SC -->|BU admin| B[My business units]
    SC -->|Department admin| DP[My departments]
    INV & R & B & DP --> ACC[Visible projects]
    ACC --> RO{Role data access}
    RO -->|read-only| V[View]
    RO -->|edit| E[Edit · tasks only if assignee<br/>or project manager]
    CSP[[Column security profile]] -.->|only approvers can set| AS[approval status]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class U,DP c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class MA,ACC c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class ALL,RO c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class INV,V c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class SC,E c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class R,CSP c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class B,AS c6
```

The filter is built **server-side** as an OData expression, so users only download the projects they may see.

## The Projects-View app

A ~25,700-line single-page app (HTML + JavaScript + Bootstrap 5) running inside the model-driven app as a web resource and talking to Dataverse through the Web API.

| Area | Highlights |
|---|---|
| **Portfolio** | Cards with status, progress and delay badges · server-side paging · filters by company, region, BU, department, function, type, status and period · "My projects" tab · deep links to a project |
| **Create & edit wizard** | Basic details → categorisation → role assignment → final review, with dependent drop-downs (function by department, BU by region, objectives by function) |
| **Project details** | Milestones and tasks as cards or **Kanban**, status pills, phase filters, sub-tasks, dependent tasks with date validation, delayed-task alert |
| **Templates** | Standard milestones and tasks for technology projects, added with one click |
| **Change control** | Hold requests (pending / on hold tables), cancellation request through a flow, cancel milestone or task |
| **Value** | Revenue management (monthly target vs actual) and KPI assignment |
| **Collaboration** | Stakeholders, escalations, scoped updates (project / milestone / task) with linked task status counts |
| **Data quality** | Panels for approved projects without milestones, milestones without tasks, and projects without a recent update |
| **Export** | Portfolio + revenue + escalations + latest updates to a styled Excel workbook (SpreadsheetML) |
| **Resilience** | Discovers lookup navigation properties from metadata at runtime, so schema renames don't break saves |

## Automation: 13 flows

| Group | Flows |
|---|---|
| **Lifecycle** | Approval (new project) · Started Project (approval → start) · Cancel Request · Strategic Projects (create projects from strategy actions) |
| **Progress & SPI** | Update Planned Project Progress · Update Planned Milestone Progress (every 5 min) · Update SPI · Update Milestone SPI · Weekly SPI snapshot |
| **Alerts** | New Escalation · Escalation Reminder (daily) · New Stakeholder · New Update |

Triggers, steps and connectors for each flow: **[docs/automation-flows.md](docs/automation-flows.md)**.

## Compliance Monitor

A no-code rule engine for any table in the app: build conditions (including date offsets, column-vs-column and sub-grid counts), run monthly breakdowns against KPI targets, see who edited what from the audit log, and escalate rows to a person or a Teams channel. **[docs/compliance-monitor.md](docs/compliance-monitor.md)**

## Monitoring dashboard

The app's *Monitoring Dashboard* embeds the Power BI **Projects Portfolio** report: revenue vs non-revenue projects, expected revenue, completion by business unit, milestones and monthly updates. → [Power BI case study](https://github.com/nourhanshaaban233-hub/power-bi-dashboards-portfolio#part-2--enterprise-dashboards-case-studies)

---

[← All Power Platform solutions](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)
