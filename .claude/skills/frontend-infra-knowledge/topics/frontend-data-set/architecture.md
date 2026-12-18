# FDS architecture

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** the `FrontendDataSet` React component, the FDS renderer (`FDSRenderer`) and serializers, the `frontend-data-set-taglib` module (headless and classic display tags, their JAX-RS application), FDS data providers and action providers.

## How it works

### The layers

FDS is built in layers. Each layer exists so that one kind of caller can reach the same React component.

1. **The React component** (`FrontendDataSet.tsx` in `frontend-data-set-web`) holds almost all runtime behavior:

    - data loading;
    - the management bar (search, filters, sorts, view switcher, creation menu, bulk actions);
    - selection and pagination;
    - snapshots, per-user configuration and state kept in the URL;
    - empty states, the info panel and side panels;
    - inline adding and editing, nested items, file drop.

    It is one large, stateful component on purpose: every screen gets the same behavior and fixes land once. The price is that small changes can have wide effects.

    It normally fetches items from a REST endpoint. It can also run on items handed to it directly (local data mode).

2. **The taglib** (`frontend-data-set-taglib`) is how admin JSPs place a data set. It used to render on its own. Today it only:

    - collects its attributes;
    - serializes the Java views and filters registered under its id;
    - hands everything to the renderer.

    A props transformer named without a module prefix is resolved against the npm package of the module that uses the tag.

3. **The fragment** (`frontend-data-set-fragment-web`) is how end users place a data set on a content page, where nobody can write a taglib. See [`fragment.md`](fragment.md).
4. **The renderer** (`FDSRenderer` in the API module, implemented in `frontend-data-set-impl`) is the orchestrator:
    1. it chooses a serializer for the data set;
    2. it builds the props;
    3. it renders the React component, attaching the props transformer so it runs in the browser before the first render.
5. **Serializers** turn a data set definition into props, one method per group of props: API URL, views, filters, actions, creation menu, sorts, pagination, search options, snapshots, user configuration and the props transformer. There is a **custom** serializer for object-based data sets and a **system** serializer for Java-defined ones.

### How props are built, and who wins

The order matters, because it decides what a definition can override:

1. **Caller props first:** taglib attributes, or the fragment's own props.
2. **Serializer values on top:** a value the serializer provides replaces the caller's value, and a missing (null) value leaves the caller's in place. The serializer always provides some props, such as the data set id, the current URL, and the snapshot and user configuration settings.
3. **The props transformer last,** in the browser. It sees everything above and returns the final props. When the definition declares its own transformer, that one replaces the transformer the caller passed.

**Serializer choice:** the renderer tries the custom serializer first, then the system one.

-   **Why:** a custom data set with the same name as a system one takes over. This is how an imported, editable copy replaces the code-defined original ([`importing.md`](importing.md)).
-   **Intent:** the system serializer serves only `SystemFDSEntry` data sets. The code is broader; see [`data-set-kinds.md`](data-set-kinds.md).

Snapshots are always off for signed-out users.

### Headless and classic display

The taglib comes in two variants.

-   **Headless display** (`<frontend-data-set:headless-display>`) is the normal one. The component talks to a REST (headless) endpoint and lets it do filtering (OData), search, sorting and pagination.
-   **Classic display** (`<frontend-data-set:classic-display>`) is for data that **no REST endpoint can serve**.

    -   **How it works:** the tag names a server-side data provider. The component fetches pages through a small JAX-RS application inside the taglib module, which calls that provider. Actions come from an action provider.
    -   **Typical case:** the Client Extensions admin page. Its list merges client extensions stored in the database with ones deployed as files (`CETFDSDataProvider.java`), and no single endpoint returns that union.
    -   **Why it is not encouraged:** it is more limited.

        -   Each provider must implement search, sorting and pagination itself.
        -   There is no REST API for other consumers.
        -   It cannot become a system data set or be imported into the Data Set Manager.
        -   It cannot be placed through the fragment.

        Many older JSPs still use it.

## Use cases and how-tos

-   **Admin screen backed by a REST endpoint:**

    1. Define a system data set: a `SystemFDSEntry` plus view, filter and action components registered under the same name.
    2. Place it with the headless display tag.
    3. Put function-valued behavior in a props transformer that the entry declares.

    The result is importable into the Data Set Manager.

-   **Admin screen with no REST source** (for example, data merged from several sources): write a data provider (plus an action provider if needed) and a view, and use the classic display tag. The Client Extensions admin page is the reference. Prefer adding an endpoint when that is feasible.
-   **Highly custom or client-only UI:** render the React component directly with props built in JS, as the modern item selector does (`ItemSelectorModal.tsx`). Nothing on the server side applies then: no serializer, no Data Set Manager, no import.

## Pitfalls and side effects

-   A serializer value that becomes non-null where it used to be null silently overrides what every taglib caller sets for that prop.
-   The component is large and stateful. A change to one effect or reducer can cause extra requests, lost selection or pagination resets, often in a view the author did not try.
-   Taglib attributes are public: JSPs in portal and in customer modules set them.

## Review tips

-   **Serializer parity.** A new group of props must be produced by both serializers (and by the shared base when it is common). It must be wired in the renderer, and it must stay null when not configured, so that caller values still apply. The serializer, `SystemFDSEntry` and the registries are public Java API: prefer default methods to breaking signatures, and deprecate instead of removing.
-   **Prop order kept.** Ask whether the change alters the order (caller, then serializer, then transformer) or turns a null serializer value into a non-null one.
-   **Classic display needs a reason.** New uses need data with no REST source; otherwise ask for headless display. Changes to the classic path must keep existing classic screens working, including the Client Extensions admin page.
-   **Local data mode.** Loading changes must also work when items are passed in directly.
-   **Taglib attributes.** Adding one is safe. Removing one, or changing what it means, needs a deprecation.

> **⚠️ REVIEW-FLAG [gap]:** Not described yet: context contributors (per view and per filter type), the API URL resolvers, side and info panels, inline editing and adding, nested items, and the FDS events (`FDS_EVENT`), which other modules listen to and which therefore form a public surface. Evidence: `FDSViewContextContributor.java`, `FDSFilterContextContributor.java`, `FDSAPIURLResolver.java` in `frontend-data-set-api`; `eventsDefinitions` in `frontend-data-set-web`.
