# D360 Toolkit

Project-level **Salesforce Data 360 & Personalization Toolkit** for Zana Command Center.

## Highlights

- **Project-Level, Data-Space-First Workbench**: Lives inside every Zana project as a detachable **D360 Toolkit** tab (`global: false`), auto-detecting local `.sf/config.json` `target-org` bindings while remembering your active Data Space per `(project, org)` and persisting space-scoped SQL tabs, saved queries, query history, and Data Graph presets in SQLite.
- **Discovery-First Data Space Context**: Discovers available Data Spaces (with API `name`, `label`, and object `prefix`) before loading schema catalogs or Data Graphs. Multi-space orgs without a saved/default space open a **Data Space Gate** picker; discovery failures surface visibly with **Retry** and an explicit unverified escape hatch rather than silently falling back to `default`.
- **Zero-OAuth-App Authentication**: Uses your existing Salesforce CLI (`sf`) sessions (`sf org list`, `sf org login web`, `sf org auth show-access-token`) with **no Connected App or External Client App** required. Access tokens remain strictly in server memory (never written to disk/SQLite) and execute Data 360 Connect REST APIs (`/services/data/{version}/ssot/...`) directly over native Node `fetch`, with automatic fallback to `sf api request rest`.
- **Auto-Latest API Version**: Discovers each org's supported API versions (`GET /services/data`) and uses the newest one by default. The **Project Org & Tools** API Version dropdown offers **Latest** plus the org's 5 most recent versions; picking a specific version pins it, and choosing **Latest** again unpins it. If discovery fails, the toolkit falls back to `v65.0`.
- **Data 360 Query Studio**:
  - **Org › Space** breadcrumb with prefix badges + strictly space-filtered Schema Explorer for active **DMOs**, **DLOs**, **Calculated Insights**, and Unified objects (SQLite-cached per `(org, dataspace)`, with an optional **Show unmapped DMOs** lazy-pagination toggle).
  - Bundled **CodeMirror 6** SQL editor with Data 360 SQL syntax highlighting, schema-aware autocomplete, prefix-aware starter queries, and `Ctrl/Cmd+Enter` execution.
  - Async `ssot/query-sql` execution, cancellation, 200-row pagination pinned to the result's Data Space, CSV/JSON export (up to 10,000 rows), space-scoped multi-tab persistence, and space-filtered saved queries & history with an **All spaces** toggle and cross-space auto-switching.
- **Real-Time Data Graph Explorer**:
  - Strictly space-filtered catalog showing **Real-Time** vs. **Standard** Data Graphs, nested DMO schema trees, and guided lookup candidates.
  - Query by **Primary Key ID** or **Lookup Keys** (`lookupKeys=[DMO__dlm.field__c=value]`) with `fields`/`filters` projections, `noCache`, and `live=true` (automatically disabled/guarded on Real-Time graphs), plus space-filtered presets with an **All spaces** toggle.
  - **Live Watch & Diff Mode**: configurable auto-polling (`2s`/`5s`/`10s`/`30s`, auto-pausing after 5 minutes and stopping cleanly on Data Space switch) with structural JSON snapshot diff highlighting, latency telemetry, and **200 KB** Real-Time payload size meter.
- **Read-Only Agent Tools & CLI**: Exposes `d360_list_dataspaces`, `d360_list_objects`, `d360_describe_object`, `d360_query_sql` (capped at 50 default / 200 max rows), and `d360_query_data_graph` to Zana AI agents — all validating Data Space context first and guarding unbound multi-space orgs — plus `zcc d360 <orgs|dataspaces|query|graph>`.

## Prerequisites

- **Salesforce CLI (`sf`)** installed and authenticated to at least one Data 360-enabled org (`sf org login web`, or click **Connect Org** inside the **Project Org & Tools** tab).
- Authenticated user must hold the Data 360 / Data Cloud permission sets required to query `/services/data/{version}/ssot/...`.

## Changelog

### v0.1.0
- Initial project-level release: Zero-OAuth-App `sf` CLI + native `fetch` transport (with `sf api request rest` fallback), Data-Space-first discovery & gating, Data 360 Query Studio (CodeMirror 6, space-scoped Schema Explorer, async execution/pagination/export, SQLite tabs/saved/history), Real-Time Data Graph Explorer (guided lookup, projections, 200 KB telemetry, Live Watch & Diff), read-only MCP agent tools (`d360_list_dataspaces`, `d360_list_objects`, `d360_describe_object`, `d360_query_sql`, `d360_query_data_graph`), and `zcc d360` CLI.
