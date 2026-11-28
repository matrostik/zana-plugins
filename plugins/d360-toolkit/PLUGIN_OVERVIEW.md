# D360 Toolkit

Project-level **Salesforce Data 360 & Personalization Toolkit** for Zana Command Center.

## Highlights

- **Project-Level Workbench**: Lives inside every Zana project as a detachable **D360 Toolkit** tab (`global: false`), auto-detecting local `.sf/config.json` `target-org` bindings while persisting tabs, saved queries, query history, and Data Graph presets per project in SQLite.
- **Zero-OAuth-App Authentication**: Uses your existing Salesforce CLI (`sf`) sessions (`sf org list`, `sf org login web`, `sf org auth show-access-token`) with **no Connected App or External Client App** required. Access tokens remain strictly in server memory (never written to disk/SQLite) and execute Data 360 Connect REST APIs (`/services/data/v65.0/ssot/...`) directly over native Node `fetch`, with automatic fallback to `sf api request rest`.
- **Data 360 SQL Workbench**:
  - Data Space switcher + fast-loading Schema Explorer for active **DMOs**, **DLOs**, **Calculated Insights**, and Unified objects (SQLite-cached per `(org, dataspace)`, with an optional **Show unmapped DMOs** lazy-pagination toggle).
  - Bundled **CodeMirror 6** SQL editor with Data 360 SQL syntax highlighting, schema-aware autocomplete, and `Ctrl/Cmd+Enter` execution.
  - Async `ssot/query-sql` execution, cancellation, 200-row pagination, CSV/JSON export (up to 10,000 rows), multi-tab persistence, saved queries, and history.
- **Real-Time Data Graph Explorer**:
  - Catalog showing **Real-Time** vs. **Standard** Data Graphs, nested DMO schema trees, and guided lookup candidates.
  - Query by **Primary Key ID** or **Lookup Keys** (`lookupKeys=[DMO__dlm.field__c=value]`) with `fields`/`filters` projections, `noCache`, and `live=true` (automatically disabled/guarded on Real-Time graphs).
  - **Live Watch & Diff Mode**: configurable auto-polling (`2s`/`5s`/`10s`/`30s`, auto-pausing after 5 minutes) with structural JSON snapshot diff highlighting, latency telemetry, and **200 KB** Real-Time payload size meter.
- **Read-Only Agent Tools & CLI**: Exposes `d360_list_objects`, `d360_describe_object`, `d360_query_sql` (capped at 50 default / 200 max rows), and `d360_query_data_graph` to Zana AI agents, plus `zcc d360 <orgs|query|graph>`.

## Prerequisites

- **Salesforce CLI (`sf`)** installed and authenticated to at least one Data 360-enabled org (`sf org login web`, or click **Connect Org** inside the **Project Org & Tools** tab).
- Authenticated user must hold the Data 360 / Data Cloud permission sets required to query `/services/data/v65.0/ssot/...`.

## Changelog

### v0.1.0
- Initial project-level release: Zero-OAuth-App `sf` CLI + native `fetch` transport (with `sf api request rest` fallback), Data 360 SQL Workbench (CodeMirror 6, Schema Explorer, async execution/pagination/export, SQLite tabs/saved/history), Real-Time Data Graph Explorer (guided lookup, projections, 200 KB telemetry, Live Watch & Diff), read-only MCP agent tools, and `zcc d360` CLI.
