# FDS filters, search, sorting and pagination

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** the management bar's filter, search, sort and pagination controls in `frontend-data-set-web`, the OData filter building, `FDSConnection` and the shared data set state, state kept in the URL, Java filter and sort definitions, the filter, sort, snapshot and user configuration objects of custom data sets, `@liferay/js-api/data-set` (connection types).

## How it works

### Filters

There are four filter types:

-   **selection** (pick values, optionally to exclude);
-   **date range** and **date-time range**;
-   **client extension**, written by a third party ([`client-extensions.md`](client-extensions.md)).

Filters can be grouped. They are defined:

-   in Java, as filter components registered under the data set name;
-   as filter objects in custom data sets;
-   or in JS.

Each active filter becomes an OData expression, and together they form the `filter` parameter of the REST call. **OData is the contract** between the data set and its endpoint.

### Search, sorting and pagination

-   **Search** sends a query to the endpoint. It can run as the user types, show suggestions, remember recent searches, or be hidden.
-   **Sorts** come from the definition. In imported copies they are detached copies ([`importing.md`](importing.md)).
-   **Pagination** offers a set of page sizes. Changing filters, search or sort goes back to the first page.

In local data mode, the caller handles search.

### Handing search or filters to another app

A page can host an app that controls the data set's search, its filters, or both. Examples are an advanced search fragment, or a filter panel outside the data set. The app connects through `FDSConnection`, exported by `frontend-data-set-web` and typed in `@liferay/js-api`.

-   **Ownership:** a connection claims ownership of **search** or of **filters**. Each data set has one owner per aspect, and other claims are refused.
-   **Filter owners** push OData expressions, plus an opaque configuration of their own. The data set keeps that configuration in the URL and hands it back, so the external app can restore its UI.
-   **The bridge** is a shared state atom per data set (`Liferay.State`). A props transformer can also give the data set a named atom that other components on the page share.

**Why:** pages built by end users need search and filter UIs placed apart from the list, without coupling them to the component's internals.

### State that outlives the component

-   **URL:** the current view, filters, search, sort and page can be kept in the URL, so links and the back button work. Whether the URL is updated by pushing history, by replacing it, or not at all is configurable.
-   **Snapshots** are saved and shareable configurations of a data set.
-   **User configuration** remembers each user's choices, such as columns and the view.

Snapshots and user configurations are stored as objects. URL state lives in bookmarks and shared links.

## Use cases and how-tos

-   **An external search or filter UI:** connect through `FDSConnection` instead of reaching into the component or its state.
-   **Data set inside a modal or a flow where history must not change:** turn off URL state, or use replace mode.

## Pitfalls and side effects

-   **Stored state is outside the code.** URLs, snapshots and user configurations hold the shape of filters and settings. Changing that shape breaks what users already saved.
-   **Effects multiply requests.** The reactions to filter, search and sort changes can send duplicate requests or skip the page reset.

## Review tips

-   **Filtering:** check every filter type, grouped filters, the OData produced, filters restored from the URL, and filtering owned by an external app.
-   **Search:** check typed and as-you-type search, suggestions, hidden search, search owned by an external app, and local mode.
-   **Pagination and sorting:** check page sizes, totals, the reset on changes, and sorts in imported copies.
-   **Stored state.** A change to its shape needs compatibility with existing data, or an upgrade.
-   **`FDSConnection` is public.** It is typed by `@liferay/js-api`. Changing ownership rules, statuses or the configuration round trip needs a versioned change there.
-   **Network.** Ask for a look at the requests sent when filter, search or sort reactions change.

> **⚠️ REVIEW-FLAG [gap]:** Not described yet: snapshots and their sharing (`DataSetSnapshotSharingEntryInterpreter.java`), the user configuration lifecycle, and the full `FDSConnection` handshake and statuses (`connection.ts` in `@liferay/js-api/data-set`).
