# FDS data set kinds

**Applies when the PR touches:** `SystemFDSEntry` implementations or `SystemFDSEntryRegistry`, Java components keyed by a data set name (`FDSView`, `FDSFilter`, `GroupedFDSFilters`, `FDSItemsActions`, `FDSBulkActions`, `FDSCreationMenu`, `FDSSorts`), `SystemFDSSerializer` / `CustomFDSSerializer` `isAvailable()`, the `L_DATA_SET*` object definitions, taglib attributes on existing `<frontend-data-set:*>` usages, and direct renders of `<FrontendDataSet>` outside `frontend-data-set`.

## Review checklist

- **Old-way data sets keep their taglib attributes.** For Java-based data sets without a `SystemFDSEntry`, the taglib attributes are the configuration. A change that makes serializer values win over attributes, or that drops an attribute, breaks them silently.
- **Migrations to `SystemFDSEntry` keep behavior.** When an old-way data set gets its `SystemFDSEntry`, check that every taglib attribute it used is now declared by the entry or kept on the tag. Remember the entry's non-null values win.
- **New system data sets are complete.** Every component must use the same name as the entry, and the entry's REST endpoint and schema must exist. Also check whether the data set is meant to be importable ([`importing.md`](importing.md)).
- **Renaming a data set is a breaking change.** The name is the key for the Java components, for imported copies (external reference code), for snapshots and user configurations, and for any custom data set that overrides it.
- **Direct `<FrontendDataSet>` renders.** A component change that relies on serializer-provided defaults (for example `id`, `currentURL` or `userConfiguration`) must still work for manual renders, which get none of them.

## Pitfalls and side effects

- A custom data set whose external reference code equals a system data set name replaces the system one everywhere that name is rendered, including admin screens that use the taglib.
- **Known discrepancy between intent and code.** The system serializer is meant to serialize only data sets that implement `SystemFDSEntry`. In practice it answers for **any** name that has no custom data set: old-way data sets, manual names and unknown ones (`SystemFDSSerializer.java:73-83`).
  - **Why:** `SystemFDSSerializer.isAvailable()` checks `fdsViewRegistry.getFDSViews(fdsName) != null`, but `FDSViewRegistryImpl.getFDSViews()` returns an empty list, never `null`.
  - **Consequence:** the serializer's non-null values win, so the values it always sets (`hideManagementBarInEmptyState`, `userConfiguration`, `snapshotsEnabled`) replace taglib attributes for old-way data sets too.
  - **A PR that "fixes" `isAvailable()`** to check only `SystemFDSEntryRegistry` changes rendering for every old-way and classic data set. Those would then get only caller props, and the taglib already serializes their views and filters itself. Ask for a check of old-way screens and classic display before and after.
  - **A PR that relies on the current behavior,** such as a new serializer prop for old-way data sets, builds on something that is not intended. Ask the author to use taglib attributes instead.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/data-set-kinds.md`. Grep it for the term you need; do not read it whole.
