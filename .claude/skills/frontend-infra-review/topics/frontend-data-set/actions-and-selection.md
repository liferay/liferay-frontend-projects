# FDS actions and selection

**Applies when the PR touches:** `frontend-data-set-web/.../actions/**` (`ActionsDropdown.tsx`), `utils/actionItems/**` (`filterItemActions`, `filterBulkActions`, `handleActionClick`), `management_bar/controls/BulkActions.tsx`, `management_bar/controls/CreationMenu.tsx`, selection state (`selectedItemsKey`, `selectedItems`, `showSelectAll`), Java `FDSItemsActions` / `FDSBulkActions` / `FDSCreationMenu`, `FDSActionProvider`, `L_DATA_SET_ACTION`.

## Review checklist

- **Selection** in every mode above, and in every view that supports it ([`views-and-renderers.md`](views-and-renderers.md)).
- **Bulk action payloads.** `selectedData` (`{apiURL, items, keyValues, selectAll}`, plus `filters` and `searchQuery` under select all) is a contract. Backends that run bulk operations rely on it.
- **Action `target` handling.** A new target, or a change to an existing one, must keep the order: built-in handling, then the JS callbacks, then link navigation. It must also keep working for imported copies, where proxy actions come live from code ([`importing.md`](importing.md)).
- **Data ids of actions.** Item actions and creation menu items are imported as `ITEM_PROXY` by default. Their data `id` must stay stable.
- **Classic display.** Actions there come from `FDSActionProvider`. Check those screens too, including the Client Extensions admin page.

## Pitfalls and side effects

- A selection bug often shows up only after paging, filtering or switching views. Ask for these steps in the test plan.
- Select all combined with delegated filtering (`FDSConnection`): check which filters reach `selectedData.filters`, since the bulk operation runs on them and not on the visible items.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/actions-and-selection.md`. Grep it for the term you need; do not read it whole.
