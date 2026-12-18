# FDS data set kinds

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** Java data set definitions (`SystemFDSEntry` and the view, filter, action, sort and creation menu components keyed by a data set name), the system and custom serializers, the `L_DATA_SET*` object definitions, taglib attributes on existing data sets, and direct renders of the `FrontendDataSet` component.

## How it works

A **data set** is a named configuration that feeds the React component. It can be defined in four ways. The way it is defined decides who can change it, what can extend it, and whether the Data Set Manager can import it.

| Kind              | Defined by                                              | Turned into props by                                       | Importable                 |
| ----------------- | ------------------------------------------------------- | ---------------------------------------------------------- | -------------------------- |
| Hand-written (JS) | Props built in JS                                       | nobody: the caller passes them                             | no                         |
| System            | A `SystemFDSEntry` plus Java components                 | the system serializer                                      | yes                        |
| Old way           | Java views, filters and actions, plus taglib attributes | the taglib, for views and filters; attributes for the rest | no                         |
| Custom            | `L_DATA_SET*` object entries                            | the custom serializer                                      | they are the import target |

-   **Hand-written (JS).** The caller builds the props and renders the component directly. The modern item selector (`ItemSelectorModal.tsx`) is the reference. Dozens of components outside the FDS modules work this way. They get none of the server-side defaults.
-   **System.** A `SystemFDSEntry` declares the data set as a whole:

    -   its REST endpoint and schema;
    -   title, description, page size, search options and snapshots;
    -   optionally, a props transformer.

    Views, filters, actions, sorts and the creation menu are separate OSGi components registered under the same name. The system data set is the modern Java way, and **the only kind the Data Set Manager can import** ([`importing.md`](importing.md)).

-   **Old way.** Java views, filters and actions are registered by name, but there is no `SystemFDSEntry`. Everything an entry would declare (API URL, props transformer, pagination, search options, …) comes from **taglib attributes** instead. These data sets are not meant to go through the system serializer. Migrating one means writing its `SystemFDSEntry`.
-   **Custom.** Object entries of `L_DATA_SET` and its related definitions: sections per view type, filters per type, actions, sorts, snapshots and user configurations. The definitions ship as batch data in `frontend-data-set-impl`. Admins manage these data sets in the Data Set Manager ([`data-set-manager.md`](data-set-manager.md)), and the custom serializer serves the active ones.

**Name as identity.** The data set name ties the pieces together:

-   the Java components;
-   an imported copy (through its external reference code);
-   snapshots and user configurations.

A custom data set that uses a system data set's name takes its place wherever that name is rendered.

## Use cases and how-tos

-   **Migrating an old-way data set to a system one:** write its `SystemFDSEntry`, move what the taglib attributes set into the entry, and remove those attributes. The serializer's values win, so a value left in both places is decided by the entry.
-   **Choosing a kind for new work:** a system data set for admin screens (importable, configurable, consistent), hand-written JS for highly custom or client-only UI, and custom data sets for anything admins or end users build without code.

## Pitfalls and side effects

-   **Renaming a data set is a breaking change.** Its Java components, imported copies, snapshots and user configurations are all keyed by the name.
-   **Hand-written renders get no server defaults** (id, current URL, user configuration). Component changes that assume them break these screens.
-   **Known discrepancy between intent and code.** By design, the system serializer serves only `SystemFDSEntry` data sets. In practice its availability check accepts **any** name that has no custom data set (`SystemFDSSerializer.java`), because the view registry returns an empty list rather than nothing.
    -   **Effect:** old-way data sets and unknown names also go through it, and the values it always sets replace the corresponding taglib attributes.
    -   **Fixing the check** changes rendering for every old-way and classic data set.
    -   **Building on the current behavior** (for example, adding serializer props meant for old-way data sets) builds on something unintended.

## Review tips

-   **Old-way data sets keep their attributes.** For these, taglib attributes are the configuration. A change that lets serializer values win over attributes, or that drops an attribute, breaks them silently.
-   **Migrations keep behavior.** Check that every attribute an old-way data set used is now declared by its entry or kept on the tag.
-   **New system data sets are complete.** All components must use the entry's name, and the declared endpoint must exist. Ask whether the data set is meant to be importable.
-   **The discrepancy above.** A PR that changes the system serializer's availability check needs before/after checks of old-way and classic screens. A PR that relies on the current behavior should use taglib attributes instead.

> **⚠️ REVIEW-FLAG [gap]:** The discrepancy above is confirmed by the team, but there is no ticket or decision yet on whether to fix the system serializer's availability check or to document the current behavior. Link the ticket here once it exists. Evidence: `SystemFDSSerializer.java` (`isAvailable`) and `FDSViewRegistryImpl.java` (`getFDSViews`) in `frontend-data-set-impl`.
