# ⚡ Automation Flows · Project Management Module

13 Power Automate cloud flows in the solution. Connectors: **Dataverse**, **Office 365 Outlook** and **Microsoft Teams**.

## Overview

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph EVT["Row events"]
        NP[New project]
        AS[Approval status changed]
        CR[Cancel request changed]
        SA[Strategy action changed]
        MP[Milestone planned progress]
        PP[Project planned progress]
        NE[New escalation]
        NS[New stakeholder]
        NU[New update]
    end
    subgraph SCH["Schedules"]
        W[Weekly]
        D[Daily]
        M5[Every 5 min]
    end
    NP --> F1[Approval]
    AS --> F2[Started Project]
    CR --> F3[Cancel Request]
    SA --> F4[Strategic Projects]
    MP --> F5[Update Planned Project Progress]
    MP --> F6[Update Milestone SPI]
    PP --> F7[Update SPI]
    NE --> F8[New Escalation]
    NS --> F9[New Stakeholder Notification]
    NU --> F10[New Update]
    W --> F11[Weekly SPI]
    D --> F12[Escalation Reminder]
    M5 --> F13[Update Planned Milestone Progress]
    F1 & F2 & F3 & F8 & F9 & F10 & F12 --> MAIL[📧 Outlook]
    F1 & F8 & F9 & F12 --> TEAMS[💬 Teams]
    F2 & F3 & F4 & F5 & F6 & F7 & F11 & F13 --> DV[(Dataverse<br/>updates)]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class NP,AS,CR,SA,MP,PP,NE,NS,NU,F6,F13 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class W,D,M5,F7,MAIL c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class F1,F8,TEAMS c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class F2,F9,DV c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class F3,F10 c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class F4,F11 c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class F5,F12 c6
    style EVT fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style SCH fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

## Flow catalogue

| # | Flow | Trigger | What it does |
|---|---|---|---|
| 1 | **Approval** | Project created | Looks up the creator and approver, sends the approval e-mail and posts to Teams |
| 2 | **Started Project** | Project *approval status* changed | Sets the project to started and e-mails the owner |
| 3 | **Cancel Request** | Project *status / cancel request* changed | Checks the request, updates the project and e-mails the creator and assignee |
| 4 | **Strategic Projects** | Strategy action changed | Reads creator, assignee, PMO, follow-up, company and sponsor, then creates the linked strategic project when conditions are met |
| 5 | **Update Planned Project Progress** | Milestone *planned progress* changed | Recalculates the project's planned progress from its milestones |
| 6 | **Update Milestone SPI** | Milestone *planned progress* changed | Updates the milestone's SPI |
| 7 | **Update SPI** | Project *planned progress* changed | Updates the project's SPI |
| 8 | **Update Planned Milestone Progress** | Every 5 minutes | For every project and milestone, takes the earliest task start and latest due date, and updates planned progress |
| 9 | **Weekly SPI** | Weekly | For each active project, counts updates and escalations, then adds or updates the project's Weekly SPI snapshot (completed projects handled separately) |
| 10 | **New Escalation** | Escalation created | E-mails and messages the person escalated to, with the project context |
| 11 | **Escalation Reminder** | Daily | Lists open escalations and reminds each owner by e-mail and Teams |
| 12 | **New Stakeholder Notification** | Stakeholder added | Notifies the stakeholder and the project creator |
| 13 | **New Update** | Update created | E-mails the leader with the project update |

## Example: approval to start

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
sequenceDiagram
    autonumber
    actor PO as Project owner
    participant APP as Projects-View
    participant DV as Dataverse
    participant F1 as Flow · Approval
    participant AP as Approver
    participant F2 as Flow · Started Project
    PO->>APP: Submit 4-step wizard
    APP->>DV: Create project (status Pending)
    DV-->>F1: Row created
    F1->>AP: E-mail + Teams message
    AP->>DV: Set approval status = Approved<br/>(column security: approvers only)
    DV-->>F2: Approval status changed
    F2->>DV: Mark project as started
    F2->>PO: "Your project is approved" e-mail
```

## Example: escalation loop

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
sequenceDiagram
    autonumber
    actor U as Team member
    participant DV as Dataverse
    participant F8 as Flow · New Escalation
    participant F11 as Flow · Escalation Reminder (daily)
    actor E as Escalated-to person
    U->>DV: Add escalation on a project
    DV-->>F8: Row created
    F8->>E: E-mail + Teams with project details
    loop Every day while open
        F11->>DV: List open escalations
        F11->>E: Reminder e-mail + Teams
    end
```

---

[← Back to the module](../README.md)
