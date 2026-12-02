# Drag and drop

**Applies when the PR touches:** imports of `react-dnd`, `react-dnd-html5-backend`, `react-dnd-test-backend`, `react-dnd-test-utils`; `DndProvider`, `useDrag`, `useDrop`, `useDragLayer`, `DragSource`/`DropTarget`/`DragLayer` (legacy decorators), `HTML5Backend`, `getEmptyImage`; `@clayui/core` `TreeView` with `dragAndDrop`/`onItemMove`; `@liferay/layout-js-components-web` `useDragAndDrop`/`DragAndDropContextProvider`/`DragPreview`; native `draggable=`, `dragstart`/`dragover`/`drop` listeners; AUI `dd-*` modules (`A.DD`, `A.Plugin.Drop`, `dd-plugin`); `frontend-js-web` `auto_fields` `sortable`; any `package.json` adding a DnD library (`@dnd-kit/*`, `sortablejs`, `react-beautiful-dnd`, `@hello-pangea/dnd`, `dragula`, etc.).

## Review checklist

- **No new DnD library** — a PR that adds `@dnd-kit/*`, `sortablejs` or similar to a `package.json` introduces a second, unshared DnD stack. It ships in that module's bundle and conflicts with the global react-dnd HTML5 backend over native drag events. Ask for justification and Frontend Infra sign-off, or a switch to react-dnd, Clay `TreeView` or `useDragAndDrop`.
- **react-dnd comes from the shared copy** — no custom esbuild config bundling it, no version other than 11.1.1, no other backend (Touch or multi-backend). A private copy means a second HTML5 backend and the "two HTML5 backends" runtime error as soon as another DnD app (page editor, FDS, Clay TreeView) is on the same page.
- **Uses the v11 hook API** — `item: {type}` inside `useDrag`, named `HTML5Backend`, no `useDrag({type})` top-level form copied from newer docs. Type errors here are often silenced with `// @ts-ignore`. Ask why.
- **Reuse before rebuild** — for a reorderable flat list, ask whether `useDragAndDrop` from `@liferay/layout-js-components-web` fits. For hierarchies, Clay `TreeView` `dragAndDrop`. Both already provide keyboard support and announcements.
- **Keyboard alternative exists** — every drag-only interaction needs a non-drag path: keyboard pick-up/move/drop with announcements, or explicit "Move up/down" or "Move to…" actions. Ask the author how a keyboard-only or screen-reader user performs the same action, and request a test for it.
- **Drop is validated and the result persisted by the caller** — `canDrop` should mirror server-side rules (e.g. allowed parent types). `drop` should not assume success: handle a failed save by reverting the optimistic reorder. `hover` runs very often, so it must be cheap (no state updates on every pixel without a position-change check).
- **Drag source `item` carries only what drop needs** — the `item` object is the only data drop targets see. Large objects or DOM nodes in `item` cause stale data after edits. Prefer ids plus a lookup.
- **Nested drop targets use `monitor.isOver({shallow: true})`** — otherwise parent and child both react, giving double moves or flicker.
- **Native HTML5 drag listeners clean up** — `dragstart`/`dragover`/`drop` on `document`/`window` must be removed on unmount (prefer `useEventListener`). The HTML5 backend also listens on `window`, and stray `preventDefault()` calls in `dragover` can break react-dnd drops elsewhere on the page.
- **AUI DD changes** — touching `layout.js`/`layout_column.js` affects portlet drag on every widget page. Ask for manual testing on widget pages with nested portlets and with the control menu, and do not extend AUI DD to new features.

## Pitfalls and side effects

- All `DndProvider`s on a page share one manager stored on `window`. A provider without `context` is reference-counted and clears the instance when the last one unmounts. With `context={window}`, it is not counted and stays for the page's lifetime. A backend type mismatch, or a second copy of the backend, breaks every DnD app on the page, not just the new one.
- The HTML5 backend does not support touch. Mobile users cannot drag at all unless a non-drag alternative exists, which is another reason the keyboard/button alternative matters.
- Pointer drag, keyboard move and server persistence must use one shared "move" function. Separate code paths drift, for example when the keyboard path skips validation that `canDrop` performs.
- `auto_fields` `sortable` (used from many admin JSPs via `frontend-js-web/auto_fields`) has no keyboard reordering. Extending its use spreads the a11y gap.
- `liferay-search-container-move` (AUI DD plugin in `frontend-js-aui-web/.../liferay/search_container_move.js`) is registered in `modules.js`, but no consumer was found by grep. Treat changes to it as low value and ask whether it can be removed.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** Whether react-dnd is still *the* sanctioned choice for new DnD, given that it is pinned at a 2020 release (11.1.1) and upstream is at 16. Also, the instruction to "open an issue in liferay-frontend-projects" when react-dnd is lacking may no longer be the process. Evidence: `modules/apps/frontend-js/frontend-js-react-web/package.json`. Old guideline said: "If you find a scenario in which it is lacking, please open an issue in the liferay-frontend-projects repo" (`guidelines/dxp/drag_and_drop.md`).

> **⚠️ REVIEW-FLAG [policy]:** A keyboard or single-pointer alternative for every drag operation (WCAG 2.2 SC 2.1.1 and 2.5.7 Dragging Movements) is stated here as a review requirement. Lint and tests do not enforce it, and the old guidelines did not mention it. Evidence: keyboard DnD implementations exist in Clay `TreeView`, `layout-js-components-web` and data-engine, but `auto_fields/sortable.js` and most native-HTML5 drags have none. Old guideline said: nothing.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/drag-and-drop.md`. Grep it for the term you need; do not read it whole.
