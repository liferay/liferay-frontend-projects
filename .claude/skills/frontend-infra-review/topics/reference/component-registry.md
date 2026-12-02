# Component registry and lifecycle

Reference for `component-registry.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/liferay_component.md, guidelines/dxp/liferay_frontend_component.md -->

## What the reviewer needs to know

### Registry API (`modules/apps/frontend-js/frontend-js-web/src/main/resources/META-INF/resources/liferay/component.es.js`, exposed in `liferay/index.js:148-154`, typed in `liferay/liferay.d.ts`)

- **`Liferay.component(id, value, componentConfig?)`** registers a component (`component.es.js:193-244`):
  - It stores `value` and `componentConfig`, fires the global event `` `${id}:registered` ``, resolves any pending `componentReady(id)`, and returns `value`.
  - Re-registering an existing id replaces it and logs `console.warn('Component with id "…" is being registered twice…')` (`:210-219`).
  - `Liferay.component(id, null)` unregisters **without** calling `destroy`/`dispose` (`:223-226`).
- **`Liferay.component(id)`** retrieves a component. If the stored value is a function, it is called once on the first retrieval and the result replaces it (lazy init, `:196-207`).
- **`Liferay.componentReady(...ids)`** or **`Liferay.componentReady([ids])`** returns a Promise (`:253-285`):
  - One id resolves to that component; several ids resolve to an array.
  - It resolves immediately if the component is already registered.
  - It never rejects.
- **`Liferay.destroyComponent(id)`** calls `component.destroy || component.dispose` (if present), then deletes the component, its config, its promise and its lazy fn (`:294-309`).
- **`Liferay.destroyComponents(filterFn?)`**: `filterFn(component, componentConfig)` selects which components to destroy; with no filter it destroys all (`:319-332`).
- **`Liferay.destroyUnfulfilledPromises()`** drops pending `componentReady` promises. SPA calls it on `beforeScreenFlip` (`frontend-js-spa-web/.../app/LiferayApp.js:105`), so those promises never settle.
- **`componentConfig` keys the platform reads:**
  - `destroyOnNavigate` (boolean).
  - `portletId` (string).
  - `cacheState` (array of state keys). This is used by the SPA component cache (`_onStartNavigate`, `getComponentCache`) only when the component also has `isCacheable()`, `element` and `getState()`.

### Automatic destruction

- **Portlet removal, destruction or refresh** calls `Liferay.Portlet.destroyComponents(portletId)`, which destroys every component whose `componentConfig.portletId` matches (`frontend-js-web/.../liferay/portlet.js:187-191`, called at `:503`, `:546` and `:808`).
- **SPA navigation**: on `beforeScreenFlip`, `resetAllPortlets()` (`frontend-js-spa-web/src/main/resources/META-INF/resources/util/utils.js:176-192`, wired at `app/LiferayApp.js:104`) does two things:
  - Calls `Liferay.Portlet.destroy` on every portlet in `Liferay.Portlet.list`, so all portlet-scoped components are destroyed.
  - Destroys every component with `destroyOnNavigate: true`.
  - Anything registered with neither `portletId` nor `destroyOnNavigate` **survives navigation** and leaks.

### Who registers components automatically

- **`<liferay-frontend:component>`** (`modules/apps/frontend-taglib/frontend-taglib/src/main/java/com/liferay/frontend/taglib/servlet/taglib/ComponentTag.java`). TLD attributes (`liferay-frontend.tld`): `module` (required), `componentId`, `containerId`, `context`, `destroyOnNavigate`, `servletContext`.
  - `module="{Symbol} from <bundle>"` (ESM; all uses in master) or a bundle-relative AMD path (legacy).
  - Emits roughly `Liferay.component(id, new ComponentModule({...context, namespace, spritemap}[, containerId]), {destroyOnNavigate, portletId})` (`:270-308` ESM, `:194-240` AMD).
  - `componentId` defaults to `__UNNAMED_COMPONENT__<uniqueElementId>` (`:378`). **`destroyOnNavigate` defaults to `true`** (`:130,388`), and `portletId` is always passed (the empty string outside a portlet).
  - The export is invoked with **`new`**. A `class` works, as does a `function` that returns an object with `dispose()`/`destroy()`. An arrow function throws `TypeError: … is not a constructor`. A function that returns nothing registers an empty object, so nothing is cleaned up.
  - Rendering position follows the same rules as `<aui:script>`: deferred to the page-bottom module script, and inline for fragments, resource/exclusive requests and embedded portlets (`ComponentTag.isPositionInline()`, `:149-190`). See `jsp-javascript-integration.md`.
- **`<react:component>`, `ReactRenderer` and `render()` from `@liferay/frontend-js-react-web`** register a **synthetic** `{destroy}` object that unmounts the React root, not the React component. They use `{destroyOnNavigate: !portletId, portletId}` (`modules/apps/frontend-js/frontend-js-react-web/src/main/resources/META-INF/resources/js/render.tsx:95-117`). See `react-rendering.md`.
- Some legacy AUI widgets self-register, for example `frontend-js-aui-web/.../liferay/search_container.js:333` with `destroyOnNavigate: true`.

> **⚠️ REVIEW-FLAG [outdated]:** The old guideline implies that only `destroyOnNavigate` components are destroyed on SPA navigation. In master, `resetAllPortlets()` also destroys every portlet on the page, which tears down all portlet-scoped components. `<liferay-frontend:component>` defaults to `destroyOnNavigate: true`, and React components inside a portlet use `destroyOnNavigate: false` plus `portletId`. The guideline's links to `App.es.js` and `Utils.es.js` are stale; the files are now `LiferayApp.js` and `util/utils.js`. Evidence: `frontend-js-spa-web/src/main/resources/META-INF/resources/util/utils.js:176-192`, `ComponentTag.java:130`, `render.tsx:116`. Old guideline said: "On SPA navigation all the components registered with the option `destroyOnNavigate` set to `true` are destroyed" (`guidelines/dxp/liferay_component.md`).

## Use cases and how-tos

- **Non-UI behaviour from a JSP:**
  ```jsp
  <liferay-frontend:component
  	componentId='<%= liferayPortletResponse.getNamespace() + "fileEntryHandler" %>'
  	context="<%= fileEntryHandlerContext %>"
  	module="{FileEntryHandler} from my-module-web"
  />
  ```
  ```js
  export default class FileEntryHandler {
  	constructor({namespace, ...context}) { /* attach listeners */ }
  	dispose() { /* detach */ }
  }
  ```
- **Reach a component from another script:** `Liferay.componentReady(id).then((component) => …)`. For several components, use `Liferay.componentReady(id1, id2).then(([a, b]) => …)`.
- **Keep a component alive across SPA navigation:** pass `destroyOnNavigate="<%= false %>"` on the tag. Only do this outside a portlet, or for components registered without `portletId`, because portlet destruction still removes portlet-scoped ones. Ask why it must survive.
- **Listen for registration without a Promise:** `Liferay.once(\`${id}:registered\`, fn)`.

## Not carried over

- The links into `component.es.js#L301` / `#L326` at an old commit (`liferay_component.md`). Replaced by the current paths and line numbers above.
- "All the content will be injected on the page using `AUI_SCRIPT_DATA`" (`liferay_frontend_component.md`). Still true, and covered in `jsp-javascript-integration.md`, which describes how the collected script is emitted today.
