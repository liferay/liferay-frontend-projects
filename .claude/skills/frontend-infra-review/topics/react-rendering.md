# Rendering React from JSP and Java

**Applies when the PR touches:** JSP/JSPF with `<react:component`; Java using `ReactRenderer`, `ComponentDescriptor`, `renderReact(`; `modules/apps/frontend-taglib/frontend-taglib-react/**`; `modules/apps/portal-template/portal-template-react-renderer-{api,impl}/**`; `modules/apps/frontend-taglib/frontend-taglib-clay/**/BaseContainerTag.java` or `getHydratedModuleName()`; `modules/apps/frontend-js/frontend-js-react-web/**` (`render.tsx`, `node-scripts.config.js`, `FrontendJSReactWebDynamicJSImportMapsContributor.java`); props maps built with `HashMapBuilder.<String, Object>` for a React component; `propsTransformer`.

## Review checklist

- **`<react:component>` has its own wrapper element** — React mounts on the placeholder's **parent** and replaces that element's children. Sibling markup inside the same parent gets wiped, and two `<react:component>`s under one parent end up sharing a root container. Ask for a dedicated `<div>` (or `<span>`) around each tag; master wraps about 158 of them in a bare `<div>`.
- **Props are plain data** — check that the map holds only `String`, `Boolean`, `Integer`, `Long`, `Map`, `List`/arrays and `JSONObject`/`JSONArray`. Domain models, beans, `ThemeDisplay`, `Date` or enums trigger deep reflective serialization. That can leak fields such as passwords, tokens or internal ids, produce huge HTML, or fail on cycles. Ask for an explicit map or a `JSONObject`.
- **Data in props is safe to expose** — everything is embedded in the HTML source, so no secrets or other users' data. For large or paginated data, ask the author to fetch it from a headless API instead of inlining megabytes of JSON.
- **`Long` ids compared as numbers on the client** — they arrive as strings, so `id === 42` is false. Ask for `String(id)` comparisons or explicit conversion.
- **No HTML pre-escaping on the server for React props** — React escapes text. `HtmlUtil.escape(...)` in the props map shows `&amp;` to the user. Values that really contain HTML need `dangerouslySetInnerHTML` with server-side sanitization, so ask why.
- **`portletId` / lifecycle** — `<react:component>` adds `portletId` automatically. Java callers of `renderReact` outside a portlet request (dynamic includes, control menu, fragments) get `portletId=null`, which means `destroyOnNavigate=true`. Ask whether that is intended.
- **`componentId` only when something looks it up** — `Liferay.component(id)` returns the synthetic `{destroy}` object, never the React component or its state. Code that expects to call methods on it is wrong. Use events, `Liferay.State`, or a ref exposed via props instead. A fixed id must be unique per portlet instance (namespace it).
- **Reserved prop names are not reused with different meaning** — `componentId`, `locale`, `portletId` and `portletNamespace` are only filled in when absent, so a caller-provided value wins silently. `hasBodyContent` and `__reactDOMFlushSync` are consumed by `render()`.
- **New Java `ReactRenderer` usage** — it should be an `@Reference ReactRenderer` (OSGi) and pass the response `Writer` or JSP `out`, not a buffer that is later discarded:
  - The JS goes into the request's `ScriptData`, not into the writer, unless `positionInLine`.
  - Rendering into a `StringWriter` whose markup is dropped still leaves a script that looks for a missing placeholder. It silently does nothing (`render.es.js` checks for the element).
  - For markup returned via AJAX (resource or exclusive requests), positions are forced inline, so the caller must execute the scripts (`runScriptsInElement`).
- **A private React copy is not bundled** — a `package.json` dependency on another React version, or a bundler config that inlines `react`, breaks hooks (two Reacts) and context. React must resolve to the global import from `frontend-js-react-web`.
- **Changes to `ReactRendererImpl`, `ReactRendererUtil`, `render.es.js`, `render.tsx` or the react taglib** — these affect every React mount and every hydrated Clay tag. Check:
  - Placeholder-parent mounting.
  - Prop enrichment precedence (only when absent).
  - Inline-position rules.
  - That the AMD path still works for customer modules.

## Pitfalls and side effects

- **There is no server-side rendering.** "Render" only writes an empty placeholder plus a script, so the UI appears after JS loads. The area may shift layout, and it is empty for crawlers and for no-JS users. Reserve space with CSS if layout shift matters.
- **SPA navigation re-runs the render script, which builds a new root.** Old roots are unmounted only through the registry. Roots created outside `render()` leak.
- **Rendering inline (fragments, embedded portlets, resource requests) runs the script while the page is still parsing.** The placeholder exists, but elements after it do not.
- **The placeholder counter is JVM-wide, so ids are unique per page but not stable across requests.** Never target `#reactComponentN` from CSS or tests.
- **Changing a props key is an API change.** Customers override JSPs and call `renderReact` from their own modules with the same prop names, and the AMD `module` path is still supported for them.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** "Wrap each `<react:component>` in its own element" is derived from the placeholder-parent mounting in `render.es.js` and from usage in master (about 158 bare `<div>` wrappers). It is not documented or enforced anywhere. Confirm that this is the team rule. Evidence: `portal-template-react-renderer-impl/src/main/resources/META-INF/resources/render.es.js` (`element.parentElement`), `git grep -h -B1 '<react:component' -- '*.jsp'`. Old guideline said: "the React component will be mounted in the parent element of this `<div>`" (`guidelines/dxp/react_rendering.md`).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/react-rendering.md`. Grep it for the term you need; do not read it whole.
