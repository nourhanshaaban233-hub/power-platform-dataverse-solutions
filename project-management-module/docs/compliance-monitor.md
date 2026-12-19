# 🛡️ Compliance Monitor

**A no-code rule engine for any table in a model-driven app.** Governance teams define a rule (for example "approved projects with no milestone after 14 days"), see who breaks it month by month against a KPI target, and escalate rows straight to a person or a Teams channel. No developer is needed per rule.

![Web resource](https://img.shields.io/badge/Web%20resource-3.7k%20lines-742774)
![Dataverse](https://img.shields.io/badge/Dataverse-Web%20API%20%2B%20Xrm-0B556A)
![Teams](https://img.shields.io/badge/Teams-webhooks-6264A7?logo=microsoftteams&logoColor=white)

---

## How a rule works

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    T[Pick an app table<br/>loadAppTables] --> C[Add conditions<br/>column · operator · value]
    C --> TYPES{Condition type}
    TYPES -->|simple| OD[OData filter<br/>runs on the server]
    TYPES -->|date offset| OD
    TYPES -->|column vs column| MEM[In-memory check]
    TYPES -->|sub-grid count| SG[Count related rows]
    OD & MEM & SG --> RES[Matching rows]
    RES --> BD[Breakdown by any column<br/>month by month]
    KT[(KPI targets)] --> BD
    RES --> ESC[Escalate a row]
    ESC --> P[Teams message to a person]
    ESC --> CH[Teams channel webhook]
    AUD[(Audit log)] --> ACT[Who edited what<br/>excluding service accounts]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class T,BD c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class C,KT c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class TYPES,ESC c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class OD,P c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class MEM,CH c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class SG,AUD c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class RES,ACT c6
```

## Features

| Feature | Detail |
|---|---|
| **Any table** | Reads the app's tables and columns from metadata, so new tables work without code changes |
| **Rich operators** | Choices, lookups, dates (including "older than N days"), numbers, column-vs-column comparisons, sub-grid counts |
| **Hybrid evaluation** | Simple conditions go to the server as OData; complex ones run in the browser on the returned rows |
| **Breakdowns** | Group the matching rows by any column, month by month, compared with saved KPI targets |
| **Saved rules** | Stored in the `Compliance Rule` table, linked to the policy `Rule` they enforce |
| **Escalation** | One click sends a formatted message to a user or a saved Teams channel |
| **Activity audit** | Distinct editors and edit counts per user from the audit log, with exclusion rules for system accounts |

## Where it sits

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    POL[(Policies)] --> RUL[(Rules<br/>procedure · mapping · threshold)]
    RUL --> CR[(Compliance Rule<br/>saved conditions)]
    CR --> CM[Compliance Monitor]
    CM --> APPDATA[(Any app table<br/>projects · tasks · updates …)]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class POL c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class RUL c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class CR c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class CM c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class APPDATA c4
```

---

[← Back to the module](../README.md)
