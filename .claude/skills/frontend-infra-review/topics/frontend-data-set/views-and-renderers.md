# FDS views and renderers

**Applies when the PR touches:** `frontend-data-set-web/.../views/**`, `.../renderers/**`, `getViewComponent`, `INTERNAL_RENDERERS` / `getInternalRenderer`, view schemas (`ICardSchema`, `IListSchema`, table `fields`), `FDSView` implementations, `FDSTableSchemaBuilder` / `FDSCardSchemaBuilder`, view context contributors, empty state components, `hideManagementBarInEmptyState`, `overrideEmptyResultView`.

## Review checklist

- **Every view still works.** `table`, `selectableTable`, `list`, `cards`, `timeline`, `emailsList` and client extension visualization modes share selection, actions and renderers. A change tested only in the table view is incomplete. Ask which views were checked.
- **Renderer resolution order kept.** The order is custom (`customRenderers`), then `customDataRenderers`, then built-in, all matched by name. Changing the order, or the name matching, changes how existing columns render ([`props-transformers.md`](props-transformers.md), #5).
- **Built-in renderer names are a contract.** Java `FDSView` schemas, `L_DATA_SET_*_SECTION` entries and imported copies refer to renderers by name. Renaming or removing one breaks stored configurations.
- **View props kept.** Custom view components and client extension visualization modes depend on the props a view receives and on `setItemComponentProps`. Do not drop or rename them without a stated breaking change.
- **Empty, loading and error states:** `hideManagementBarInEmptyState` and `overrideEmptyResultView`, for API data and for local `items`.
- **Accessibility** of new controls. The advanced Playwright suite has an accessibility spec.

## Pitfalls and side effects

- A field's renderer name can come from Java, from an object entry or from a props transformer. A fix in one place may not cover the others.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/views-and-renderers.md`. Grep it for the term you need; do not read it whole.
