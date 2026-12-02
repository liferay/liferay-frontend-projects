# JavaScript in JSPs

**Applies when the PR touches:** `**/*.jsp`, `**/*.jspf` (mostly `modules/apps/*/src/main/resources/META-INF/resources/**`, `portal-web/docroot/html/**`); code signals: `<aui:script`, `sandbox=`, `use="`, `require="`, `position="inline"`, `type="module"`, `<liferay-frontend:component`, `<react:component`, `<portlet:namespace />`, `liferayPortletResponse.getNamespace()`, `Liferay.Util.ns`, `Liferay.provide(window`, `FrontendESMUtil.buildURL`, `<liferay-ui:csp`, inline `onClick=`/`onChange=` attributes, raw `<script>` in JSP; Java: `ScriptData`, `WebKeys.AUI_SCRIPT_DATA`, `JSFragment`, `ContentSecurityPolicyNonceProviderUtil`.

## Review checklist

- **New `<aui:script>` that is more than a few lines of glue** — collected scripts are untyped, unlinted against module imports, and re-executed on every SPA navigation. Ask for a module behind `<liferay-frontend:component module="{X} from <bundle>">`, or `<react:component>` if it renders UI. Data should come from `context` / `props`, not from JSP-interpolated JS literals.
- **New `use="…"` (AlloyUI) or new AUI APIs (`A.one`, `A.Node`, `Liferay.provide`)** — AUI is legacy. Ask whether the same can be done with DOM APIs or `frontend-js-web` exports. Accept it only when extending an existing AUI widget.
- **New `require="…"`** — it loads AMD modules only and has zero uses left in master. Suggest `<aui:script type="module">` with an `import` from `FrontendESMUtil.buildURL(...)`, or `<liferay-frontend:component>`.
- **Top-level `const`, `let`, `class` or `function` in a plain `<aui:script>`, without `sandbox`** — every raw fragment on the page is concatenated into **one** classic script, so these bindings are page globals:
  - Two portlet instances, two JSPs declaring the same name, or a JSP included twice give `SyntaxError: Identifier has already been declared`. That error kills **all** raw scripts on the page.
  - On SPA navigation the script runs again in the same global scope and hits the same error.
  - Ask for `sandbox="<%= true %>"`, or a block or module.
  - Plain `var` and function declarations silently overwrite each other instead.

  > **⚠️ REVIEW-FLAG [uncertain]:** The same-page collision follows from `_computeRawCode` concatenating all raw fragments into one script. The SPA redeclaration error is inferred from JS semantics: `runScriptsInElement` creates a new classic script with the same text in the same realm. It was not reproduced at runtime, and a few JSPs in master do declare top-level `const`/`let` in plain `<aui:script>`. Evidence: `PortletDataRendererImpl.java:42-50,362-380`, `frontend-js-web/.../liferay/util/run_scripts_in_element.es.js:6-27`, `git grep -n -A1 '^<aui:script>$' -- '*.jsp' | grep -e "-	const " -e "-	let "` (e.g. `on-demand-admin-web/.../justification.jsp:35`). Old guideline said: "`var myVar = 'foo'; // This variable will be available globally`" (`guidelines/dxp/aui_script.md`).
- **Global function names built from the namespace** (`window['<portlet:namespace />foo']`, `function <portlet:namespace />foo()`, `Liferay.provide(window, …)`) — these are the old pattern for inline `onClick` hooks, with about 416 occurrences. They leak one global per portlet instance and survive SPA navigation. In new code prefer event delegation from a module (`delegate` from `frontend-js-web`).
- **Order assumptions between a plain `<aui:script>` and a component tag** — raw fragments run **before** the module script that instantiates `<liferay-frontend:component>` / `<react:component>`, whatever their DOM order. So `Liferay.component('X')` read synchronously in an `<aui:script>` returns `undefined`. Ask for `Liferay.componentReady('X').then(...)`.
- **Hard-coded ids or names used from JS without the namespace** — `document.getElementById('fm')` breaks with multiple instances and collides across portlets. Use `'<portlet:namespace />fm'` in JSP, and `${namespace}fm` (liferay-frontend:component) or `${portletNamespace}fm` (React) in modules.
- **Taglib or component APIs that take element references** — follow the `xxxId` (final DOM id, used as-is) versus `xxxName` (non-namespaced, the component adds the namespace) contract. Ask the author to document which one an attribute expects.
- **Request parameters built in JS for portlet URLs** — they must be namespaced, using `Liferay.Util.ns(namespace, params)` or `getPortletNamespace`, unless the portlet sets `requires-namespaced-parameters=false`.
- **JSP values interpolated into JS** — `'<%= value %>'` inside `<aui:script>` is an XSS vector unless escaped with `HtmlUtil.escapeJS`. Prefer passing data via `context` / `props`, which `JSONSerializer` escapes, including `/`.
- **Raw `<script>` in a JSP, or HTML injected via `innerHTML`** — raw `<script>` has no nonce and is blocked under CSP. Use `<aui:script>`. For injected markup, use `runScriptsInElement`, and call `Liferay.Util.setCSPNonce(html)` on HTML fetched from the server before injecting it.
- **New inline `onClick=` / `onChange=` / `style=` attributes in JSP output** — these break under strict CSP (`script-src-attr`). Prefer listeners attached from JS. If they are unavoidable, wrap the output in `<liferay-ui:csp>`.
- **`position="inline"` added "to fix ordering"** — this usually hides a dependency problem. Inline scripts run while the DOM below them does not exist yet, and they bypass the per-page aggregation. Ask why `componentReady` or events are not enough.
- **Changes to `ScriptTag`, `ScriptData`, `PortletDataRendererImpl`, `PositionTagSupport` or `ScriptDataPortletFilter`** — these affect every page. Check:
  - Raw versus module partitioning.
  - Alias de-duplication (`usedAliases`).
  - Nonce emission.
  - Inline forcing for fragments, resource, exclusive and embedded rendering.
  - Ask for tests covering two instances of the same portlet and a fragment-rendered portlet.

## Pitfalls and side effects

- **The second collected script is an ES module.** Code inside AMD, AUI and component fragments runs in strict mode, deferred until after parsing, at module scope. Top-level names there are not globals, so code that relied on sloppy-mode behaviour or on a global defined by such a fragment can break.
- **One syntax error in any raw `<aui:script>` (for example a bad JSP interpolation) breaks every raw script on the page**, because they share one `<script>` element.
- **SPA navigation (on by default: `javascript.single.page.application.enabled=true` in `portal-impl/src/portal.properties:1818`) re-runs all page scripts.** Global listeners (`Liferay.on`, `document.addEventListener`) added from inline scripts pile up unless they are detached on `destroyPortlet` or `beforeNavigate`. About 40 JSPs use the `Liferay.on('destroyPortlet', …)` cleanup idiom.
- **Rendering mode changes ordering.** In resource or exclusive requests, fragment renders and embedded portlets, scripts are forced inline. They run as soon as they are parsed, before the rest of the page has rendered, and may run inside markup injected via AJAX.
- **With CSP on and SPA off, every request gets a new nonce.** Markup fetched later carries a different nonce than the document, so scripts and styles in it are blocked unless `setCSPNonce` or `runScriptsInElement` is used.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** The old guideline said "avoid using AlloyUI JS components and tags, except for `aui:script`". Master still ships AUI (`frontend-js-aui-web`, about 195 `use=` attributes), so the push to avoid it in new code is a team convention, not something enforced. Evidence: `git grep -h -A2 '<aui:script' -- '*.jsp' '*.jspf' | grep -c 'use="'`. Old guideline said: "Please, avoid using AlloyUI JS components and tags, except for `aui:script` tag" (`guidelines/dxp/aui_script.md`).

> **⚠️ REVIEW-FLAG [policy]:** "No raw `<script>` in JSPs; use `<aui:script>`" holds in practice (one raw `<script>`, in a CKEditor XSS sample JSP), but no source-formatter check enforces it, so it needs confirmation as a team rule. Evidence: `git grep -n "<script" -- '*.jsp' '*.jspf' | grep -v aui:script` (1 hit, `frontend-editor-ckeditor4-sample-web/.../view_xss.jsp:20`); no rejecting check under `modules/util/source-formatter/src/main/java/com/liferay/source/formatter/check/`. Old guideline said: nothing; the guidelines predate CSP support.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/jsp-javascript-integration.md`. Grep it for the term you need; do not read it whole.
