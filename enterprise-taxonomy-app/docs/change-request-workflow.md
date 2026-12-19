# 🔁 Change-Request & Approval Workflow

How a change to master data, such as a new department, a renamed function, a new sub-specialty or a new client branch, travels from request to implementation.

## The request

| Field | Purpose |
|---|---|
| Request type | **Add** or **Modify** |
| Entity type | Operating profile · Business unit · Sector · Department · Function · Section · Sub-section · Position · Specialty · Sub-specialty · Diagnosis · Scope · Specialization · Doctor · Area · Region |
| Business justification, description, supporting document | Why the change is needed |
| Target record, modification type | What exactly changes (for *Modify*) |
| Effective from / to | When the change takes effect |
| Review route | **BT & HR** or **Clinical Governance** |
| Reviewer comment, implementation status | Decision trail |

## Statuses

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S([Submitted]) --> EA["Pending EA review"]
    EA --> RT{Review route}
    RT -->|organisation| BH["Pending BT & HR review"]
    RT -->|clinical| CG["Pending Clinical<br/>Governance review"]
    EA --> SH["Pending stakeholder review"]
    BH & CG & SH --> FR["Pending final review"]
    FR --> AP["✅ Approved"]
    FR --> RJ["❌ Rejected"]
    AP --> IM["Implemented"]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S,AP c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class EA,RJ c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class RT,IM c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class BH c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class CG c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class SH c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class FR c6
```

## The flows

| Flow | Trigger | What it does |
|---|---|---|
| **Taxonomy Request Approval** | Request changed | Builds an adaptive card and routes it to the right group: EA, BT & HR or Clinical Governance. Tells the requester at each step and on approval. |
| **Auto-Escalate to Final Review** | Every 5 minutes | Finds requests waiting too long and sends them to final review with an escalation note |
| **Auto-Approve Account / Sub-account / Branch** | Every 5 minutes | For commercial records still pending EA after the 15-minute window, finds the account type and the parent country and geography, creates or updates the record, and logs the result or the error |
| **Notify Implemented Change** | Request updated to implemented | Posts a Teams card with the record's full parent path (e.g. company › region › BU › department) and the implementation lines |
| **Capture Env Snapshot** | Snapshot requested | Reads choices, tables, relationships, solutions and components from each environment and stores them as a file for validation |
| **Notify Plan Added** | Solution sync changed | Tells the module owner in Teams that a new plan was added |
| **New business rules added** | Business-rule request created | Starts an approval, updates the status and e-mails the result |
| **DB Changes** | Excel of database changes uploaded | Reads each row and adds or removes table and column records in the model catalogue |

## Example

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
sequenceDiagram
    autonumber
    actor R as Department manager
    participant F as OrgMaster request form
    participant DV as Dataverse
    participant AP as Flow · Request Approval
    actor EA as Enterprise Architecture
    actor HR as BT & HR
    participant N as Flow · Notify Implemented
    R->>F: "Add a new Function under Finance"
    F->>DV: Request = Pending EA review
    DV-->>AP: Changed
    AP->>EA: Teams card
    EA->>DV: Route → BT & HR
    AP->>HR: Teams card
    HR->>DV: Pending final review → Approved
    DV->>DV: Function created (effective from date)
    DV-->>N: Implemented
    N->>R: Teams card: Finance › New Function created
```

---

[← Back to the app](../README.md)
