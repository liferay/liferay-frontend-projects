# FDS props transformers: the internal contract

**Applies when the PR touches:** anything a props transformer reads or produces: `IFrontendDataSetProps` and the other types exported from `@liferay/frontend-data-set-web`; `customRenderers`, `setItemComponentProps`, `infoPanelComponent`, `fileDropSettings`, `atom`, `configInURLBehavior`, `onActionDropdownItemClick`, `onBulkActionItemClick`, action `isVisible`/`isDisabled`/`className`/`onClick`, creation menu `onClick`, selection filter `preloadedData`/`showExcludeToggle`, `additionalProps`; `getPropsTransformer()` in a `SystemFDSEntry`; the `propsTransformer` taglib attribute; the props-transformer handling in `FDSRendererImpl`; `frontend-data-set-sample-web/**/js/*PropsTransformer.ts`; any `*PropsTransformer.{js,ts}` passed to a data set.

## Review checklist

- **Props-transformer contracts are not broken.** Treat every use case in the table above as an API that **must not break unless the PR explicitly says so**. That means a stated breaking change, with:
  - the reason;
  - the affected consumers found in portal (`git grep` for the prop or callback name and for `propsTransformer`);
  - a migration note.

  Without that statement, block the PR if it changes any of these:
  - the name or arguments of `onActionDropdownItemClick`, a per-action `onClick`, `onBulkActionItemClick` (including the `selectedData` shape and its select-all variant) or the creation menu `onClick`;
  - `isVisible` or `isDisabled` on item or bulk actions, or their arguments;
  - the `className` support on actions;
  - `setItemComponentProps` on table, list or cards: its signature, or where its result is spread;
  - `customRenderers.tableCell` and `customRenderers.listSection`, their matching by `name`, and the resolution order (custom, then `customDataRenderers`, then built-in);
  - custom view `component` support, and the props a view component receives;
  - `infoPanelComponent` and its `{items}` props;
  - `fileDropSettings`, the `atom` prop and `IFDSState`, or the `configInURLBehavior` values;
  - selection filter `preloadedData` and `showExcludeToggle`;
  - `additionalProps` pass-through;
  - the types and enums listed above.
- **The transformer still runs last** and still receives all serialized props, for every entry point: taglib, fragment, system, old way, custom and imported.
- **Tests:** ask for the related Playwright specs to pass.
- **New use cases extend the samples.** A PR that adds a transformer capability should add it to `AdvancedPropsTransformer.ts` (or another sample) and to a Playwright spec, and add a row to the table above.
- **Renaming a transformer module** breaks imported copies that stored the old name ([`importing.md`](importing.md)).

## Pitfalls and side effects

- Transformers are untyped at the boundary: the module is loaded by name at runtime. TypeScript does not catch a renamed prop in a consumer module, so `git grep` across `modules/apps` is the real check.
- A change in the serializer that makes a prop non-null can override what a transformer expects to receive or set. Check the order: caller props, then serializer values, then the transformer.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/props-transformers.md`. Grep it for the term you need; do not read it whole.
