# 🎯 Strategy Execution Cycle: From Vision to Results

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="overview-dark.svg">
  <img src="overview-light.svg" width="480" alt="Seven steps, each with an owner and a status. Seven steps: direction, strategy, moves, approve, projects, KPIs and review. The review leads back to the first step every quarter. ~40 connected tables. 5 approval checkpoints.">
</picture>
</p>

How a healthcare group turns a yearly strategy into approved projects, measures them, and reviews them every quarter.

- **Problem:** A strategy often stays in a slide deck: nobody can see which work delivers it, or whether it worked.
- **What I did:** Designed the full cycle on one platform with about 40 connected tables. Each step has an owner, a status and a history.
- **Result:** Any task can be traced up to the goal behind it, and every goal down to the work that delivers it.

**[Read a worked example](#-a-worked-example-fewer-patients-lost-between-the-clinic-and-the-lab)** · **[See the project app](../project-management-module/README.md)**

*Dataverse, Power Apps, Power Automate, Power BI · Business process design*

> **Work project.** The logic and structure are real. Company names, addresses, people and data were removed.

---

## The cycle in one picture

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    A["① SET DIRECTION<br/>Strategic themes &<br/>organisational objectives"] --> B["② DESIGN STRATEGY<br/>Department · market ·<br/>specialty · service strategies"]
    B --> C["③ CASCADE INTO MOVES<br/>Tactics for known work ·<br/>POCs for new ideas"]
    C --> D["④ APPROVE<br/>Manager → Finance →<br/>Ops or BT/EA → PMO"]
    D --> E["⑤ EXECUTE<br/>Project requests → projects →<br/>milestones → tasks"]
    E --> F["⑥ MEASURE<br/>Governed KPIs, targets &<br/>breakdowns, SPI"]
    F --> G["⑦ REVIEW & ALIGN<br/>Quarterly alignment sessions,<br/>gaps, decisions"]
    G -->|revise · reopen ·<br/>scale up| B
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class A c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class B c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class C c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class D c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class E c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class F c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class G c6
```

| Stage | The business question it answers | Who leads |
|---|---|---|
| ① Set direction | *Where are we going this fiscal year, and why?* | Executive leadership |
| ② Design strategy | *What will each department, market, specialty or service do to get there?* | Department heads with the Strategy Management Office (SMO) |
| ③ Cascade into moves | *What concrete moves deliver each strategy: proven tactics, or ideas we must test first?* | Strategy owners |
| ④ Approve | *Is each move affordable, operable and technically sound?* | Department manager, Finance, Regional Ops, BT/EA, PMO |
| ⑤ Execute | *Is the work planned, owned and on schedule?* | Project owners and PMO |
| ⑥ Measure | *Are the KPIs moving, against which target and why?* | KPI owners, BI team, Planning & Monitoring |
| ⑦ Review & align | *Is every KPI covered by a move? What do we change next quarter?* | SMO with leadership |

## 📖 A worked example: "Fewer patients lost between the clinic and the lab"

> *An illustrative story with made-up numbers, to show how the cycle feels in practice.*

**The situation.** Leadership notices that many outpatients are ordered a lab test or scan but never complete it, so they lose both care and revenue. They decide to act on it this year.

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    S1["① SET DIRECTION<br/>Theme: <b>Patient-centred growth</b><br/>Objective: <i>raise service completion</i>"] --> S2
    S2["② DESIGN STRATEGY<br/>Outpatient <b>department strategy</b>:<br/>'Close the order-to-completion gap'<br/>KPI: completion rate 78% → 88%"] --> S3
    S3["③ CASCADE INTO MOVES"] --> T["✅ Tactic<br/>Nurses call patients<br/>with open orders<br/>within 48 h"]
    S3 --> P["🧪 POC<br/>Same-day lab slot<br/>booked at the clinic desk<br/>(new idea, untested)"]
    T --> A1["④ APPROVE · tactic<br/>Dept manager ✔ → Finance ✔ →<br/>Regional Ops ✔"]
    P --> A2["④ APPROVE · POC<br/>Dept manager ✔ → Finance ✔ →<br/>BT/EA design ✔ → PMO ✔ →<br/>pilot in 2 clinics"]
    A1 --> E1["⑤ EXECUTE<br/>Call-list task created for<br/>the nursing team"]
    A2 --> E2["⑤ EXECUTE<br/>POC → project request →<br/><b>Project: Clinic Lab Booking</b><br/>Design → Pre-impl → Implementation"]
    E1 & E2 --> M["⑥ MEASURE<br/>Completion rate by clinic, specialty<br/>and payer · weekly SPI on the project"]
    M --> R["⑦ REVIEW (Q2 alignment session)<br/>Pilot clinics: 78% → 86% ✅<br/>Other clinics: no change ⚠️ gap"]
    R --> D["🗒️ Decision log<br/>'Scale the POC to all clinics' →<br/>new move: <b>Scale up</b>"]
    D -->|next quarter| S3
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S1,E1 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2,E2 c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class S3,M c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class T,R c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class P,D c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class A1 c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class A2 c6
```

| Stage | What actually happens | Who |
|---|---|---|
| ① Set direction | The *Patient-centred growth* theme gets an objective: *raise service completion*. | Executive team |
| ② Design strategy | Outpatients writes a department strategy with one strategy KPI (completion rate 78% → 88%). It passes the **design check**, is submitted, reviewed and **locked**. | Outpatient head + SMO |
| ③ Cascade | Two moves: a **tactic** they know works (follow-up calls) and a **POC** they must test (same-day lab booking at the clinic desk). | Strategy owner |
| ④ Approve | The tactic goes through Manager → Finance → Regional Ops. The POC also gets a **BT/EA design review**, because it needs a booking-system change, then the PMO turns it into a pilot. | Approvers |
| ⑤ Execute | The POC becomes a **project request**, then a project with a charter, baseline dates, phases and tasks. Delivery runs in Azure DevOps and progress syncs back. | PMO + project team |
| ⑥ Measure | The KPI is already live (it passed BI review), so results show weekly by clinic, specialty and payer. | KPI owner + BI |
| ⑦ Review | In the Q2 alignment session the KPI line reads *"gap remaining"*: the pilot works, but it covers only 2 clinics. The decision is logged: **scale up**. | SMO + leadership |
| 🔁 Loop | A new *Scale up* move is added to the same strategy, and the cycle continues. | — |

**Why it works:** nothing jumped a step. The untested idea was piloted before money went into a group-wide rollout, the number was trusted because the KPI was governed, and the decision to scale is recorded with its evidence.

## The strategy pyramid

Every task can be traced up to the reason it exists, and every theme down to the work delivering it.

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    TH["🏛️ Strategic Theme<br/>per fiscal year & region"] --> OO["🎯 Organisational Objective<br/>organisational or departmental"]
    OO --> OD["🏢 Objective → Departments<br/>who contributes"]
    OD --> ST["🧭 Strategy<br/>department · market · specialty · service"]
    ST --> MV["♟️ Moves<br/>the strategy's planned actions"]
    MV --> TA["✅ Tactic<br/>proven, known work"]
    MV --> PO["🧪 POC<br/>new idea to test first"]
    TA --> PR["📁 Project"]
    PO -->|pilot succeeds| PR
    PR --> MS["🚩 Milestones"] --> TK["🛠️ Tasks"]
    KPI(["📈 KPIs<br/>measure every level"]) -.-> OO & ST & TA & PO & PR
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class TH,PR c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class OO,MS c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class OD,TK c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class ST,KPI c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class MV c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class TA c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class PO c6
```

## Stage by stage

### ① Set direction

- **Strategic Themes** set the big bets for a fiscal year and region, each with an owner.
- **Organisational Objectives** sit under each theme (*Active → Achieved or Deferred*), linked to the KPIs that prove them and to the **departments** that contribute.

### ② Design strategy: five governance checkpoints

Each strategy has a type (**department, market, specialty or service**) and is new or continuing. Its status follows five checkpoints, so nothing reaches execution half-designed:

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    C1["1 · Design check<br/>is the strategy<br/>well formed?"] --> C2["2 · Cascading check<br/>are the moves<br/>defined?"]
    C2 --> C3["3 · Execution readiness<br/>ready to start<br/>executing?"]
    C3 --> C4["4 · Execution &<br/>governance check"]
    C4 --> C5["5 · Performance<br/>monitoring check"]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class C1 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class C2 c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class C3 c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class C4 c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class C5 c4
```

**Revision control** protects the approved version: *Draft → Submitted → Under review → Changes requested → Approved (locked)*. A locked strategy can only change by being formally **reopened**. Each change is written to a **Decision Log** with the actor, action, timestamp and baseline version. **Revision comments** and change requests can be attached at strategy, tactic or POC level.

### ③ Cascade into moves: tactic or POC?

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    M["♟️ Move"] --> Q{"Do we already know<br/>this works?"}
    Q -->|yes| T["✅ TACTIC<br/>scale or improve<br/>known work"]
    Q -->|no| P["🧪 POC<br/>prove it on a small<br/>scale first"]
    M --> L{"Move level"}
    L --> L1[POC]
    L --> L2[Scale up]
    L --> L3[Operational enhancement]
    M --> TY{"Move type"}
    TY --> TY1["Project<br/>category · priority ·<br/>own approval"]
    TY --> TY2["Action<br/>people & system changes:<br/>L&D · roles · process ·<br/>reward · manpower"]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class M,L3 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class Q,TY c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class T,TY1 c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class P,TY2 c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class L c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class L1 c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class L2 c6
```

Moves also capture **organisational impact**: new roles, mergers, centralisation and job enlargement. They record the **bonus model** that rewards delivery (performance sustainability, performance boosting or project).

### ④ Approve: two approval chains

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph TAC["✅ Tactic"]
        direction LR
        T1[Draft] --> T2[Department<br/>manager review] --> T3[Finance<br/>confirmation] --> T4[Regional Ops<br/>approval] --> T5[Approved]
    end
    subgraph POC["🧪 POC"]
        direction LR
        P1[Draft] --> P2[Department<br/>manager review] --> P3[Finance<br/>confirmation] --> P4[BT / EA<br/>design review] --> P5[PMO ·<br/>project] --> P6[In design] --> P7[Approved<br/>for pilot]
    end
    T2 & T3 & T4 -.->|sent back| T1
    P2 & P3 & P4 -.->|sent back| P1
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class T1,T2,T3,T4,T5 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class P1,P2,P3,P4,P5,P6,P7 c1
    style TAC fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style POC fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

- **Tactics** need operational sign-off: Regional Ops confirms they can run.
- **POCs** need a design sign-off: Business Transformation / Enterprise Architecture checks the solution, then the PMO decides how it becomes a project.
- Each tactic and POC belongs to an **execution category** and is tied to the **Strategy KPI** it must move.

### ⑤ Execute: where projects sit

Projects are the **execution engine** of the cycle. They can start from three doors:

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    R1["📨 Project request<br/>from a department"] --> RV{"SMO review<br/>pending · in progress ·<br/>more info · completed"}
    R2["🧪 Approved POC<br/>linked to project /<br/>project created"] --> PRJ
    R3["♟️ Strategy move<br/>of type Project"] --> PRJ
    RV -->|accepted| PRJ["📁 Project"]
    PRJ --> CH["📝 Charter review<br/>reviewed · returned ·<br/>not required"]
    CH --> BL["📏 Baseline dates<br/>change = request →<br/>approve / reject"]
    BL --> PH["🔁 Phases<br/>Design → Pre-implementation →<br/>Implementation"]
    PH --> ADO["🔗 Azure DevOps epic<br/>synced automatically"]
    PH --> MT["🚩 Milestones → 🛠️ Tasks"]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class R1,PH c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class RV,ADO c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class R2,MT c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class PRJ c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class R3 c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class CH c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class BL c6
```

| Control | Why it matters |
|---|---|
| **Classification** by family / domain, category and sub-category | Comparable portfolio views across the group |
| **Charter review** | No project starts without an agreed scope |
| **Baseline change control** | Moving a deadline needs a reason, a requester and an approver |
| **Phase progress** (planned vs actual, SPI, per phase) | Shows *where* a project is late, not just *that* it is late |
| **Azure DevOps sync** | Delivery teams work in DevOps; leadership sees the same progress here |
| **Escalations, updates, stakeholders** | Issues reach the right person, with a history of follow-up |

Full technical detail: **[Strategic Project Management Module](../project-management-module/README.md)**.

### ⑥ Measure: governed KPIs

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    K1["Draft"] --> K2["Pending BI review<br/>definition · source ·<br/>refresh"] --> K3["Active"]
    K3 --> K4["Under redesign"] --> K2
    K3 --> K5["Retired"]
    K3 --> HO["Hand-off to<br/>Planning & Monitoring"]
    HO --> TG["Targets &<br/>breakdowns"]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class K1 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class K2 c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class K3 c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class K4 c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class K5 c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class HO c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class TG c6
```

- **KPI definition:** type (input, process, output, outcome and their sub-levels), measurement and refresh frequency, and source system (BI, HMIS, CRM, manual).
- **Targets** come from a known source: top-down or bottom-up, financial model, HR planning, cascade, forecast or re-forecast. Each starts as *Draft* and moves to *Approved*.
- **Achievement breakdowns** explain a number by account, physician, specialty, platform, payment type or revenue stream.
- **Weekly SPI** snapshots and **user achievement** scores turn execution into measurable performance.

### ⑦ Review & align: the quarterly loop

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S["📅 Alignment session<br/>annual · Q1 · Q2 · Q3 · Q4"] --> L["Alignment line per KPI<br/>operational coverage ·<br/>service coverage"]
    L --> V{"Coverage verdict"}
    V -->|covered| OK["✅ Aligned"]
    V -->|gap| GP["⚠️ Gap remaining<br/>gap note + next action"]
    GP --> DEC["🗒️ Decision log"]
    DEC --> REV["Revise strategy ·<br/>add a move ·<br/>scale up a POC"]
    OK --> CL["Closed"]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S,CL c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class L c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class V c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class OK c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class GP c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class DEC c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class REV c6
```

Each session checks, **KPI by KPI**, whether the current moves really cover the target, both operationally and at service level. Gaps become decisions, decisions update the strategy, and the cycle starts again.

## The data behind the cycle

About 40 connected tables, simplified:

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
erDiagram
    STRATEGIC_THEME ||--o{ ORGANISATIONAL_OBJECTIVE : "has"
    ORGANISATIONAL_OBJECTIVE ||--o{ OBJECTIVE_DEPARTMENT : "shared with"
    OBJECTIVE_DEPARTMENT ||--o{ STRATEGY : "designs"
    STRATEGY ||--o{ STRATEGY_KPI : "commits to"
    STRATEGY ||--o{ MOVE : "cascades into"
    STRATEGY ||--o{ DECISION_LOG : "audited by"
    STRATEGY ||--o{ ALIGNMENT_SESSION : "reviewed in"
    ALIGNMENT_SESSION ||--o{ ALIGNMENT_LINE : "checks"
    KPI ||--o{ ALIGNMENT_LINE : "covered?"
    STRATEGY_KPI ||--o{ TACTIC : "moved by"
    STRATEGY_KPI ||--o{ POC : "moved by"
    TACTIC }o--|| EXECUTION_CATEGORY : "type"
    POC }o--|| EXECUTION_CATEGORY : "type"
    POC ||--o| PROJECT_REQUEST : "raises"
    PROJECT_REQUEST ||--o| PROJECT : "creates"
    TACTIC ||--o{ PROJECT : "delivered by"
    POC ||--o{ PROJECT : "scaled into"
    MOVE ||--o{ PROJECT : "of type project"
    PROJECT ||--o{ PHASE_PROGRESS : "per phase"
    PROJECT ||--o{ MILESTONE : "planned as"
    MILESTONE ||--o{ TASK : "contains"
    PROJECT ||--o{ KPI_ASSIGNMENT : "targets"
    KPI ||--o{ KPI_ASSIGNMENT : "assigned"
    KPI ||--o{ PLANNING_MONITORING : "targets & actuals"
    PLATFORM ||--o{ KPI_ACHIEVEMENT_BREAKDOWN : "explains"
```

| Layer | Tables |
|---|---|
| Direction | Strategic Theme · Organisational Objective · Objective Department · Department Objectives · Objectives Weight · Objective Initiation · Objectives Leaders |
| Strategy | Strategy · Strategy KPI · Moves · Revision Comment · Decision Log · Execution Category |
| Moves | Strategy Tactic · Strategy POC · Process |
| Execution | Project Request · Projects · Project Classification · Family / Domain · Project Epic · Phase Progress · Milestones · Tasks · Updates · Escalations · Stakeholders · Project Gaps |
| Measurement | KPIs · KPI Assignment · Planning & Monitoring · KPI Achievement Breakdown · Platform · Weekly SPI · User Achievement · Gap Analysis |
| Review | Alignment Session · Alignment Line · Alignment Stakeholder |

## What this gives the business

- 🔗 **Line of sight:** every task traces up to a theme, and every theme down to the work delivering it.
- 🚦 **Gates, not surprises:** five strategy checkpoints and two approval chains stop half-ready work early.
- 🧪 **Test before you scale:** new ideas go through POCs with a design review before money goes into projects.
- 📏 **Honest dates:** baselines change only through an approved request, with the reason recorded.
- 📈 **Trusted numbers:** KPIs pass BI review before going live, and every target has a declared source.
- 🔁 **A real loop:** quarterly alignment checks KPI coverage and feeds decisions back into the strategy.

---

[← All Power Platform solutions](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)
