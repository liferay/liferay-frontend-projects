# FDS actions and selection

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** item actions, bulk actions and the creation menu in `frontend-data-set-web`, selection state, the Java action and creation menu components, action providers for classic display, the action objects of custom data sets.

## How it works

### Item actions

Each item can have a dropdown of actions. They come from:

-   Java action components;
-   an action provider (classic display);
-   the action objects of custom data sets;
-   or a props transformer.

An action's **target** says what a click does: open a link, call an endpoint (headless or async), start inline editing, open a modal or side panel, and so on.

**Clicks go through a built-in handler**, in this order:

1. it handles the target;
2. it calls the custom click handlers a props transformer supplied (one for all actions, or one per action);
3. it follows the link, if any.

**Why:** most actions need no JS at all, and screens that do need logic can add it without replacing the built-in behavior.

A props transformer can also decide per item whether an action is visible or disabled, and can style actions (for example, a danger color for delete).

### Bulk actions

Bulk actions act on the selected items. Their visibility can depend on the selection, the active filters and the search.

On click, the handler receives a description of the selection:

-   the selected items and their keys;
-   or, when **select all** is active, no item list but the active filters and the search query instead. The endpoint must apply them to the whole result set.

### Creation menu

The creation menu is the "add" button of the management bar. Its items are links, or JS handlers supplied by a props transformer, which can reload the data afterwards.

### Selection

Selection can be single or multiple. Items are identified by a configurable key, which is not always `id`. Selection can be preset, controlled from outside, and kept across pages and filters. Select all means "every item that matches", not "every item on this page". Nested items take part in selection too.

## Pitfalls and side effects

-   **Select all carries a query.** Under select all, the bulk payload describes a query, not a list. Backends and handlers must treat it that way, including filters owned by an external app.
-   **Bugs hide behind navigation.** Selection bugs often show up only after paging, filtering or switching views.
-   **Action ids.** Actions and creation menu items are proxied in imported copies, so their ids must stay stable ([`importing.md`](importing.md)).

## Review tips

-   **Selection** in every mode, and in every view that supports it.
-   **Bulk payloads** are a contract ([`props-transformers.md`](props-transformers.md)), and backends depend on their select-all form.
-   **Click order kept.** Built-in target handling, then custom handlers, then navigation. Check that it also holds for imported copies.
-   **Classic display.** Actions there come from action providers; check those screens too.
-   **Test plan.** Ask for paging, filtering and view switches with items selected.
