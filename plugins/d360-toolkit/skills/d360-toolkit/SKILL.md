---
name: d360-toolkit
description: Query Salesforce Data 360 Data Spaces, DMOs, DLOs, Calculated Insights, and Real-Time Data Graphs from a Zana project using the D360 Toolkit read-only agent tools.
---

# D360 Toolkit Agent Guide

Use the D360 Toolkit read-only tools when inspecting Salesforce Data 360 objects, running Data 360 SQL queries, or debugging Real-Time and Standard Data Graphs for the active project:

1. **Establish Data Space context first**: Call `d360_list_dataspaces` before listing objects, running SQL, or querying Data Graphs. Check the returned `activeDataspace` and available Data Spaces (`name`, `label`, `prefix`). In non-default Data Spaces, standard DMOs and Data Graphs carry the Data Space prefix (e.g., `<prefix>_Individual__dlm`).
2. **Discover objects & graphs in that Data Space**: Call `d360_list_objects` (`dataspace`, `kind`: `all`, `dmo`, `dlo`, `ci`, `graphs`) to get exact API names (`__dlm`, `__dll`, `__cio`, Data Graph entity names) scoped strictly to the target Data Space.
3. **Inspect fields & lookup keys**: Call `d360_describe_object` (`dataspace`, `objectName`, set `isDataGraph: true` for Data Graphs) to verify exact column names, primary keys, and nested Data Graph lookup key paths (`DMO__dlm.field__c`).
4. **Run read-only SQL**: Call `d360_query_sql` with `dataspace`, `SELECT` / `WITH` / `EXPLAIN`, and explicit `LIMIT` clauses (results are capped at 50 default / 200 max rows).
5. **Query Real-Time & Standard Data Graphs**: Call `d360_query_data_graph` with `dataspace` and either `recordId` or `lookupKeys` (e.g., `["UnifiedLinkssotIndividualIr1__dlm.SourceRecordId__c=10001"]`). Remember that `live=true` does not apply to Real-Time Data Graphs and contact lookups allow only one email or phone key per call.
6. **Multi-space guardrail**: You may omit `org` to use the active project's bound org (or `.sf/config.json` `target-org`), and omit `dataspace` only when the project already has an explicitly selected Data Space or the org has a single Data Space. On unbound multi-space orgs, pass `dataspace` explicitly.
