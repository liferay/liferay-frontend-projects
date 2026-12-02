# Importing a system data set

**Applies when the PR touches:** `FDSEntryItemImportPolicy`, `ImportSystemDataSetMVCResourceCommand`, the proxy resolution in `CustomFDSSerializer` (`hasSameDataId`), the data `id` of items returned by `FDSCreationMenu`, `FDSItemsActions`, `FDSBulkActions`, `GroupedFDSFilters` or `FDSSorts`, the `target` field of `L_DATA_SET_ACTION` entries, `ActionList.tsx` in the Data Set Manager, and any change to a `SystemFDSEntry` that has imported copies.

## Review checklist

- **Import policies respected.** New groups or items that can be imported must:
  - declare an `FDSEntryItemImportPolicy`;
  - be handled in `ImportSystemDataSetMVCResourceCommand`;
  - be resolved in `CustomFDSSerializer` under all three policies.
- **Stable data ids.** Proxy items need a stable data `id`. Changing a system item's `id` orphans the `ITEM_PROXY` placeholders in imported copies: the item silently disappears from them.
- **Changes to a system data set reach copies unevenly.** For a change to an importable `SystemFDSEntry` or its components, ask what imported copies will show:
  - `ITEM_PROXY` and `GROUP_PROXY` items follow code;
  - `DETACHED` items, views, sections and copied settings do not.
- **Renames.** Renaming the system data set or its props transformer module breaks the copies that stored the old value. Ask for an upgrade process or a stated breaking change.

## Pitfalls and side effects

- Imported copies freeze `DETACHED` items, views, sections and the props transformer **name** at import time. Later code changes to those items do not reach the copy. Changes to `ITEM_PROXY`/`GROUP_PROXY` items, and to the transformer's **code**, do.
- An imported copy overrides the system data set everywhere its name is rendered, including the admin JSP the system data set was written for.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/importing.md`. Grep it for the term you need; do not read it whole.
