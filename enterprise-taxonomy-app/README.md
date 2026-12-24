# 🏷️ Enterprise Taxonomy App: One Official Name for Everything

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="overview-dark.svg">
  <img src="overview-light.svg" width="480" alt="Departments, clinics, processes and KPIs in one list. Organization tree with one branch lit from company to teams, next to the details of the selected unit. ~100 database tables. ~40 small apps inside.">
</picture>
</p>

In a hospital group, the same department can have four different names in four systems. This app keeps one official list for departments, clinics, processes and KPIs.

- **Problem:** When names do not match, reports disagree and a reorganisation breaks dashboards and access rights.
- **What I did:** Built the list on about 100 connected tables with about 40 small apps, and an approval path for every change.
- **Result:** One record and one code per unit, with start and end dates. Every change is requested, reviewed and announced.

**[▶ Try the live demo](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/enterprise-taxonomy-app/prototype.html)** · **[How a change gets approved](docs/change-request-workflow.md)**

*Dataverse, Power Apps, JavaScript, Power Automate, Teams*

> **Work project.** The logic and structure are real. Company names, addresses, people and data were removed.

---

## 🖥️ Try the OrgMaster app

**[▶ Open the live demo](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/enterprise-taxonomy-app/prototype.html)** · **[Start the guided tour](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/enterprise-taxonomy-app/prototype.html?tour)**

This is the design and logic of the real page, with a made-up company in place of the real tables. The tour asks for a new team, approves it and finds it in the tree.

<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/enterprise-taxonomy-app/prototype.html"><img src="prototype-tree.png" width="49%" alt="Organization tree with one branch lit from company to teams, and the details of the selected function"></a>
  <a href="https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/enterprise-taxonomy-app/prototype.html"><img src="prototype-governance.png" width="49%" alt="Taxonomy governance: counts, filters and the list of change requests with their status and reviewer"></a>
</p>

| Page | What you can do |
|---|---|
| **Relationship Guide** | Click a level to read what it is, how many records it has and some examples |
| **Organization, Clinical and Commercial Tree** | Filter, search, and click a box to light its branch and open its details |
| **ERD** | See the tables, columns and lookups, then zoom, drag and search |
| **Taxonomy Governance** | Send a request, review it, upload many records from Excel, export the approved ones |

The other small apps on this page (process and KPI, semantic cube, system model and dictionary) are described below. They are not in the demo.

## Why it matters

| Without a taxonomy | With the Enterprise Taxonomy App |
|---|---|
| The same department has different names in HR, finance, the HMIS and SharePoint | One record, one code, valid from / valid to |
| KPIs are defined differently in every report | One KPI master with formula, polarity, unit, layer and an approved definition |
| Reorganisations break dashboards and security | Changes are requested, reviewed and implemented, then announced in Teams |
| Nobody knows which tables and columns exist across environments | Environment snapshots and validation runs compare the model with the plan |

## Six taxonomy domains

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    APP(["🏷️ Enterprise Taxonomy App"])
    APP --> ORG["🏢 Organisation<br/>company · region · BU · sector ·<br/>department · function · section ·<br/>position · person"]
    APP --> CLIN["🩺 Clinical<br/>specialty · sub-specialty ·<br/>diagnosis · doctor assignment ·<br/>HMIS structure"]
    APP --> COMM["💼 Commercial<br/>account · sub-account · branch ·<br/>portfolio"]
    APP --> PK["⚙️ Process & KPI<br/>function → process category →<br/>main process → sub-process → activity ·<br/>KPI master"]
    APP --> SEM["📐 Semantic layer<br/>cubes · measures · dimensions ·<br/>KPI bindings · drivers · rules"]
    APP --> SYS["🗄️ Application / system<br/>modules · tables · columns ·<br/>relationships · choices · environments"]
    APP --> DICT["📖 Business & solution dictionary<br/>terminology · clusters · teams ·<br/>value streams"]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class APP,DICT c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class ORG c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class CLIN c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class COMM c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class PK c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class SEM c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class SYS c6
```

## Architecture

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph USERS["👥 Users"]
        RQ[Any employee<br/>requests a change]
        EA[Enterprise<br/>Architecture]
        BT[BT & HR]
        CG[Clinical<br/>Governance]
        BI[BI team]
    end
    subgraph APPS["🧩 Model-driven apps + mini-apps"]
        OM[OrgMaster<br/>trees · ERD · bulk upload ·<br/>request form]
        PKT[Process & KPI<br/>taxonomy]
        SC[Semantic Cube<br/>module + graph sync]
        AST[Application / System<br/>taxonomy]
        BSD[Business & Solution<br/>Dictionary]
    end
    subgraph DV["🗄️ Dataverse · ~100 tables"]
        MD[(Master data)]
        REQ[(Requests ·<br/>change logs)]
        META[(Model metadata ·<br/>snapshots)]
    end
    subgraph AUTO["⚡ Power Automate"]
        AP[Approval routing]
        ESC[Auto-escalate overdue]
        IMP[Auto-implement<br/>commercial records]
        SNAP[Capture environment<br/>snapshot]
    end
    KG[(🧠 Knowledge graph<br/>for AI agents)]
    USERS --> APPS --> DV
    DV --> AUTO --> DV
    AUTO -->|adaptive cards| TEAMS[💬 Teams]
    SC -->|graph sync| KG
    MD --> PBI[📊 Power BI ·<br/>security · SharePoint]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class RQ,EA,BT,CG,BI c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class OM,PKT,SC,AST,BSD c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class MD,REQ,META c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class AP,ESC,IMP,SNAP c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class KG c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class TEAMS c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class PBI c6
    style USERS fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style APPS fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style DV fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style AUTO fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

## 🏢 Organisation, clinical and commercial trees (OrgMaster)

The **OrgMaster** mini-app (~1.4 MB, 330 functions) shows the organisation as browsable trees, with filters, a node view, a relationship guide and an ERD:

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    subgraph ORG["Organisation tree"]
        CO[Company] --> RG[Region]
        RG --> BU[Business unit]
        BU --> SE[Sector]
        SE --> DE[Department]
        DE --> FU[Function]
        FU --> SC[Section]
        SC --> SS[Sub-section]
        FU --> PO[Position]
        PO --> PE[Person<br/>assignment]
    end
    subgraph CLI["Clinical tree"]
        SP[Specialty] --> SB[Sub-specialty]
        SP --> DX[Diagnosis]
        SP --> DR[Doctor<br/>assignment]
        EN[Entity] --> SZ[Specialization]
    end
    subgraph COM["Commercial tree"]
        AC[Account] --> SA[Sub-account] --> BR[Branch]
    end
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class CO,RG,BU,SE,DE,FU,SC,SS,PO,PE c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class SP,SB,DX,DR,EN,SZ c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class AC,SA,BR c2
    style ORG fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style CLI fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style COM fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

| Feature | What it gives the business |
|---|---|
| **Tree views** | Organisation, clinical and commercial hierarchies, each node with its code, HR code and validity dates |
| **Relationship guide & ERD** | Explains how the levels connect, for business users and developers |
| **Bulk upload from Excel** | Load a reorganisation in one go, validated before saving |
| **Change request form** | Anyone can ask to add or modify a unit, with a justification and supporting document |
| **Governance tab** | The approval cycle, who reviews what, and the status of every request |

**Validity dates** (`effective from / to`) let a reorganisation be planned ahead and history stay reportable.

### How the page is built

```mermaid
flowchart LR
    T[(Dataverse<br/>tables)] -->|"1 · read"| R[Read in parallel<br/>and try again on error]
    R -->|"2 · join"| E[Boxes and links<br/>in memory]
    E --> TR[Trees]
    E --> GU[Guide]
    M[(Table<br/>metadata)] --> ER[Entity diagram]
    F[Request form] -->|"3 · check rules"| Q[(Change<br/>requests)]
    Q --> RV{"4 · Review"}
    RV -->|approved| W[Lock the request,<br/>write the record,<br/>link its parents]
    W -->|"5 · save"| T
    RV -->|rejected| X[Keep the reason]
    classDef data fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class T,M,Q data
    classDef step fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class R,E,W step
    classDef view fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class TR,GU,ER,F view
    classDef choice fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class RV choice
    classDef stop fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class X stop
```

| Part | Functions | Input | Output | Rule |
|---|---|---|---|---|
| **Read** | `readTable` `runLimited` `retrieveWithRetry` | Table and column names | Rows of all levels | Up to six tables at a time. A failed call is tried again |
| **Join** | `makeNode` `buildEdges` `uniqueEdges` | Rows and their lookups | Boxes and links | The same link is kept only once |
| **Draw a tree** | `renderTree` `applyTreeTraceFast` `drawTreeConnectors` | Boxes, links, filters | The tree and its lines | Only the boxes that pass the filters are drawn |
| **Entity diagram** | `neLoadMeta` `neBuildModel` `neAutoLayout` | Table metadata | Tables, columns and lookups | Nothing is typed by hand |
| **Request form** | `govOnEntityTypeChange` `govBuildPayloadFromForm` `submitGovForm` | Kind of record and answers | One change request | Each kind shows only its own fields and parents |
| **Review** | `govCanActOnRequest` `govDoAction` `govUpdateLiveStatus` | Request, person and role | New status and comment | Buttons follow the role. A request in BT & HR review must pass Final Review |
| **Write the record** | `govClaimForAutoImplementation` `govAutoImplementAdd` `govAutoImplementModify` | Approved request | New or changed record with its links | The request is locked first, so it is written once. Problems go to a person |
| **Bulk upload** | `govBulkBuildTemplate` `govBulkValidate` `govBulkSubmit` | Excel file | One request for each good row | Every row is checked before anything is sent |

## 🔁 Change-request workflow

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
stateDiagram-v2
    [*] --> PendingEA: Request submitted
    PendingEA --> PendingBTHR: Organisation change
    PendingEA --> PendingClinical: Clinical change
    PendingEA --> PendingStakeholder: Needs stakeholder input
    PendingBTHR --> PendingFinal
    PendingClinical --> PendingFinal
    PendingStakeholder --> PendingFinal
    PendingEA --> PendingFinal: Overdue → auto-escalated
    PendingFinal --> Approved
    PendingFinal --> Rejected
    Approved --> Implemented: Record created or updated
    Implemented --> [*]: Teams announcement
    Rejected --> [*]
```

- **Routing by type:** 16 entity types (operating profile, BU, sector, department, function, section, position, specialty, diagnosis, doctor, region…) go to **BT & HR** or **Clinical Governance**.
- **No request gets stuck:** a flow checks every 5 minutes and moves overdue requests to final review.
- **Safe automation:** low-risk commercial records (account, sub-account, branch) still waiting for EA after the 15-minute window are approved and implemented automatically, with any error logged.
- **Everyone is informed** by Teams adaptive cards to the review groups, the requester, and on implementation.

Full detail: **[docs/change-request-workflow.md](docs/change-request-workflow.md)**

## ⚙️ Process & KPI taxonomy

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph PROC["Process hierarchy"]
        F[Function] --> PC[Process category] --> MP[Main process] --> SP[Sub-process] --> AC[Activity]
    end
    subgraph KPI["KPI master"]
        K[KPI<br/>formula · unit · polarity ·<br/>aggregation · layer]
    end
    PROC -->|process ↔ KPI mapping| KPI
    RQ[Process or KPI<br/>request] --> EA{EA review} --> BT{BT approval} --> BI{BI approval}
    BI -->|approved| K
    K --> DAX[DAX validation log]
    K --> HIER[Semantic KPI<br/>hierarchy mapping]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class F,PC,MP,SP,AC,HIER c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class K c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class RQ c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class EA c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class BT c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class BI c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class DAX c6
    style PROC fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style KPI fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

- **Process requests** choose a level (function → activity), a scope (group or country) and whether to link a **new, existing or no KPI**.
- **KPI requests** pass **EA → BT → BI** approval. Each KPI records its *business layer* (input, process, output, outcome), its *causal layer* (cause, driver, effect), polarity, unit and aggregation rule.
- A **DAX validation log** confirms the measure behind each KPI really computes, and **change logs** keep the history of every process and KPI.

## 📐 Semantic layer: the "Pulse" cube module

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    CU[Cube catalog] --> ME[Measure catalog]
    DI[Dimension catalog] --> DM[Dimension members]
    ME --> MDM[Measure ↔ dimension<br/>mapping]
    DI --> MDM
    KM[KPI master] --> KB[KPI ↔ measure<br/>binding]
    ME --> KB
    KB --> CF[Context filters]
    KB --> DR[Driver relationships<br/>which KPI moves which]
    KB --> ER[Evaluation rules<br/>target · baseline · growth]
    ER --> IS[Investigation steps<br/>what to check when red]
    KB -->|approve & sync| GR[(Knowledge graph)]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class CU,CF c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class ME,DR c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class DI,ER c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class DM,IS c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class MDM,GR c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class KM c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class KB c6
```

This is the bridge between **business KPIs** and **analytics**. Each KPI is bound to a governed measure with its dimensions, filters, drivers and evaluation rules, then synced to a **knowledge graph**. AI agents can then answer *"why did this KPI drop?"* using approved definitions instead of guesses. A guided wizard creates the chain in the right order, and a **graph sync monitor** shows which KPIs are waiting, approved or synced.

## 🗄️ Application / system taxonomy: governing the data model itself

| Mini-app | Purpose |
|---|---|
| **Overview** | Health score per module: tables, columns, relationships, completeness |
| **Data model** | Planned tables, columns, choices and relationships per module, with Excel import and export |
| **ERD** | Interactive diagram of any module's model, with drag, zoom and keys |
| **Build from plan** | Creates planned tables and columns in Dataverse from the approved design |
| **Validation** | Compares the plan with a metadata workbook, the live environment or a solution export |
| **Env snapshot** | Captures tables, columns, relationships, choices, solutions and components from each environment (dev, live, IT) |
| **Solutions** | Tracks which solution carries which module, with approval gates |
| **Schema business-rule & DB-change requests** | Requests for new features, change requests or data-management rules, approved before the database changes |

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    PLAN[(Planned model<br/>module · entity · column ·<br/>relationship · choice)] --> BUILD[Build from plan]
    BUILD --> ENV[(Dataverse<br/>environments)]
    ENV -->|flow: capture| SNAP[(Env snapshots)]
    PLAN --> VAL{Validation run}
    SNAP --> VAL
    VAL --> RES[Validation results<br/>missing · extra · mismatched]
    RES -->|fix| PLAN
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class PLAN c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class BUILD c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class ENV c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class SNAP c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class VAL c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class RES c5
```

## 📖 Business & solution dictionary

A shared glossary of business terms grouped by **cluster, channel and team**, with **value streams**, discussion topics and the data model of each solution module, plus export and import templates. New joiners and developers read the same definitions.

## What this gives the business

- 🧭 **One language** across HR, finance, clinical systems, SharePoint, Power BI and AI agents.
- 🛂 **Controlled change:** reorganisations, new specialties and new KPIs go through EA, BT & HR, Clinical Governance and BI review, with a full log.
- ⚡ **Fast where safe:** overdue requests escalate automatically, and low-risk commercial records implement themselves.
- 📏 **Trusted KPIs:** every KPI has an approved definition, a validated DAX measure and declared drivers.
- 🗄️ **A data model you can audit:** plan vs reality, across environments, on demand.

---

[← All Power Platform solutions](../README.md) · **Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221)
