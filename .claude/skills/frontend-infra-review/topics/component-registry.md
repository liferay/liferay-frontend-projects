# Component registry and lifecycle

**Applies when the PR touches:** `<liferay-frontend:component` in JSP/JSPF, `modules/apps/frontend-taglib/frontend-taglib/**/ComponentTag.java`, `liferay-frontend.tld`, `modules/apps/frontend-js/frontend-js-web/**/liferay/component.es.js`, `modules/apps/frontend-js/frontend-js-spa-web/**`, `frontend-js-web/**/liferay/portlet.js`; JS signals: `Liferay.component(`, `Liferay.componentReady(`, `Liferay.destroyComponent(`, `Liferay.destroyComponents(`, `destroyOnNavigate`, `componentId`, `':registered'`, `dispose()` / `destroy()` returned from a module's default export, `Liferay.on('destroyPortlet'`, `beforeNavigate`, `beforeScreenFlip`.

## Review checklist

- **The module behind `<liferay-frontend:component>` returns a disposer** — if it adds listeners (`delegate`, `addEventListener`, `Liferay.on`), timers or observers and returns nothing, they pile up on every SPA navigation and every portlet refresh. Ask for `return {dispose() {…}}`, or for a class with `dispose()`/`destroy()`.
- **The export is constructible** — an arrow function or a bound function as the default/named export breaks under `new`. A `function` declaration or a `class` is required.
- **Manual `Liferay.component(id, value)` calls pass a lifecycle config** — without `{portletId}` or `{destroyOnNavigate: true}` the component is never destroyed automatically. Ask which scope applies:
  - Portlet-bound UI uses `portletId`.
  - Page-global UI (toasts, global menus) uses `destroyOnNavigate: true`.
- **`componentId` is unique per portlet instance** — a fixed id such as `componentId="MyHandler"` collides when two instances, or two JSPs with the same id, render on one page. The duplicate-registration warning then fires, and `componentReady` consumers may get the wrong instance. Prefix ids with the namespace (`liferayPortletResponse.getNamespace() + "foo"`), or omit `componentId` when nothing looks the component up.
- **Consumers use `componentReady`, not synchronous `Liferay.component(id)`** — collected component scripts run in a deferred module script, after plain inline `<aui:script>` code. A synchronous lookup from inline code or from a sibling component is racy.
- **Code waits on `componentReady` across navigations** — pending promises are dropped on `beforeScreenFlip` and never resolve or reject. Do not build flows that expect a component from a later page.
- **Lazy (function) registrations used with `componentReady`** — `componentReady` resolves with the stored value, which is the factory function, until someone calls `Liferay.component(id)`. Consumers expecting an instance get a function.
- **`Liferay.component(id, null)` used as "destroy"** — it only unregisters, so the component's `destroy`/`dispose` never runs. Use `Liferay.destroyComponent(id)`.
- **Changes to `component.es.js`, `ComponentTag`, `portlet.js` destroy paths or `resetAllPortlets`** — these are a global contract used by hundreds of JSPs and by every React mount. Check:
  - Default values (`destroyOnNavigate=true` in the tag, `!portletId` in `render`).
  - The id generation scheme.
  - That `destroy || dispose` is still honoured.
  - That the warn-and-replace semantics are preserved for compatibility.

## Pitfalls and side effects

- **The registry is a single global map shared by the whole page and by all SPA screens.** Ids are not namespaced automatically except the generated `__UNNAMED_COMPONENT__*` ones.
- **`destroyComponent` has no `try/catch`.** An exception thrown inside `dispose()` propagates out of the `destroyComponents` loop (see the flag below). Review `dispose()` implementations for defensive cleanup.
- **The SPA component cache (`cacheState`, `getComponentCache`) has no consumers in master.** Changing it is low-risk, and new code should not start depending on it without discussion. Evidence: `git grep -n "cacheState\|isCacheable" -- 'modules/apps/**/*.js' 'modules/apps/**/*.ts*'` hits only `component.es.js` and SPA screen code.
- **Portlet refresh (`Liferay.Portlet.refresh`) destroys and re-creates the portlet's components** (`portlet.js:808`). Components must tolerate being constructed again on the same page.

## Unconfirmed

> **⚠️ REVIEW-FLAG [uncertain]:** `destroyComponents` calls `destroyComponent` in a plain `forEach` with no `try/catch`, so a throwing disposer seems to stop the teardown of the remaining components. The code suggests this, but runtime impact was not verified. Evidence: `component.es.js:294-332`. Old guideline said: nothing.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/component-registry.md`. Grep it for the term you need; do not read it whole.
