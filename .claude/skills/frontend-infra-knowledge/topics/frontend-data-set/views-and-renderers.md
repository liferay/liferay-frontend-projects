# FDS views and renderers

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** the `views` and `renderers` folders of `frontend-data-set-web`, view schemas, Java view definitions (`FDSView` and the schema builders), view sections of custom data sets, empty states.

## How it works

### Views

A **view** (or visualization mode) decides how items are drawn. Built-in views:

-   table and selectable table;
-   list and cards;
-   timeline;
-   email list.

A data set can offer several views, and users switch between them in the management bar.

A view can come from:

-   a Java view definition registered under the data set's name;
-   the view sections of a custom data set;
-   JS: a props transformer or a hand-written render.

Each view has a **schema** that maps item fields to what the view shows: table columns, or a card's title, description and image.

All views share the same surroundings: items, item actions, selection and the data set context. That sharing is why a change to any of these must work in every view.

**Two ways to add a view without writing a built-in one:**

-   **Internal custom view.** A props transformer adds a view that carries its own React component. The component receives the same props as a built-in view. This is portal-internal ([`props-transformers.md`](props-transformers.md)). Example: `CarouselView` in the FDS samples.
-   **Client extension visualization mode.** A third party ships the view as a client extension ([`client-extensions.md`](client-extensions.md)).

**Per-item adjustments:** a view can be given a function that adjusts the props of each row, list item or card before it is drawn: an extra class, a different image, a changed title. This lets a screen change how individual items look without its own view.

### Renderers

A **renderer** draws one table cell or one list section, for example a date, a status label, an image or a link. Schemas refer to renderers **by name**.

There are three sources:

-   **Built-in renderers**, shipped with the component.
-   **Internal custom renderers**, supplied by a props transformer. Portal-internal.
-   **Client extension cell renderers.** Third party.

When a field names a renderer, custom ones registered by the transformer are tried first, then legacy custom renderers, then built-in ones. A client extension renderer that fails to load leaves the cell drawn without it.

### Empty and loading states

The component has its own empty, loading and error states. A data set can override the empty view or hide the management bar while empty.

## Pitfalls and side effects

-   **Renderer names are stored.** Java views, custom data set sections and imported copies refer to renderers by name. Renaming or removing a built-in renderer breaks stored configurations.
-   **One look, three sources.** How a field looks can come from Java, from an object entry or from a props transformer. A fix in one source may not reach the others.

## Review tips

-   **Every view still works.** Ask which views were checked. A change tested only in the table is incomplete, because all views share selection, actions and renderers.
-   **Renderer resolution order kept.** The order is custom, then legacy, then built-in, all matched by name. Changing it changes how existing columns render.
-   **View props kept.** Custom views and client extension modes rely on the props a view receives and on per-item adjustments. Changing them is a contract change ([`props-transformers.md`](props-transformers.md)).
-   **States.** Check empty, loading and error states, for API data and for local items.
-   **Accessibility** of new controls.

> **⚠️ REVIEW-FLAG [gap]:** Not described yet: the schema builders (`FDSTableSchemaBuilder.java`, `FDSCardSchemaBuilder.java`), the per-view context contributors in `frontend-data-set-impl`, and what each built-in view supports (inline editing, nested items, quick actions, and the specifics of the timeline and email list views).
