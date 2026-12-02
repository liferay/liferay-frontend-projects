# Global event bus (`Liferay.on` / `Liferay.fire`)

**Applies when the PR touches:** any JS/TS/JSP under `modules/**/src/main/resources/META-INF/resources/` or `portal-web/docroot/html/` that calls `Liferay.on(`, `Liferay.once(`, `Liferay.after(`, `Liferay.onceAfter(`, `Liferay.before(`, `Liferay.fire(`, `Liferay.detach(`, `Liferay.detachAll(`, `Liferay.publish(`; listeners for page lifecycle events (`destroyPortlet`, `closePortlet`, `portletReady`, `allPortletsReady`, `beforeNavigate`, `startNavigate`, `endNavigate`, `beforeScreenFlip`, `screenLoad`, `sessionExpired`, `submitForm`, `closeWindow`); `Liferay.Util.ns(` / `PortletBase#ns` used to build event names; `modules/global.d.ts`; `frontend-js-web/.../liferay/events.js`.

## Review checklist

- **Is a global event the right channel?** Within one React tree, use props, context, callbacks or state (`@liferay/frontend-js-state-web`). Within one portlet, use direct calls or `Liferay.componentReady`. The global bus is for decoupled contexts: separate portlets, iframes/modals opened with `Liferay.Util.openWindow`, JSP inline scripts talking to React, and Client Extensions. Ask the author why a direct dependency is not possible.
- **Every `Liferay.on` needs a matching teardown.**
  - React: subscribe in `useEffect` and return `() => handle.detach()`.
  - JSP/AUI scripts: detach on `destroyPortlet`. The common pattern is a self-detaching `destroyPortlet` listener, e.g. `asset-display-page-item-selector-web/.../view.jsp:100-104`.
  - Long-lived singletons: `beforeNavigate`, as in `liferay/session.ts:290`.
  - A handle saved but never detached is still a leak under SPA.
- **No bare `Liferay.detach('eventName')`.** It removes everyone's subscribers. Require `handle.detach()` or `Liferay.detach(type, sameFnReference)`. An inline arrow passed to `detach` never matches.
- **Event name scoping.** Generic names (`closeModal`, `CLOSE_MODAL`, `update`) collide across widgets that can sit on the same page. For per-instance events, require the portlet namespace: `Liferay.Util.ns(portletNamespace, 'eventName')`, `PortletBase#ns`, or `'<portlet:namespace />eventName'` in JSP. Otherwise require an app prefix (`myapp:eventName`).
- **The payload is a public contract.** An event name and its payload shape that other modules (or customer code, Client Extensions, fragments) listen to are de facto API. Renaming the event, removing or renaming payload keys, or changing value types is a breaking change. Ask for:
  - a grep of all listeners across `modules/` (including `modules/dxp`, commerce themes, fragments and site initializers);
  - backwards-compatible aliases (fire both names) or additive payload changes;
  - a breaking-change note when the event is plausibly used outside the repo (`closeModal`, `destroyPortlet`, `endNavigate`, `ckeditor:ready`, …).
- **Always fire a single object payload.** Listeners receive an `EventFacade`. Firing a primitive (`Liferay.fire('x', 'Hello')`) does not hand `'Hello'` to `(data) => …` as the first argument. Ask for `{message: 'Hello'}` and `event.message`.
- **Prefer plain data over live objects in new payloads.** DOM nodes and component instances in payloads leak, and listeners may mutate them because the facade is shared. Pass ids and plain data. Existing events already pass live objects (`inputLocalized:localeChanged` passes `{item: <DOM node>, source: <AUI instance>}`; `ckeditor:ready` passes `{editor}`), and those shapes are now part of the contract.
- **Ordering assumptions.** If the listener may be registered after the fire (lazy React mount, deferred `aui:script`), the event will be missed. Ask how ordering is guaranteed, or switch to `Liferay.componentReady(id)` or a state atom.
- **`preventDefault` contracts.** When code uses `Liferay.publish` with a `defaultFn`, check that cancelling listeners are intended, and that `submitForm` overrides stay consistent with `frontend-js-spa-web`, which overrides form submission (see LPD-54311 in the `events.js` history).
- **New code should not depend on AUI for eventing.** Using `Liferay.on/fire` is fine. Reaching into `A.on`, `A.after`, `A.Do` or YUI-specific facade internals (`event._event`, `event.details`) ties the code to AUI. Prefer the plain `Liferay.*` surface or DOM `CustomEvent` for DOM-local communication.

## Pitfalls and side effects

- Listeners that are not detached accumulate across SPA navigations. After N visits the handler runs N times and holds N stale closures. QA symptoms: duplicated requests, double toasts, "cannot read property of null" on removed DOM.
- `Liferay.detach(type)` without a callback silently breaks unrelated features on the same page.
- Generic event names fired from a reusable component (modal, side panel, data set) trigger listeners in every other instance on the page.
- Renaming a widely used event (`closeModal` has 34 fire sites; `destroyPortlet` has 53 listeners) breaks customer JS and Client Extensions that are invisible to the repo grep.
- Because the facade is shared, a listener that mutates the payload changes what later listeners see.

## Unconfirmed

> **⚠️ REVIEW-FLAG [uncertain]:** The old example fires a string (`Liferay.fire('my-custom-event', 'Hello!')`) and expects `data => alert(data)` to receive it. With `emitFacade: true` (set by `attribute-observable`), YUI passes the facade first, so the example most likely alerts an object. I did not verify this at runtime. Evidence: `frontend-js-aui-web/tmp/.../attribute-observable/attribute-observable.js:41` (`EventTarget.call(this, {emitFacade:true})`). Old guideline said: "By clicking the button in Module B, the event will trigger in Module A and execute `alert('Hello!')`" (`guidelines/dxp/liferay_global_event_bus.md`).

> **⚠️ REVIEW-FLAG [policy]:** There is no enforced naming convention for global events; camelCase, `prefix:camelCase` and kebab-case all appear in master. The old guideline's rule ("use `Liferay.Util.ns` … or an app prefix such as `commerce:`") needs human confirmation as the team rule, and someone should decide whether a preferred style exists. Evidence: `git grep -hoE "Liferay\.fire\(\s*'[^']+'" -- modules` (e.g. `closeModal`, `journal:storeState`, `fds-update-display`). Old guideline said: "The best practice number #1 is using Liferay's namespace utilities (`Liferay.Util.ns`) when possible" (`guidelines/dxp/liferay_global_event_bus.md`).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/global-event-bus.md`. Grep it for the term you need; do not read it whole.
