---
name: d360-toolkit
description: Query Salesforce Data 360 DMOs, DLOs, Calculated Insights, and Real-Time Data Graphs from a Zana project using the D360 Toolkit read-only agent tools.
---

# D360 Toolkit Agent Guide

Use the D360 Toolkit read-only tools when inspecting Salesforce Data 360 objects, running Data 360 SQL queries, or debugging Real-Time and Standard Data Graphs for the active project:

1. **Discover objects & graphs first**: Call `d360_list_objects` (`kind`: `all`, `dmo`, `dlo`, `ci`, `graphs`, or `dataspaces`) to find exact API names (`__dlm`, `__dll`, `__cio`, Data Graph entity names) before writing SQL.
2. **Inspect fields & lookup keys**: Call `d360_describe_object` (set `isDataGraph: true` for Data Graphs) to verify exact column names, primary keys, and nested Data Graph lookup key paths (`DMO__dlm.field__c`).
3. **Run read-only SQL**: Call `d360_query_sql` with `SELECT` / `WITH` / `EXPLAIN` queries and explicit `LIMIT` clauses (results are capped at 50 default / 200 max rows).
4. **Query Real-Time & Standard Data Graphs**: Call `d360_query_data_graph` with either `recordId` or `lookupKeys` (e.g., `["UnifiedLinkssotIndividualIr1__dlm.SourceRecordId__c=10001"]`). Remember that `live=true` does not apply to Real-Time Data Graphs and contact lookups allow only one email or phone key per call.
5. **Project org defaults**: You may omit `org` and `dataspace` to automatically use the active project's bound org (or `.sf/config.json` `target-org`).
