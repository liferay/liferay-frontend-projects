# FDS client extensions

**Applies when the PR touches:** `frontend-data-set-web/.../views/client_extension/**` (`ClientExtensionView.tsx`, `getClientExtensionViewComponent`), `management_bar/controls/filters/implementation/ClientExtensionFilter.tsx`, client extension loading in `FrontendDataSet.tsx` (`loadClientExtensions`, `clientExtensionResolutionError`), `FDSCellRendererCET`, `FDSFilterCET`, `FDSVisualizationModeCET`, `L_DATA_SET_CLIENT_EXTENSION_FILTER`, the `@liferay/js-api` version in `frontend-data-set-web/package.json`, and imports from `@liferay/js-api/data-set`.

## Review checklist

- **The `@liferay/js-api` contract is not broken.** A change to how FDS calls an extension, what it passes, or what it expects back must match the types in `@liferay/js-api/data-set`. A change to those types needs:
  - a release of `@liferay/js-api`, with a changelog entry and a semver-appropriate version;
  - a bump of the dependency in portal.

  Deployed customer extensions built against older versions must keep working, or the break must be stated and documented.
- **Error paths kept.** A missing or broken extension must not break the data set. Filters stay hidden, cells fall back, and visualization modes show their alert.
- **CET type properties are a contract.** Renaming or removing a property of `FDSCellRendererCET`, `FDSFilterCET` or `FDSVisualizationModeCET` breaks deployed `client-extension.yaml` files.
- **Internal vs third party.** A PR that adds a capability for portal code should use a props transformer. One that adds an extension point for customers belongs here, with `js-api` types. Ask which one the author means when it is unclear.
- **Tests:** `advanced/clientExtensions.spec.ts` and `fds_visualization_mode_cet/` under the FDS Playwright suites.

## Pitfalls and side effects

- `customRenderers` with `type: 'internal'` and client extension renderers both feed table cells. A change to renderer resolution affects both.
- The `@liferay/js-api` version used by portal and the version a customer built against can differ. Type-only changes still matter, because customers compile against them.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/client-extensions.md`. Grep it for the term you need; do not read it whole.
