# Runtime utilities in `frontend-js-web` (browser detection, debounce/throttle, AOP, small helpers)

**Applies when the PR touches:** JS/TS that adds a home-grown helper or a new npm dependency for something `frontend-js-web` already provides. Code signals: `navigator.userAgent`, `navigator.platform`, `Liferay.Browser`, `isMobile`, `isMac`, `isFirefox`, `debounce`, `throttle`, `cancelDebounce`, `setTimeout`-based debouncing, `lodash`/`lodash.debounce`/`lodash.throttle`/`use-debounce`, `AOP.before`/`AOP.after`/`AOP.prevent`/`AOP.alterReturn`, `A.Do`, `memoize`, `uuid`, `escapeHTML`, `sub(`, `isPhone`/`isTablet`, `BREAKPOINTS`; files `frontend-js-web/**/liferay/index.js`, `**/main/index.js`, `**/main/index.d.ts`, `LiferayGlobalObjectPreAUIDynamicInclude.java`.

## Review checklist

- **Is the utility reinventing something in the table?** Ask for the existing `frontend-js-web` export instead of a local copy or a new npm dependency (`lodash.debounce`, `uuid`, `escape-html`, …). New third-party runtime dependencies add bundle weight and a version to maintain.
- **Browser sniffing: is it needed at all?** Prefer feature detection (`'IntersectionObserver' in window`), CSS (`@supports`, media queries, `prefers-reduced-motion`) or capability checks. Accept `Liferay.Browser` when:
  - the decision is only a label or shortcut (`isMac`);
  - or it works around a specific browser bug, with a comment naming the bug.
  - Reject raw `navigator.userAgent` parsing: `Liferay.Browser` keeps client and server in sync.
  - New code using `isIe()` is dead code.
- **`isMobile()` vs layout.** For responsive behavior, ask for CSS breakpoints or `isPhone`/`isTablet` (viewport), not UA-based `Liferay.Browser.isMobile()`. A desktop browser in a narrow window or a tablet in desktop mode gets the wrong answer from the UA.
- **Debounce vs throttle.**
  - Debounce: wait until the user stops (search-as-you-type, autosave, validation, resize-end recalculation).
  - Throttle: keep updating at a capped rate during continuous interaction (scroll or resize-driven positioning, drag feedback).
  - A debounced scroll handler gives no feedback until the scroll ends; a throttled search fires requests mid-typing.
- **Debounced functions in components:**
  - created once (`useMemo`/`useRef`), not on every render. A new debounced function per render never fires as intended;
  - cancelled on unmount (`cancelDebounce`), so the trailing call cannot `setState` after unmount or fire a stale request;
  - not relying on `this`, because `debounce` drops it.
  - `throttle` has no cancel, so guard the callback with `useIsMounted`.
- **Delay values.** Ask for the delay to be a named constant and justified. Typical values: 200–300 ms for typing, 16–100 ms for scroll and resize.
- **AOP: last resort.** Intercepting another module's methods (`AOP.before/after`, `A.Do`) creates an invisible coupling to private internals that breaks silently on refactors. Ask:
  - Is there an event, callback or extension point instead?
  - Is the handle detached when the owner is destroyed?
  - Are `AOP.currentRetVal`/`originalRetVal` avoided? They are static and race across intercepted methods.
- **`memoize` growth.** `memoize` never evicts. Do not memoize functions keyed by unbounded input (user text, ids from large lists) in long-lived pages.
- **Global vs import.** In ES modules, import from `frontend-js-web` rather than using `Liferay.Util.*` globals that are marked `@deprecated` (e.g. `Liferay.Util.isPhone`, `normalizeFriendlyURL`, `toggleDisabled`). Use globals only in JSP inline scripts or non-module code.

## Pitfalls and side effects

- `Liferay.Browser` reflects the User-Agent of the request that rendered the page. Anything that serves cached HTML across browsers (full-page caches, CDNs caching HTML) can serve another browser's flags. The values also do not change on client-side UA spoofing or device emulation without a reload.
- `debounce` and `throttle` timers survive SPA navigation if they are attached to globals (`window` listeners). Always remove listeners on `destroyPortlet`/unmount.
- `AOP.after` on a method that another AOP user also wraps stacks dispatchers. Detach order matters.
- Old docs show `debounce(...)` returning a value. It always returns `undefined`.

## Unconfirmed

> **⚠️ REVIEW-FLAG [uncertain]:** I could not confirm whether HTML that embeds the UA-derived `Liferay.Browser` can be served from a page or CDN cache to a different browser in supported deployments. Evidence: `LiferayGlobalObjectPreAUIDynamicInclude.java:317-353` renders per request; caching behavior depends on deployment. Old guideline said: "both the server (java) and client (js) will be in 'sync'" (`guidelines/dxp/browser_detection.md`).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/runtime-utilities.md`. Grep it for the term you need; do not read it whole.
