# Global event bus (`Liferay.on` / `Liferay.fire`)

Reference for `global-event-bus.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/liferay_global_event_bus.md -->

## What the reviewer needs to know

- **It is still YUI/AlloyUI under the hood.** `Liferay` becomes an event target in `modules/apps/frontend-js/frontend-js-web/src/main/resources/META-INF/resources/liferay/events.js:11` (`A.augment(Liferay, A.Attribute, true)`). `A.Attribute` brings YUI `EventTarget` with `emitFacade: true` (`attribute-observable`). There is no separate non-AUI implementation in master.
  - The YUI modules this needs (`attribute-*`, `event-custom-base`, `event-custom-complex`, `oop`) are in the always-loaded AUI core list. See `_FILE_NAMES_AUI_CORE` in `modules/apps/frontend-js/frontend-js-aui-web/src/main/java/com/liferay/frontend/js/aui/web/internal/servlet/taglib/AUITopHeadJSDynamicInclude.java:224`. That is why `A.use('attribute', 'oop', …)` in `events.js` resolves synchronously and `Liferay.on` exists before module code runs.
  - The deprecation flag `LPD-57347` ("Deprecated AlloyUI Components") only drops the AUI *UI component* modules (`modules_deprecated.js`). The event core stays. So `Liferay.on/fire` keep working when customers turn AUI components off.
  - TypeScript typings are in `modules/global.d.ts:74-90`. Only `detach`, `fire`, `on` and `once` are declared; `on`/`once` return an `EventHandler` with `detach()`. `after`, `onceAfter`, `before`, `detachAll` and `publish` work at runtime (YUI `EventTarget`) but are untyped.
- **API semantics (YUI `EventTarget`).**
  - `on(type, fn)` subscribes and returns a handle (`handle.detach()`). `once` auto-detaches after the first call. `after` runs after `on` subscribers and after the event's `defaultFn`. `onceAfter` combines both.
  - `before(type, fn)` is the same as `on` for custom events. When the first argument is a function it falls back to YUI `Do` method injection (AOP), which is rarely what anyone wants.
  - `detach(type, fn)` removes one subscriber. **`detach(type)` with no callback removes every subscriber to that event on the page**, including other teams' listeners. `detachAll()` with no type wipes the whole bus.
  - `fire(type, payload)`: with `emitFacade`, an object payload is mixed into an `EventFacade`, so listeners read `event.portletId` and so on. Listeners may call `event.preventDefault()` to cancel a `defaultFn` registered through `Liferay.publish` (example: `Liferay.publish('submitForm', {defaultFn})` in `events.js:76`).
  - Firing an event that has no subscribers and was never published returns immediately. There is no buffering or replay, so **a listener registered after the fire never sees it**. Use `Liferay.componentReady()` / `Liferay.component()` for "wait until X exists" semantics.
- **Who fires the lifecycle events.**
  - `destroyPortlet` and `closePortlet`: `liferay/portlet.js:505-507`.
  - `beforeNavigate`, `startNavigate`, `endNavigate`: `modules/apps/frontend-js/frontend-js-spa-web/.../app/LiferayApp.js:243,317,396`.
  - `beforeScreenFlip`: `.../screen/EventScreen.js:102`.
  - On every SPA navigation, `resetAllPortlets()` (`frontend-js-spa-web/.../util/utils.js:176`) calls `Liferay.Portlet.destroy()` for each portlet, which fires `destroyPortlet`. It also destroys components registered with `destroyOnNavigate`.
- **The `Liferay` object outlives the page under SPA (Senna).** Subscriptions on `Liferay` are never cleaned up automatically. A listener added by portlet JS keeps running, and keeps its closure (DOM nodes, React state) alive, after the user navigates away, unless the author detaches it. That is the main source of leaks and of "handler runs twice" bugs.
- **Usage in master.** There are about 630 `Liferay.fire(` and 540 `Liferay.on/once/after(` call sites. The most listened-to event is `destroyPortlet`, which is the cleanup hook. Event names are not centrally registered. Styles coexist:
  - camelCase: `closeModal`, `destroyPortlet`.
  - `prefix:camelCase`: `journal:storeState`, `inputLocalized:localeChanged`, `ckeditor:ready`.
  - kebab-case: `fds-update-display`, `close-side-panel`.
  - portlet-namespaced: `'<portlet:namespace />formReady'`.

## Use cases and how-tos

- React component listening to a global event:

  ```js
  useEffect(() => {
  	const handle = Liferay.on('inputLocalized:localeChanged', (event) => {
  		// Payload: {item, source}, see frontend-js-aui-web/.../liferay/input_localized.js:348

		onLocaleChange(event.item);
  	});

  	return () => handle.detach();
  }, []);
  ```

- JSP inline script with portlet-scoped cleanup:

  ```js
  const handle = Liferay.on('<portlet:namespace />itemSelected', onSelect);

  Liferay.once('destroyPortlet', () => handle.detach());
  ```

  `Liferay.once('destroyPortlet', …)` fires for the *first* portlet destroyed, not necessarily this one. Check `event.portletId` when several portlets share the page, or detach on `beforeNavigate` instead.
- Namespaced fire from ES module code: `Liferay.fire(Liferay.Util.ns(portletNamespace, 'closeModal'), {id})`. `ns` is **not** exported from the `frontend-js-web` module; use the global.
- Wait for a component instead of an event: `Liferay.componentReady('myComponentId').then((component) => …)`.

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [outdated]:** The old guideline imports `ns` from `frontend-js-web`. Master does not export `ns` from the module; it exists only as `Liferay.Util.ns` (and `PortletBase#ns`). Evidence: `frontend-js-web/.../main/index.js` (no `ns` in the export list), `liferay/index.js:308`. Old guideline said: "import {ns} from 'frontend-js-web';" (`guidelines/dxp/liferay_global_event_bus.md`).
> **⚠️ REVIEW-FLAG [gap]:** There is no catalogue of the global events that count as public API (name, payload, firing module), and no plan for a non-AUI event bus if AUI core is ever removed. Reviewers cannot tell "internal" from "public" events today. Evidence: no registry found; `events.js:11` is the only implementation. Old guideline said: nothing on this.

## Not carried over

- The per-function reference for `on/once/onceAfter/after/before/detach/detachAll/fire`. It is condensed into the semantics bullets above because it duplicated the YUI docs.
- The advice to extend `PortletBase` to get `this.ns`. `PortletBase` is now a metal-state compatibility shim (`liferay/PortletBase.es.js:17-20`) and should not be recommended for new code.
- The naming rule that the callback parameter is called `event`, not `evt`/`e`. That is code shape, covered by lint and the pr-reviewer naming rules (`no-restricted-globals: event` is in `modules/frontend-sdk/eslint-plugin/configs/portal.js`).
