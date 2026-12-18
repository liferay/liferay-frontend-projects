# Open review flags

Index of every `REVIEW-FLAG` in `topics/` and in the `frontend-infra-review` skill's `review-process.md`, for in-person review. It is a snapshot: after resolving flags, update it or check the live list with `grep -rn REVIEW-FLAG topics`. Skills do not read this file.

Types: **outdated** means master contradicts the old guideline and the topic already follows master; confirm the new text. **uncertain** means it could not be verified either way. **policy** is a team process that code cannot show. **gap** is knowledge we still need to write.

Totals: outdated 72, uncertain 22, policy 28, gap 31 (153 flags in 33 files).

## `topics/build-process.md`

-   [outdated] [line 18](topics/build-process.md#L18) — The whole liferay-npm-scripts pipeline (Soy → Babel → webpack → liferay-npm-bundler → liferay-npm-bridge-generator, `npmscripts.config.js`, `.npmbridgerc`) is gone. Master builds with esbuild through `node-scripts build`.
-   [outdated] [line 27](topics/build-process.md#L27) — `NODE_ENV` no longer defaults to "production" when unset. Gradle builds are production only because `build.properties` sets `nodejs.node.env=production`. Running `yarn build` / `node-scripts build` straight from a shell with no `NODE_ENV` gives an \*\*unminif…
-   [gap] [line 44](topics/build-process.md#L44) — The old material has nothing on the esbuild/import-map pipeline: the role of `exports`/`submodules`/`symbols`, the generated global `modules/node-scripts.config.js`, import bridges, hashed entry names and how they relate to import maps and `FrontendCachingC…
-   [gap] [line 46](topics/build-process.md#L46) — Master's own `modules/frontend-sdk/node-scripts/AGENTS.md` names commands and files that `bin.js` does not have (`check:ci`, `generate:global-config`, `generate:tsconfig`, `check/preflight.mjs`, `util/preflight/*`). In the current code the global config and…
-   [outdated] [line 59](topics/build-process.md#L59) — Portal modules no longer compile SCSS with the CSS Builder Gradle plugin. `buildCSS`/`copyCSS` are disabled for every project outside `:sdk:`, `:test:`, `:util:` and site initializers, and for `-theme` projects built by node-scripts. node-scripts compiles S…
-   [outdated] [line 66](topics/build-process.md#L66) — In-portal themes no longer build with gulp / `liferay-theme-tasks` / Yeoman. Those are still the external (Workspace) theme toolchain from `projects/js-themes-toolkit`, which this file does not cover.
-   [policy] [line 93](topics/build-process.md#L93) — The rationale for banning ad-hoc dev dependencies (central control of tooling, build speed, supply-chain security, cross-platform reliability, "a conservative stance is best") is still reflected in code, which is now even stricter at the root. The human app…
-   [policy] [line 95](topics/build-process.md#L95) — `peerDependencies` is not checked by Source Formatter or node-scripts. The ban survives only as convention. No portal module outside vendored Clay declares any.

## `topics/clay-in-dxp.md`

-   [policy] [line 90](topics/clay-in-dxp.md#L90) — The Clay PR process (changes reviewed first on the `liferay-platform-experience/liferay-portal` fork with Vercel previews, approval by the platform experience team, release commit phrasings) comes from `clay/AGENTS.md` only and cannot be checked in code. Co…
-   [uncertain] [line 92](topics/clay-in-dxp.md#L92) — Dialect has no `.lfrbuild-portal` marker, unlike Classic/Admin/Prism/CMS, and is released as a separate `dialect-theme` WAR (`modules/.releng/apps/frontend-theme/frontend-theme-dialect/artifact.properties`). It may not be in the default bundle, so its revie…
-   [uncertain] [line 94](topics/clay-in-dxp.md#L94) — The CMS theme's scope (which sites or apps use it) is not clear from code. Only an integration test references `cms_WAR_cmstheme`.
-   [outdated] [line 96](topics/clay-in-dxp.md#L96) — Clay CSS is no longer based on vendored Bootstrap 4.4.1, and there is no `bootstrap.scss` or `src/scss/bootstrap/`. Bootstrap files were removed in 3.150.0.
-   [outdated] [line 98](topics/clay-in-dxp.md#L98) — Modules do not need a `buildCSS { imports = [...] }` block in `build.gradle` to use Clay Sass. node-scripts adds `@clayui/css` include paths automatically.
-   [gap] [line 100](topics/clay-in-dxp.md#L100) — Theme CSS and Theme Spritemap client extensions can replace `clay.css`, `main.css` and the spritemap per layout. They are now a main way customers theme DXP, and no topic covers them.

## `topics/component-registry.md`

-   [outdated] [line 47](topics/component-registry.md#L47) — The old guideline implies that only `destroyOnNavigate` components are destroyed on SPA navigation. In master, `resetAllPortlets()` also destroys every portlet on the page, which tears down all portlet-scoped components. `<liferay-frontend:component>` defau…
-   [uncertain] [line 98](topics/component-registry.md#L98) — `destroyComponents` calls `destroyComponent` in a plain `forEach` with no `try/catch`, so a throwing disposer seems to stop the teardown of the remaining components. The code suggests this, but runtime impact was not verified.

## `topics/css-authoring.md`

-   [outdated] [line 152](topics/css-authoring.md#L152) — The guideline's media-query comments do not match Clay's mixins. It says `media-breakpoint-up(sm)` means `min-width: 768px` and `media-breakpoint-down(xs)` means `max-width: 768px`. In Clay 3.167.0, `up(sm)` is `min-width: 576px`, `down(sm)` is `max-width:…
-   [outdated] [line 154](topics/css-authoring.md#L154) — The guideline links Clay's mixins to the external `liferay/clay` GitHub repo. Clay is now developed inside liferay-portal, and the GitHub repo is a read-only mirror, so Clay CSS changes and their review happen in portal PRs.
-   [policy] [line 156](topics/css-authoring.md#L156) — The utilities-vs-custom-CSS policy is unclear. One guideline says to prefer utilities whenever possible. The other says to use them only in final, non-extendable work. Master uses `!important` utilities widely in app markup, and Clay 3 added non-`!important…
-   [policy] [line 158](topics/css-authoring.md#L158) — Who must approve a new shared CSS component (Lexicon/UX, the Clay team, Frontend Infra) is not checkable in code. Since the Clay merge into portal, the old "contact the Clay team" step may have changed.
-   [uncertain] [line 160](topics/css-authoring.md#L160) — `<aui:link hashedFile="<%= true %>">` resolves the hashed URL but never switches to the `_rtl` file. Unless something downstream (for example `DynamicCSSFilter`'s `_rtl` rewrite) applies to hashed `/o/` URLs, RTL users may get LTR CSS from these links. This…
-   [uncertain] [line 162](topics/css-authoring.md#L162) — `modules/apps/commerce/commerce-shipping-engine` (and possibly `commerce-tax-engine`) ships `css/main.scss` without a `package.json`, so with `buildCSS` disabled for apps that Sass appears never to be compiled or served. Confirm it is dead code rather than…
-   [gap] [line 164](topics/css-authoring.md#L164) — No topic yet covers the theme build (`node-scripts build:theme`, `_clay_variables.scss`/`_custom.scss` injection, theme `r2`/`@noflip`, style books and frontend tokens, dark mode in the admin theme). Theme PRs need their own checklist.

## `topics/css-custom-properties.md`

-   [uncertain] [line 70](topics/css-custom-properties.md#L70) — No style-book upgrade process for a CSS variable rename was found, so no in-repo precedent exists to point authors to. It is unclear whether the team prefers aliases or upgrade processes.
-   [outdated] [line 72](topics/css-custom-properties.md#L72) — Classic no longer ships `custom_properties/_custom_properties_variables.scss`. Only `_custom_properties_set.scss` remains, and the customizable list now lives in `frontend-token-definition.json`.
-   [outdated] [line 74](topics/css-custom-properties.md#L74) — Style book CSS variables are no longer experimental. They are stored customer data with upgrade processes, headless APIs (`headless-admin-site` `StyleBook` DTO) and export/import.
-   [policy] [line 76](topics/css-custom-properties.md#L76) — Whether token CSS variable names (`--brand-color-1`, `--primary`, `--spacer-3`, ...) are officially public API for customer fragments and CSS is a product decision that code cannot answer. This file treats them as public because saved data references them.
-   [gap] [line 78](topics/css-custom-properties.md#L78) — Dark/light mode (`LPD-57922`), the `cadmin` token set and high contrast are new, and this file only covers them from the custom property side. A dedicated topic on color schemes (how `data-color-scheme` is set and persisted, which themes support it, how to…

## `topics/dev-environment-and-debugging.md`

-   [outdated] [line 48](topics/dev-environment-and-debugging.md#L48) — The old minification architecture (a `JavaScriptMinifier` service ranked by OSGi, Google Closure as default, YUI as fallback, `StripFilter`/`ComboServlet`/`JSLoaderConfigServlet`/`JSBundleConfigServlet` calling `MinifierUtil.minifyJavaScript()`) is gone. On…
-   [outdated] [line 50](topics/dev-environment-and-debugging.md#L50) — "Turning off minification" with `minifier.enabled=false` and `javascript.log.enabled=false` no longer does what it says. Both are already the defaults, and neither affects JS minification, which is decided at build time by `NODE_ENV`.
-   [outdated] [line 52](topics/dev-environment-and-debugging.md#L52) — The old "turning off caching" list has drifted. `com.liferay.portal.servlet.filters.alloy.CSSFilter` and `com.liferay.portal.servlet.filters.cache.CacheFilter` do not exist in master. Master's own developer file keeps `javascript.fast.load=true`, where the…
-   [outdated] [line 54](topics/dev-environment-and-debugging.md#L54) — `deployFast` and `work.dir.override.enabled` were removed. The Gradle task was dropped in LPD-42696, and the property is listed as obsolete. There is no replacement in the old material.
-   [gap] [line 56](topics/dev-environment-and-debugging.md#L56) — The current fast iteration loop for frontend work (after `deployFast` was removed) is not documented in the old material. Possible candidates are `direct.servlet.context.reload=true` for JSPs, `node-scripts build:custom --serve` (an esbuild watch server on…
-   [outdated] [line 65](topics/dev-environment-and-debugging.md#L65) — Dev-only code is now removed by esbuild (`define` of `process.env.NODE_ENV` plus minifier dead-code elimination), not by `babel-plugin-transform-node-env-inline` + `babel-plugin-minify-dead-code-elimination` in liferay-npm-bundler. The pattern for authors i…
-   [policy] [line 126](topics/dev-environment-and-debugging.md#L126) — The team logging stance ("Log as little as possible. Recover gracefully (and preferably silently) from errors", with `warn`/`error` used sparingly and only for actual problems) is a team convention. Lint enforces only the `log` ban. Confirm it still holds.

## `topics/drag-and-drop.md`

-   [outdated] [line 29](topics/drag-and-drop.md#L29) — The backend import in the old snippet is wrong for the installed version. `react-dnd-html5-backend@11.1.1` has no default export; master uses `import {HTML5Backend} from 'react-dnd-html5-backend'` in 22 places.
-   [outdated] [line 31](topics/drag-and-drop.md#L31) — The old note that liferay-portal examples use the "Legacy Decorator API" is mostly outdated. Most code uses hooks now, and only segments-web, site-navigation-admin-web and portal-search-tuning-rankings-web keep decorators. The sample links point to old SHAs…
-   [policy] [line 33](topics/drag-and-drop.md#L33) — Whether react-dnd is still _the_ sanctioned choice for new DnD, given that it is pinned at a 2020 release (11.1.1) and upstream is at 16. Also, the instruction to "open an issue in liferay-frontend-projects" when react-dnd is lacking may no longer be the pr…
-   [policy] [line 35](topics/drag-and-drop.md#L35) — A keyboard or single-pointer alternative for every drag operation (WCAG 2.2 SC 2.1.1 and 2.5.7 Dragging Movements) is stated here as a review requirement. Lint and tests do not enforce it, and the old guidelines did not mention it.

## `topics/frontend-data-set/architecture.md`

-   [gap] [line 101](topics/frontend-data-set/architecture.md#L101) — Not described yet: context contributors, `FDSAPIURLResolver`, side and info panels, inline editing and adding, nested items, and the `FDS_EVENT` events as a public surface.

## `topics/frontend-data-set/data-set-kinds.md`

-   [gap] [line 59](topics/frontend-data-set/data-set-kinds.md#L59) — The `SystemFDSSerializer.isAvailable()` discrepancy (it answers for any name, not only `SystemFDSEntry` data sets) is confirmed by the team, but there is no ticket or decision yet on whether to fix the code or document the behavior.

## `topics/frontend-data-set/data-set-manager.md`

-   [gap] [line 27](topics/frontend-data-set/data-set-manager.md#L27) — The Data Set Manager is a placeholder: screens, mapping to `L_DATA_SET*` entries, permissions, export/import between environments, snapshots and user configurations, and Playwright coverage are still to write. The "why objects" rationale in that file is an inference to confirm.

## `topics/frontend-data-set/filters-search-sorting.md`

-   [gap] [line 70](topics/frontend-data-set/filters-search-sorting.md#L70) — Not described yet: snapshots and their sharing (`DataSetSnapshotSharingEntryInterpreter`), the user configuration lifecycle, and the full `FDSConnection` handshake and statuses.

## `topics/frontend-data-set/props-transformers.md`

-   [gap] [line 88](topics/frontend-data-set/props-transformers.md#L88) — Two props-transformer use cases have no Playwright guard: the custom view component (`CarouselView`) and a click on the empty sample's creation menu item. Until specs exist, ask for manual checks.

## `topics/frontend-data-set/views-and-renderers.md`

-   [gap] [line 66](topics/frontend-data-set/views-and-renderers.md#L66) — Not described yet: the schema builders (`FDSTableSchemaBuilder`, `FDSCardSchemaBuilder`), the view context contributors, and what each built-in view supports.

## `topics/global-event-bus.md`

-   [outdated] [line 88](topics/global-event-bus.md#L88) — The old guideline imports `ns` from `frontend-js-web`. Master does not export `ns` from the module; it exists only as `Liferay.Util.ns` (and `PortletBase#ns`).
-   [uncertain] [line 90](topics/global-event-bus.md#L90) — The old example fires a string (`Liferay.fire('my-custom-event', 'Hello!')`) and expects `data => alert(data)` to receive it. With `emitFacade: true` (set by `attribute-observable`), YUI passes the facade first, so the example most likely alerts an object.…
-   [policy] [line 92](topics/global-event-bus.md#L92) — There is no enforced naming convention for global events; camelCase, `prefix:camelCase` and kebab-case all appear in master. The old guideline's rule ("use `Liferay.Util.ns` … or an app prefix such as `commerce:`") needs human confirmation as the team rule,…
-   [gap] [line 94](topics/global-event-bus.md#L94) — There is no catalogue of the global events that count as public API (name, payload, firing module), and no plan for a non-AUI event bus if AUI core is ever removed. Reviewers cannot tell "internal" from "public" events today.

## `topics/glossary.md`

-   [outdated] [line 61](topics/glossary.md#L61) — "webpack bundle" was a core frontend term. Portal modules are now bundled by esbuild through `@liferay/node-scripts`, and webpack appears only in the Clay docs site and Gradle test fixtures.
-   [outdated] [line 63](topics/glossary.md#L63) — The old glossary listed _Liferay npm Bundler_ and _Liferay JS Toolkit_ as current products. Both are deprecated and unused in portal.
-   [outdated] [line 65](topics/glossary.md#L65) — The old glossary marked "JavaScript module" as both the umbrella term and a crossed-out synonym of _ES module_. This file keeps it as the umbrella term only.
-   [gap] [line 67](topics/glossary.md#L67) — Current frontend terms with no verified definition here yet: _import map_ (entries contributed via `JSImportMapsContributor` / `JSImportMapsEntryCET`), _frontend data set (FDS)_ (`modules/apps/frontend-data-set`), _Clay_ / _@clayui_ (vendored in `frontend-j…

## `topics/javascript-and-typescript.md`

-   [outdated] [line 28](topics/javascript-and-typescript.md#L28) — Browser target is no longer "modern browsers plus IE 11" with Babel stage-4 transforms. Master compiles with esbuild to `es2022` (`es2020` for the global Liferay bundle), and there is no IE 11 support.
-   [policy] [line 30](topics/javascript-and-typescript.md#L30) — Which browsers are officially supported is defined by the Liferay DXP Compatibility Matrix, outside the code. The code shows only the syntax target, and no runtime polyfilling policy is visible. Someone should confirm whether reviewers must check newer runt…
-   [outdated] [line 32](topics/javascript-and-typescript.md#L32) — The TypeScript build documentation link points to `@liferay/npm-scripts`, which portal no longer uses. The current implementation is `modules/frontend-sdk/node-scripts` (see its `AGENTS.md`). That `AGENTS.md` itself mentions commands such as `check:ci` and…
-   [uncertain] [line 34](topics/javascript-and-typescript.md#L34) — Version skew of `@liferay/js-api`: portal pins `0.10.0`, while the local checkout of this repo's `client-extensions/js-api/package.json` is at `0.9.1`. The local clone may simply be behind. Confirm where 0.10.0 was published from before reviewing a js-api b…
-   [gap] [line 36](topics/javascript-and-typescript.md#L36) — There is no written rule for when a module export or import-map entry becomes a supported public API for client extensions, as opposed to an implementation detail that happens to be reachable. `@liferay/js-api` is explicit, but plain module exports are not.

## `topics/jsp-javascript-integration.md`

-   [outdated] [line 37](topics/jsp-javascript-integration.md#L37) — The old guideline says inline `<aui:script>` code is "optimized" into "the final compressed JavaScript bundle" through the Aggregate Filter. In master, collected fragments are emitted as two inline `<script>` elements at the bottom of the page, with no aggr…
-   [outdated] [line 39](topics/jsp-javascript-integration.md#L39) — `require` is presented as the way to "use a modern ES module" from a JSP. In master it only emits AMD `Liferay.Loader.require`, and no JSP uses it. ESM is consumed through `<aui:script type="module">` + `FrontendESMUtil.buildURL`, or through `{X} from <bund…
-   [policy] [line 41](topics/jsp-javascript-integration.md#L41) — The old guideline said "avoid using AlloyUI JS components and tags, except for `aui:script`". Master still ships AUI (`frontend-js-aui-web`, about 195 `use=` attributes), so the push to avoid it in new code is a team convention, not something enforced.
-   [outdated] [line 51](topics/jsp-javascript-integration.md#L51) — The old guidelines pass a relative AMD path (`module="foo-bar/js/foo.js"`, `module="path/to/my/js/myComponent.js"`). Master uses only the ESM `{Symbol} from <bundle>` form, with the symbol re-exported from the bundle's `js/index.js`. The AMD path is still a…
-   [outdated] [line 63](topics/jsp-javascript-integration.md#L63) — The old guideline says `<liferay-frontend:component>` makes "`namespace` (or `portletNamespace`)" available. The tag injects only `namespace` and `spritemap`, and overwrites any `namespace` key in `context`. `portletNamespace` is what the React renderer inj…
-   [outdated] [line 70](topics/jsp-javascript-integration.md#L70) — The old rule was "ids are not namespaced, names are namespaced". In master that holds only as a contract for taglib attributes that reference other elements (`formId` vs `formName`). The AUI form and input taglibs namespace the rendered `id` too, and `aui:f…
-   [policy] [line 81](topics/jsp-javascript-integration.md#L81) — "No raw `<script>` in JSPs; use `<aui:script>`" holds in practice (one raw `<script>`, in a CKEditor XSS sample JSP), but no source-formatter check enforces it, so it needs confirmation as a team rule.
-   [gap] [line 83](topics/jsp-javascript-integration.md#L83) — None of the old guidelines cover CSP. This section was written from master code only. A dedicated CSP topic (policy configuration, `script-src-attr`, nonce handling for Client Extensions and FreeMarker) is still missing.
-   [uncertain] [line 103](topics/jsp-javascript-integration.md#L103) — The same-page collision follows from `_computeRawCode` concatenating all raw fragments into one script. The SPA redeclaration error is inferred from JS semantics: `runScriptsInElement` creates a new classic script with the same text in the same realm. It wa…

## `topics/layout-rendering-and-spa.md`

-   [outdated] [line 26](topics/layout-rendering-and-spa.md#L26) — Widget pages no longer go straight to a layout template (`.tpl`/`.ftl`) processed by `RuntimePageUtil`: they render a layout structure (master layout or default drop zone) through `liferay-layout:render-layout-structure`. Only the pop-up path still calls `R…
-   [gap] [line 28](topics/layout-rendering-and-spa.md#L28) — Fragment/content-page rendering (`render-fragment-layout`, layout structure items, how fragment JS/CSS reach the page) is not covered by any old guideline. It is owned by the layout team but has frontend-infra side effects (inline resources, SPA).
-   [outdated] [line 85](topics/layout-rendering-and-spa.md#L85) — Senna.js is no longer an external library (`liferay/senna.js`). It is vendored and maintained inside `frontend-js-spa-web` (`app/App.js` etc.), so Senna behavior changes are reviewed as normal portal code.
-   [outdated] [line 87](topics/layout-rendering-and-spa.md#L87) — The SPA globals `Liferay.SPA.navigationExceptionSelectors`, `Liferay.SPA.excludedPaths`, `Liferay.SPA.cacheExpirationTime` and the `spa.excluded.paths` property (`spa.properties`) no longer exist. Config is passed to `init(config)`, only `Liferay.SPA.app` i…
-   [uncertain] [line 89](topics/layout-rendering-and-spa.md#L89) — The portal property `javascript.single.page.application.enabled` is still documented in `portal.properties` and set in some test `portal-ext.properties`, but no production code reads `PropsValues.JAVASCRIPT_SINGLE_PAGE_APPLICATION_ENABLED`. SPA is switched…
-   [outdated] [line 91](topics/layout-rendering-and-spa.md#L91) — The portlet blacklist contains only deployed, active and ready non-SPA portlets, and it is cached per company on first use, never recomputed. Undeployed portlets are not added, and a non-SPA portlet deployed after the first page render is not blacklisted un…
-   [uncertain] [line 93](topics/layout-rendering-and-spa.md#L93) — `LiferayApp` clears the screen cache on `Liferay.on('io:complete')`, but nothing in master fires `io:complete` on the `Liferay` object. With the cache enabled, screens may be stale after `fetch`-based mutations unless the server sets `SINGLE_PAGE_APPLICATIO…

## `topics/linting-and-formatting.md`

-   [outdated] [line 69](topics/linting-and-formatting.md#L69) — Local `.eslintrc.js` files are honoured. node-scripts no longer forces a temporary config with `--config`, so module-level overrides work, and 39 exist.
-   [outdated] [line 71](topics/linting-and-formatting.md#L71) — Downgrading a rule to `warn` no longer keeps CI green, because any ESLint message fails `format --check`.
-   [outdated] [line 73](topics/linting-and-formatting.md#L73) — The toolchain is `@liferay/node-scripts` plus `@liferay/eslint-plugin` (`plugin:@liferay/portal`), both in-tree under `modules/frontend-sdk/`. `liferay-npm-scripts` and `eslint-config-liferay` (`extends: ['liferay']`, `liferay/react`) are gone, and React ru…
-   [gap] [line 75](topics/linting-and-formatting.md#L75) — `formatIgnoreFilePatterns.mjs` reports `ignores`/`ignorePatterns` in `.eslintrc.js` and `ignoreFiles` in `.stylelintrc.js`, but declares `const checksPassed = true` and never sets it to false. The check never fails CI.
-   [policy] [line 77](topics/linting-and-formatting.md#L77) — Who may regenerate `suppressed_errors.txt`, and under what conditions (e.g. only Frontend Infra, only to remove entries, only for React Compiler messages), is not written down beyond the file header.

## `topics/module-imports-and-exports.md`

-   [outdated] [line 83](topics/module-imports-and-exports.md#L83) — The bundler-v2 "imports" mechanism (`.npmbundlerrc` `config.imports`, `<provider>$<pkg>` namespacing, `>=` runtime version ranges, liferay-npm-bundler presets) no longer exists in portal. It was replaced by node-scripts `exports` plus build-time linking aga…
-   [outdated] [line 85](topics/module-imports-and-exports.md#L85) — The public entry point is declared in `node-scripts.config.js` `main` (full path), not only in `package.json`. TypeScript entries (`index.ts`) are allowed and common, the `package.json` `version` is kept in sync with `bnd.bnd` by source-formatter (`JSONPack…
-   [gap] [line 87](topics/module-imports-and-exports.md#L87) — Nothing enforces `package.json` `name` == `Web-ContextPath`, even though cross-module linking depends on it, and about 10 modules already mismatch. A preflight check, or a documented rule, is missing.
-   [outdated] [line 89](topics/module-imports-and-exports.md#L89) — `modules/frontend-sdk/node-scripts/AGENTS.md` (which other topics may quote) names commands and files that do not exist in master: `node-scripts generate:global-config`, `check:ci`, `util/preflight/*`, `checkGlobalNodeScriptsConfig.mjs`. The global config i…

## `topics/npm-packages-and-dependencies.md`

-   [policy] [line 61](topics/npm-packages-and-dependencies.md#L61) — OSS license approval for new npm dependencies (who approves, which licenses are allowed, whether a third-party notice file is generated for npm code in the product) could not be found in code.
-   [outdated] [line 63](topics/npm-packages-and-dependencies.md#L63) — Portal `devDependencies` policy changed. Module `package.json` files may not declare `devDependencies` at all (source-formatter), the root may only hold `@types/*` plus allowlisted tools, and test tooling comes from `@liferay/node-scripts`.
-   [outdated] [line 65](topics/npm-packages-and-dependencies.md#L65) — The non-scoped package-name lint moved from `@liferay/npm-scripts` (v44) into portal's in-tree `node-scripts`, with a frozen exception list of legacy names.
-   [uncertain] [line 67](topics/npm-packages-and-dependencies.md#L67) — The claim that all ~200 historical unscoped portal package names were registered on npm as placeholders (owned by the `liferay` user) cannot be checked from code. `ALLOWED_NAMED_SCOPE_EXCEPTIONS` lists the names still in use, and each should be confirmed as…
-   [policy] [line 69](topics/npm-packages-and-dependencies.md#L69) — The Dependabot policy ("do not merge; treat as a cue for a manual, batched update") applies to liferay-frontend-projects, which still runs Dependabot weekly. Portal has no Dependabot config. Whether security updates of portal npm deps follow a separate proc…
-   [policy] [line 71](topics/npm-packages-and-dependencies.md#L71) — 2FA on npm accounts and publishing only through the shared `liferay` org/team (never personal accounts) is still the expected practice. `liferay-js-publish` still prompts for an OTP, but enforcement (org-level 2FA requirement, npm automation tokens, provena…
-   [gap] [line 73](topics/npm-packages-and-dependencies.md#L73) — `@liferay/eslint-plugin`, `prettier-plugin`, `prettier-config` and `stylelint-plugin` now exist twice, in `liferay-frontend-projects/projects/*` and in `liferay-portal/modules/frontend-sdk/*`. Both copies claim the same npm name and version, and their conte…

## `topics/react-rendering.md`

-   [outdated] [line 49](topics/react-rendering.md#L49) — The old guideline says `ComponentDescriptor.dependencies` "is a reserved parameter… For now, it has no effect". In master each dependency becomes an ES import (`… from …`) or an AMD require of the rendered fragment, so it is loaded before `render()` runs. T…
-   [outdated] [line 51](topics/react-rendering.md#L51) — The old guideline says `module` must be a canonical AMD name with a version (`foo@1.3.2/js/Foo`), resolved with `NPMResolver`/`NPMResolverUtil`. In master the norm is `"{Symbol} from <bundle>"` (ESM, no version), and most `NPMResolverUtil` methods have been…
-   [outdated] [line 53](topics/react-rendering.md#L53) — The old guideline says all Clay tags are created through `ReactRenderer`. In master, Clay tags emit server-side markup, and only tags with a hydrated module name (some conditionally) mount React on top of it.
-   [policy] [line 106](topics/react-rendering.md#L106) — "Wrap each `<react:component>` in its own element" is derived from the placeholder-parent mounting in `render.es.js` and from usage in master (about 158 bare `<div>` wrappers). It is not documented or enforced anywhere. Confirm that this is the team rule.

## `topics/react.md`

-   [outdated] [line 41](topics/react.md#L41) — `useLiferayState` moved out of `frontend-js-react-web`. It is now `import {useLiferayState} from '@liferay/frontend-js-state-web/react'`, and `@liferay/frontend-js-react-web` no longer exports it.
-   [outdated] [line 43](topics/react.md#L43) — Immutability of global state values is enforced at runtime only in development builds. The old text implied that TypeScript enforcement is enough, which holds only at compile time.
-   [gap] [line 45](topics/react.md#L45) — `@liferay/portal/no-react-dom-render` only flags `ReactDOM.render`. Direct `createRoot()` calls bypass `render()` and are not linted. Six exist in `modules/apps` (e.g. `ai-hub-cell-js-components-web/.../WritingAssistant.tsx:254`, `site-initializer-cms/.../v…
-   [uncertain] [line 47](topics/react.md#L47) — Why `react-16`/`react-dom-16` are still exported through the import map, so any client extension can bind to them, and whether that is a supported contract or a migration leftover.

## `topics/requests.md`

-   [outdated] [line 91](topics/requests.md#L91) — The old guideline tells authors to pin `frontend-js-web` in `package.json` to the version in its `bnd.bnd` (`"4.0.0"`) and mentions an IE11 `fetch` polyfill. In master, all 219 consumers declare `"frontend-js-web": "*"` (the module is provided by the platfo…
-   [gap] [line 93](topics/requests.md#L93) — There is no portal-wide guidance or shared helper for headless calls from the UI: error shape (`{status, title}` problem JSON), `Accept-Language`, pagination, abort handling. Each app rolls its own (`object-js-components-web/.../utils/api.ts`, `headless-bui…
-   [policy] [line 95](topics/requests.md#L95) — Whether new `Liferay.Service`/JSONWS usage should be rejected outright in favor of headless is a team rule, not checkable in code; it needs human confirmation.

## `topics/resource-loading.md`

-   [outdated] [line 27](topics/resource-loading.md#L27) — `top_js.jspf#resources` is rendered inside `<head>` (via `top_head.jsp` including `top_js.jspf`), not at the top of `<body>`; a new key `top_head.jsp#consent_management_platform` precedes `#pre`.
-   [outdated] [line 43](topics/resource-loading.md#L43) — No bundle in master uses the `Liferay-JS-Resources-Top-Head*` headers any more; the core JS that used to come through them is now injected by dedicated `DynamicInclude`s with explicit rankings. The extender still works for external modules.
-   [outdated] [line 45](topics/resource-loading.md#L45) — Barebone vs. full list is not simply guest vs. authenticated: it also depends on SPA being disabled and on `javascript.barebone.enabled`.
-   [gap] [line 74](topics/resource-loading.md#L74) — Hashed files, `FrontendResourceFilter`, the per-web-context `/o/js/-/` URLs and `FrontendCachingConfiguration` were added after the old guidelines (2025 copyright) and are summarized here from code only. They deserve their own topic written by the owners (i…
-   [outdated] [line 87](topics/resource-loading.md#L87) — The "Cache Filter - Resource" no longer exists; there is no server-side response cache for static resources in `liferay-web.xml`.
-   [outdated] [line 89](topics/resource-loading.md#L89) — Runtime JS minification is gone: no `JavaScriptMinifier` implementation exists and `MinifierUtil` only has `minifyCss`, is `@Deprecated`, and is off by default (`minifier.enabled=false`). Minification happens at build time.
-   [outdated] [line 91](topics/resource-loading.md#L91) — Collecting non-inline `<aui:script>` blocks into one block at the end of the page is done by `ScriptTag` + `ScriptData` (flushed in `bottom.jsp`), not by the Aggregate Filter.
-   [uncertain] [line 93](topics/resource-loading.md#L93) — `browserCacheSignature` (named in this topic's brief) does not exist in master; resource versioning is done with `t=`, content hashes and ETags.
-   [uncertain] [line 160](topics/resource-loading.md#L160) — `PortalWebResourcesUtil.getPathLastModified` matches with `contextPath.startsWith(requestURI)`, which looks inverted for a full resource URI. So it almost always falls back to the default (theme timestamp). Confirm whether this is intended before relying on…

## `../frontend-infra-review/review-process.md` (review skill)

-   [policy] [line 77](../frontend-infra-review/review-process.md#L77) — The old process sent every Frontend Infra PR to the `liferay-frontend/liferay-portal` fork, with assignees, status labels ("awaiting response", "needs update", "forwarding", "approved"), a named list of collaborators, and a Confluence repo-sync page. Master…
-   [policy] [line 79](../frontend-infra-review/review-process.md#L79) — Old guidance on CI analysis ("no unique failures", "failures in common with upstream" before `ci:forward`, ask in `#d-quality-assurance`) cannot be checked in code. `ci:forward` and `ci:close` still exist, and the forward target for `liferay-portal` is `bri…
-   [gap] [line 81](../frontend-infra-review/review-process.md#L81) — The master PR template has no "test plan / manual verification" or "screenshots" section, which the old guidelines treated as mandatory. Either the frontend review should keep asking for it (as written above), or we accept `/test-plan` output as a replaceme…
-   [policy] [line 83](../frontend-infra-review/review-process.md#L83) — No release-phase rules ("stabilization", code freeze dates for quarterly releases) are encoded in master that this review could check. The "higher-risk phase" check above depends on reviewer judgment.

## `topics/rich-text-editors.md`

-   [outdated] [line 158](topics/rich-text-editors.md#L158) — The old guideline lists AlloyEditor, CKEditor 4 and TinyMCE as the supported editors, names `frontend-editor-ckeditor-web` as CKEditor 4 only with `Editor`/`InlineEditor` React components, and depends on `ckeditor4-react`. In master, TinyMCE is removed, CKE…
-   [outdated] [line 160](topics/rich-text-editors.md#L160) — The old guideline's `EditorRenderer` sample registers one component as `service = {Editor.class, EditorRenderer.class}`, and says config is aggregated in `InputEditorTag`. In master, `Editor` (kernel) is deprecated and implemented by separate components fro…
-   [policy] [line 162](topics/rich-text-editors.md#L162) — Whether reviewers should _reject_ any new CKEditor 4/AlloyEditor usage outside `LPD-11235` branches, and what the removal timeline for the flag is, needs human confirmation. The code only shows the flag is of type `deprecation`.
-   [gap] [line 164](topics/rich-text-editors.md#L164) — CKEditor 5 needs dedicated deep coverage that this topic lacks: Liferay plugin authoring (`js/ckeditor5/plugins/*`, item selector), `getDefaultEditorConfig` presets and toolbars, the GHS/`htmlSupport` and server-side sanitization policy, content migration f…
-   [uncertain] [line 166](topics/rich-text-editors.md#L166) — `FFBalloonEditorConfiguration.enable()` (default `false`, no UI) exists in `frontend-editor-ckeditor-web`. I did not establish what it gates or whether it is still in use.

## `topics/runtime-utilities.md`

-   [outdated] [line 126](topics/runtime-utilities.md#L126) — The old guideline points to `portal-web/docroot/html/common/themes/top_js.jspf` for `Liferay.Browser` and to `portal-kernel/.../BrowserSnifferUtil.java`. In master, `Liferay.Browser` is rendered by `LiferayGlobalObjectPreAUIDynamicInclude` in `frontend-js-w…
-   [outdated] [line 128](topics/runtime-utilities.md#L128) — The old AOP examples show listeners receiving a `target` argument, use backtick quotes in the import, and point to `FragmentsEditorDragDrop.es.js`. In master, listeners receive the intercepted method's original arguments (with `this` set to the host object)…
-   [uncertain] [line 130](topics/runtime-utilities.md#L130) — I could not confirm whether HTML that embeds the UA-derived `Liferay.Browser` can be served from a page or CDN cache to a different browser in supported deployments.
-   [gap] [line 132](topics/runtime-utilities.md#L132) — `main/index.d.ts` is hand-written and drifts from `main/index.js`: it declares `isReducedMotion`, which is not exported, and the export lists differ. No check keeps them aligned, so reviewers cannot trust the typings as the API list.

## `topics/session.md`

-   [outdated] [line 102](topics/session.md#L102) — The old guideline says session values are associated "with a user's session". In master they go to `PortalPreferences` by default, which is persisted per user for signed-in users. Only `{useHttpSession: true}` stores them in the HTTP session.
-   [uncertain] [line 104](topics/session.md#L104) — Code reading says `getSessionValue('neverSetKey')` resolves to `'get'`, because the request's `cmd` is used as the default value. This looks like a long-standing bug rather than intended behavior. Confirm it at runtime before citing it in a review, and cons…
-   [uncertain] [line 106](topics/session.md#L106) — `checkConsent` allows access when the `CONSENT_TYPE_*` cookie is absent. Whether that cookie is pre-set to `'false'` before the user decides depends on cookie banner configuration (explicit consent mode, which is itself marked deprecated). I did not verify…
-   [policy] [line 108](topics/session.md#L108) — Whether new first-party cookies or `localStorage` keys must be registered in the cookie inventory (`cookies-impl/.../03-object-entry.batch-engine-data.json`) is a process question that needs human confirmation. The existing `LFR_SESSION_STATE_userID` entry…

## `topics/taglibs.md`

-   [outdated] [line 170](topics/taglibs.md#L170) — The default label is not "an escaped value of name". It is the language key `TextFormatter.format(name, K)` (camelCase to dash-case), translated and not escaped.
-   [outdated] [line 172](topics/taglibs.md#L172) — For non-model inputs, `field` is not used to read the bean. The value is read from the bean property named `name`, and the request parameter overrides it. `field` matters only for `model` inputs (`liferay-ui:input-field`) and `timeZone`.
-   [outdated] [line 174](topics/taglibs.md#L174) — The text-type attribute rules do not apply the same way to `password`, `url` and `search`: those are not repopulated from the request or bean (`_TYPES` = color, email, number, range, tel, text, textarea). `form-control` is added by baseType, not by HTML type.
-   [outdated] [line 176](topics/taglibs.md#L176) — The toggle-switch markup changed to Clay 3 (`label.toggle-switch`, `toggle-switch-check-bar`, `toggle-switch-check`, no `aria-hidden` on the bar). `labelOn`/`labelOff` default to empty, not yes/no. A `required` toggle renders its own "required" text and ast…
-   [outdated] [line 178](topics/taglibs.md#L178) — `prefix`/`suffix` now emit Clay 3 input-group markup (`input-group-item`, `input-group-text`), not Bootstrap 3 `input-group-addon` spans. They are acceptable in new code.
-   [outdated] [line 180](topics/taglibs.md#L180) — Radio ids are not derived from `name`. Without an explicit `id` they are unique generated ids, and a radio without a label has no wrapper.
-   [outdated] [line 182](topics/taglibs.md#L182) — `timeZone` `nullable` is parsed with `GetterUtil.getBoolean`, so only true-like strings enable the blank option, not "any string".
-   [outdated] [line 184](topics/taglibs.md#L184) — `<aui:model-context>` supplies the default `bean`/`model`/`defaultLanguageId` for subsequent `<aui:input>`/`<aui:select>` tags (read from `pageContext`), not for `<aui:script>`.
-   [outdated] [line 186](topics/taglibs.md#L186) — `@clayui/*` packages are no longer provided or pinned by `frontend-taglib-clay`. They are exported by `frontend-js-clay-web`, and source-formatter syncs versions against `frontend-js-clay-web/package.json`. `frontend-taglib-clay` only ships the taglib, its…
-   [policy] [line 188](topics/taglibs.md#L188) — The Clay upgrade procedure (ncu on `@clayui/*`, `ant format-source-all`, `yarn` in `modules`, `yarn-deduplicate`) was not re-verified as current team practice. The source of truth is now `frontend-js-clay-web/package.json`, and `modules/yarn.lock` still exi…
-   [uncertain] [line 190](topics/taglibs.md#L190) — `liferay-aui.xml` marks `aui:a`, `aui:alert`, `aui:button` and `aui:button-row` as deprecated (7.4), but `liferay-aui.tld` does not. Source-formatter bans `aui:a`/`aui:alert` but not `aui:button`. It is unclear whether `aui:button` is officially discouraged…
-   [uncertain] [line 192](topics/taglibs.md#L192) — The AlloyUI FormValidator behavior (unknown rules ignored, non-required rules skipped on empty fields, ARIA attributes) was checked against upstream `alloy-ui` 3.1.0 source in the local yarn cache. Liferay ships the fork `3.1.0-deprecated.132`, which may di…
-   [gap] [line 194](topics/taglibs.md#L194) — There is no current guidance on when a JSP form should become a React form (`react:component`, `@clayui/form`, `frontend-js-components-web`) instead of `aui:form`/`aui:input`, or on the plan for AlloyUI-dependent `liferay-form` validation. Both the old guid…

## `topics/testing.md`

-   [outdated] [line 64](topics/testing.md#L64) — The test runner is now `node-scripts test` from `@liferay/node-scripts` (`modules/frontend-sdk/node-scripts`), and test libraries are bundled there. No portal module uses `liferay-npm-scripts`/`@liferay/npm-scripts`.
-   [outdated] [line 66](topics/testing.md#L66) — JUnit output now comes from the third-party `jest-junit` 17.0.0 configured in `getJestConfig.js`, not from `@liferay/jest-junit-reporter`, which is still published from liferay-frontend-projects but not used by portal.
-   [outdated] [line 68](topics/testing.md#L68) — The old rule required that `data-testid` "MUST be stripped" outside tests. Master has no stripping step, and about 80 production source files contain it. The master Jest rule only says to "try to avoid" it. This file follows master (discourage, do not block…
-   [policy] [line 70](topics/testing.md#L70) — The old ban on generating `describe()`/`it()` blocks in loops conflicts with current practice: 51 test files use `it.each`/`test.each`/`describe.each`. Confirm whether the reviewer should still discourage this (it hurts traceability of CI failures) or accep…
-   [gap] [line 72](topics/testing.md#L72) — `.claude/rules/jest-testing.md` only auto-loads for `modules/**/*-web/test/**`. Modules with Jest suites that are not `-web` (taglibs such as `frontend-taglib`, `layout-taglib`, `asset-taglib`; `analytics-client-js`, `commerce-frontend-js`, `fragment-impl`,…
-   [gap] [line 74](topics/testing.md#L74) — Playwright under `modules/test/playwright` is the growing functional test layer. It has specs for many frontend infra modules (`tests/frontend-js-web`, `frontend-taglib`, `frontend-taglib-clay`, `frontend-js-spa-web`, `frontend-data-set-web`, `frontend-edit…

## `topics/theme-bleeding.md`

-   [outdated] [line 77](topics/theme-bleeding.md#L77) — Admin controls on site pages are namespaced with `.cadmin` and get their own `clay_admin.css`. The old guideline's premise that they share global Clay CSS no longer holds for cadmin-scoped UI.
-   [uncertain] [line 79](topics/theme-bleeding.md#L79) — The old guideline said `[id^='fragment-']` excludes "fragment editor controls". The `fragment-` IDs still exist, but whether the current page editor's toppers and controls sit outside those wrappers was not verified (they are `cadmin`-marked, so they are pr…
-   [policy] [line 81](topics/theme-bleeding.md#L81) — Whether new portal-owned helper classes should keep the `lfr-` prefix (as in `lfr-product-menu-panel`, `lfr-add-panel`) is a convention no tool checks. Confirm it still holds.
-   [gap] [line 83](topics/theme-bleeding.md#L83) — There is no team guidance on the Clay `Provider` `theme` prop as a way to scope all portals of a React admin app to `cadmin`. DXP passes `className: 'cadmin'` per overlay today, which is easy to forget.

## `topics/urls.md`

-   [outdated] [line 55](topics/urls.md#L55) — No `URL` polyfill is served for IE11 any more; IE is not supported and the IE compatibility module is gone.
-   [policy] [line 57](topics/urls.md#L57) — The checklist below recommends that portlet/page URLs be generated on the server and passed to JS (rather than composed client-side from `ThemeDisplay` parts), and that client helpers only add parameters to such a base URL. This matches how the helpers are…
-   [gap] [line 59](topics/urls.md#L59) — Redirect-parameter safety (`PortalUtil.escapeRedirect`, the redirect allow-list configuration in `modules/apps/redirect` / `friendly-url`) and `doAsUserId`/`doAsGroupId` propagation are only touched on here. A security-oriented URL topic would help.
