# ⚡ Power Platform and Dataverse Solutions

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/overview-dark.svg">
  <img src="assets/overview-light.svg" width="480" alt="Business apps that share one governed database. Project app with a menu, totals and a card for each project. 4 connected solutions. 4 live demos to try.">
</picture>
</p>

Four business apps I designed and built for a healthcare group. They take a yearly strategy down to projects and results, keep one official list of names, and run a large SharePoint move. A Python toolkit fills them with data safely.

- **Problem:** Projects lived in spreadsheets and emails, and each system had its own name for the same department.
- **What I did:** Designed the shared database, built the apps on top of it, and automated approvals and reminders.
- **Result:** One connected system: every project links to the strategy behind it, and every department has one official name.

**[▶ Try the project app](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/project-management-module/prototype.html)** · **[▶ Try the names app](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/enterprise-taxonomy-app/prototype.html)** · **[▶ Try the SharePoint tracker](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html)** · **[▶ Try the migration toolkit](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html)** · [See the strategy cycle](strategy-execution-cycle) · **[Technical guide](TECHNICAL.md)**

*Power Apps, Dataverse, Power Automate, Power BI, JavaScript*

> **Work project.** The logic and structure are real. Company names, addresses, people and data were removed.

---

## Solutions

| | Solution | What it is | Status · prototype |
|---|---|---|---|
| 🎯 | **[Strategy Execution Cycle](strategy-execution-cycle/README.md)** | The full business cycle: themes → objectives → strategies → moves (tactics & POCs) → approvals → projects → governed KPIs → quarterly alignment, on ~40 connected tables | ✅ Published |
| 🗂️ | **[Strategic Project Management Module](project-management-module/README.md)** | Portfolio intake → approval → milestones and tasks → revenue and KPIs → escalations, with a 25k-line custom app, 22 tables, 13 flows, a compliance rule engine and an embedded Power BI dashboard | ✅ Published · [▶ live prototype](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/project-management-module/prototype.html) |
| 🏷️ | **[Enterprise Taxonomy App](enterprise-taxonomy-app/README.md)** | One governed master-data platform: organisation, clinical, commercial, process and KPI taxonomies, a semantic cube layer synced to a knowledge graph, and data-model governance. ~100 tables, ~40 mini-apps, 8 flows | ✅ Published · [▶ live prototype](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/enterprise-taxonomy-app/prototype.html) |
| 🧭 | **[SharePoint Revamp Tracker](sharepoint-revamp-tracker/README.md)** | One master checklist for every Teams channel: a live dashboard, bulk update with review and undo, a weekly report and a change log. 11 tables, 7 screens, with Python scripts that create, load and publish | ✅ Published · [▶ live prototype](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/sharepoint-revamp-tracker/prototype.html) |
| 🔁 | **[Dataverse Migration Toolkit](dataverse-migration-toolkit/README.md)** | Python scripts that move data to a live system: compare, dry run, guarded copy, merge and a full undo. Runs on a practice database with invented data | ✅ Published · [▶ live prototype](https://nourhanshaaban233-hub.github.io/power-platform-dataverse-solutions/dataverse-migration-toolkit/prototype.html) |
| 📑 | Report data management app | Model-driven app for the report reference and submission cycle | 🔄 Next |
| 📱 | Canvas app (SharePoint & Dataverse versions) | The same app on two data sources, compared | 🔄 Next |

## How the pieces fit

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    MD[(Organisation master data<br/>regions · BUs · departments ·<br/>functions)] --> PM[Project Management<br/>Module]
    MD --> TX[Taxonomy app]
    MT["Migration toolkit<br/>dry run · copy · undo"] --> CP
    MT --> RD
    MD --> RD[Report data<br/>management]
    CP[(Channel plan)] --> TR[SharePoint<br/>Revamp Tracker]
    PM --> PBI[Power BI<br/>monitoring]
    RD --> PBI
    PM & RD --> AUTO[Power Automate<br/>approvals · alerts · SPI]
    AUTO --> M365[Outlook · Teams]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class MD,CP c0
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class PM,TR,MT c1
    classDef c2 fill:#FCE3DA,stroke:#E07A5F,stroke-width:1.5px,color:#6B2A17
    class TX c2
    classDef c3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class RD c3
    classDef c4 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class PBI c4
    classDef c5 fill:#FBE0EC,stroke:#C2477D,stroke-width:1.5px,color:#5E1638
    class AUTO c5
    classDef c6 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class M365 c6
```

## Skills shown

- **Data modelling** in Dataverse: master data as lookups, one shared task table, column security, choice design
- **Model-driven apps** extended with **single-page JavaScript web resources** on the Dataverse Web API
- **Row-level access** built from region → BU → department roles, applied as server-side OData filters
- **Power Automate**: event and schedule triggers, approvals, roll-up calculations, Teams and Outlook notifications
- **Safe bulk changes**: choose, review old and new values, save in parallel, undo the batch
- **Python on the Dataverse Web API**: scripts that create tables, load data after a dry run, count the result, and undo a whole move
- **Governance**: a configurable compliance rule engine with audit-based activity tracking

---

**Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221) · [More projects](https://github.com/nourhanshaaban233-hub)
