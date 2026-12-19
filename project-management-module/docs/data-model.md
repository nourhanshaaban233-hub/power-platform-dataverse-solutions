# 🗄️ Data Model · Project Management Module

22 custom Dataverse tables, plus the platform's users and business units. Counts are custom columns (lookups included); "Links to" lists the main lookups.

## Domains

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph STRAT["🎯 Strategy"]
        S1[Department Objectives]
        S2[KPIs]
        S3[Objectives Weight]
        S4[Gap Analysis]
    end
    subgraph PORT["📁 Portfolio"]
        P1[Main Projects]
        P2[Sub Projects]
        P3[Projects]
        P4[Entities]
        P5[Sections]
    end
    subgraph EXEC["🛠️ Execution"]
        E1[Milestones]
        E2[Tasks]
        E3[Updates]
        E4[Escalations]
        E5[Projects Stakeholders]
        E6[Sources]
    end
    subgraph VALUE["💰 Value"]
        V1[Revenue Management]
        V2[KPIs Assignment]
        V3[Weekly SPI]
    end
    subgraph GOV["🛡️ Governance"]
        G1[Project Role]
        G2[Policies]
        G3[Rule]
        G4[Compliance Rule]
    end
    STRAT --> PORT --> EXEC
    PORT --> VALUE
    GOV -.controls.-> PORT
    GOV -.monitors.-> EXEC
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S1,S2,S3,S4 c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class P1,P2,P3,P4,P5 c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class E1,E2,E3,E4,E5,E6 c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class V1,V2,V3 c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class G1,G2,G3,G4 c4
    style STRAT fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style PORT fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style EXEC fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style VALUE fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
    style GOV fill:#F4F7FB,stroke:#B8C4D6,stroke-width:1px,color:#33415C
```

## Tables

| Domain | Table | Logical name | Custom columns | Links to |
|---|---|---|---|---|
| Portfolio | **Projects** | `cr603_projects` | 57 (17 lookups, 14 choices) | objectives, strategy, main / sub project, entity, company, region, BU, department, function, users |
| Portfolio | Main Projects | `cr603_mainprojects` | 1 | — |
| Portfolio | Sub Projects | `cr603_subprojects` | 2 | main project |
| Portfolio | Entities | `cr603_entities` | 1 | — |
| Portfolio | Sections | `cr603_sections` | 5 | department, function |
| Execution | **Tasks** | `hx_tasks` | 108 (31 lookups, 25 choices) | project, milestone, parent task, objective, KPI, process, tactic, POC, update, meeting task, source, users |
| Execution | Milestones | `projm_milestones` | 12 | project, owner |
| Execution | Updates | `objectiv_updates` | 13 | project, milestone, task, objective, user |
| Execution | Escalations | `projm_escalations` | 7 | project, escalated-to user |
| Execution | Projects Stakeholders | `projm_projectsstakeholders` | 6 | project, user, department |
| Execution | Sources | `hx_sources` | 3 | — |
| Strategy | **KPIs** | `strategy_kpis` | 56 (14 lookups, 20 choices) | strategy, action, process, region, department, function, section, parent KPI |
| Strategy | Department Objectives | `strategy_objectives` | 10 | strategy, region, function, owner |
| Strategy | Objectives Weight | `objectiv_objectivesweight` | 17 | objective, strategy, tactic, POC, department, BU |
| Strategy | Gap Analysis | `objectiv_gapanalysis` | 7 | task, objective weight, user |
| Value | Revenue Management | `projm_revenuemanagment` | 26 (24 monthly figures) | project |
| Value | KPIs Assignment | `projm_kpisassigment` | 12 | project, KPI, department |
| Value | Weekly SPI | `project_weeklyspi` | 8 | project |
| Governance | Project Role | `project_projectrole` | 7 | user, BU, department, region |
| Governance | Policies | `plc_policy` | 19 | region, BU, department, function, process, attachment |
| Governance | Rule | `plc_rule` | 21 | policy, KPI, region, BU, department, function |
| Governance | Compliance Rule | `new_compliancerule` | 17 | rule |

## Key choice lists

| Choice | Values |
|---|---|
| Project status | Not started · In Progress · Onschedule · Delayed · On Hold · Pending · Completed · Cancelled |
| Approval status | 🕘 Pending · ✅ Approved · ❌ Rejected |
| Resubmission status | Needs Action · Resubmit · Final |
| Cancel request | Pending · Under Review · Canceled |
| Project category | Revenue Generating · Non Revenue Generating · Cost Saving |
| Project sub-category | Service Development · Development Process · Development HR · Market Development · Expansion · Operation Growth · Operation Efficiency · Cost Saving |
| Strategic type | Strategic · Non Strategic |
| Strategy link | Corporate · Market · Departmental · Specialty strategy · Non Strategic |
| Priority | Critical · High · Medium · Low |
| Period | Short · Medium · Long term |
| Role level | Module Admin · Region Admin · BU Admin · Departmental Admin |
| KPI type | Input · Process · Sub Process · Output · Sub Output · Outcome · Sub Outcome |
| Objective status | On-Track · Off-Track |
| Notes level | Leader Gaps · Objective Gaps · Task Gaps |
| Policy type / status | Patient Care · Administrative · Departmental / Draft · Approved · Published |
| Rule type | Procedure · Rule Mapping · Threshold |

## Design notes

- **One task table for everything.** Project tasks, strategy tactics and POCs, meeting tasks and planning items share `hx_tasks`, so workload and delays can be reported across all of them in one place.
- **Organisation as master data.** Region, BU, department and function are lookups to shared tables, not text, so filters, security scope and Power BI all agree.
- **Approval status is protected** by a column security profile: only approvers can change it, even users who can edit the project.
- **Revenue as 24 monthly columns** (12 targets + 12 actuals) keeps data entry in one form row and makes the Power BI unpivot simple.

---

[← Back to the module](../README.md)
