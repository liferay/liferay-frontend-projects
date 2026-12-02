# FDS filters, search, sorting and pagination

**Applies when the PR touches:** `frontend-data-set-web/.../management_bar/controls/filters/**`, `utils/filters/**` (`getOdataFiltersStrings`), the search, sort and pagination controls, `js/api/FDSConnection.ts`, `getFDSAtom` / `getOrCreateFDSAtom`, `utils/useConfigInURL.ts`, `readConfigFromURL` / `serializeFDSConfig`, Java `FDSFilter` / `GroupedFDSFilters` / `FDSSorts` / filter context contributors, `L_DATA_SET_*_FILTER`, `L_DATA_SET_SORT`, `L_DATA_SET_SNAPSHOT`, `L_DATA_SET_USER_CONFIGURATION`, `@liferay/js-api/data-set/connection`.

## Review checklist

- **Filtering:**
  - every filter type: selection, date range, date-time range, client extension;
  - grouped filters, and the OData string the filters produce;
  - filters preloaded from the URL;
  - delegated filtering through `FDSConnection`: only the owner may filter, and other connections are `refused`.

  Changing the filter shape breaks saved snapshots, user configurations and URLs.
- **Search:** plain, `searchAsYouType`, suggestions, recent searches, `showSearch=false`, delegated search (`search` ownership, the atom's `search.query`), and local mode.
- **Pagination and sorting:** deltas, initial delta and page, totals, the page reset on filter/search/sort changes, and sorts in imported copies.
- **Stored state needs a migration story.** Config in the URL, snapshots and user configurations are stored outside the code: in bookmarks, in shared links and in object entries. A change to their shape needs compatibility with what is already stored, or an upgrade process.
- **`FDSConnection` is a public API.** It is typed by `@liferay/js-api`, which client extensions consume ([`client-extensions.md`](client-extensions.md)). Do not change ownership semantics, status values or the `customConfig` round trip without a versioned change there.

## Pitfalls and side effects

- Effects that react to filters, search or sort can trigger duplicate requests or skip the page reset. Ask for a check of the network panel when these effects change.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/filters-search-sorting.md`. Grep it for the term you need; do not read it whole.
