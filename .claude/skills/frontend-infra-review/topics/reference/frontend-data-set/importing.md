# Importing a system data set

Reference for `importing.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

## What the reviewer needs to know

The Data Set Manager can import a `SystemFDSEntry` data set to make an editable copy:

1. The import creates (or updates) an `L_DATA_SET` entry whose external reference code is the system data set name.
2. It copies the entry's settings, including the `propsTransformer` string.
3. It adds related entries for the creation menu, filters, item actions, sorts and table/list/cards sections.

From then on, `FDSRendererImpl` resolves the name to `CustomFDSSerializer`, because custom is tried before system ([`architecture.md`](architecture.md)), so the copy is what renders.

What can change in the copy is governed by `FDSEntryItemImportPolicy` (`DETACHED`, `GROUP_PROXY`, `ITEM_PROXY`), which the system components declare per group:

| Policy | Import writes | At render time (`CustomFDSSerializer`) |
| --- | --- | --- |
| `DETACHED` | a full copy of each item | The copy is used as is. It is fully editable and no longer follows code changes. |
| `ITEM_PROXY` | one placeholder per item, keyed by the item's data `id` | The system item with the same id is used live from code (`hasSameDataId`). Admins can reorder or remove it, but not edit it. |
| `GROUP_PROXY` | a single placeholder for the whole group | The whole system group is inserted live at that position. |

**Defaults:**

- `FDSCreationMenu`, `FDSItemsActions`, `FDSBulkActions` and `GroupedFDSFilters` default to `ITEM_PROXY`; `FDSSorts` defaults to `DETACHED`.
- Selection filters are imported with `sourceType = ITEM_PROXY`. Date and client extension filters are copied.
- For actions and the creation menu, the policy is stored in the action entry's `target` field. `ActionList.tsx` shows proxy items as not editable.
- Views and sections are copied.
