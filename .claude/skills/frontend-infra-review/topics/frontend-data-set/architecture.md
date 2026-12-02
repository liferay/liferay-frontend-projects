# FDS architecture

**Applies when the PR touches:** `frontend-data-set-web/.../FrontendDataSet.tsx`, `FDSRenderer` / `FDSRendererImpl`, `BaseFDSSerializer` / `SystemFDSSerializer` / `CustomFDSSerializer` / `FDSSerializer`, `frontend-data-set-taglib/**` (`BaseDisplayTag`, `HeadlessDisplayTag`, `ClassicDisplayTag`, the TLD, `FDSApplication`), `FDSDataProvider`, `FDSActionProvider`, `FDSKeywords`, `ComponentDescriptor` usage for data sets.

## Review checklist

- **Serializer parity.** A new `FDSSerializer` method or prop must:
  - be implemented in `SystemFDSSerializer` and `CustomFDSSerializer`, and in `BaseFDSSerializer` when shared;
  - be wired in `FDSRendererImpl`;
  - return `null` when not configured, so caller values still apply.

  `FDSSerializer`, `SystemFDSEntry` and the registries are public API in `frontend-data-set-api`. Prefer `default` methods over breaking signatures, and deprecate rather than remove (see the deprecated `serializeFilters(String, HttpServletRequest)`).
- **Prop precedence kept.** Caller props first, then non-null serializer values, then the props transformer in the browser. Check whether a change reorders these steps or makes a serializer value non-null where it used to be null. Either one changes behavior for every taglib user.
- **Classic display chosen on purpose.** A new `<frontend-data-set:classic-display>` needs a reason: the data has no REST endpoint, for example because it merges several sources. Otherwise ask for `headless-display`. Changes to `FDSApplication`, `FDSDataProvider` or `FDSActionProvider` must keep existing classic data sets working, including the Client Extensions admin page.
- **Local data mode.** Changes to data loading must keep working with `items` and `onItemsPropSearch`, and not only with `apiURL`.
- **Taglib API.** Taglib attributes are public: JSPs in portal and in customer modules set them. Adding an attribute is safe. Removing one, or changing its meaning, needs a deprecation.

## Pitfalls and side effects

- Serializer values override taglib attributes when they are non-null. A serializer default that is never null, for a prop the taglib also sets, changes behavior for every taglib user.
- `FrontendDataSet.tsx` is large and stateful. A small change to an effect or reducer can cause extra requests, lost selection or pagination resets in views the author did not test.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/architecture.md`. Grep it for the term you need; do not read it whole.
