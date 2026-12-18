---

allowed-tools: [Bash, Glob, Grep, Read]
description: Architectural knowledge of liferay-portal's frontend infrastructure. Explains how the Frontend Data Set (FDS), resource loading, SPA navigation, the JS and React runtime, taglibs, Clay, CSS and themes, the node-scripts build, npm dependencies, rich text editors and frontend testing work, why they are built that way, their extension points and their pitfalls. Use when a developer asks how one of these works, when designing or changing code in these areas, or when another skill (such as frontend-infra-review) needs this domain knowledge.
name: frontend-infra-knowledge

---

# Frontend Infra Knowledge

A knowledge base about how liferay-portal's frontend infrastructure works. It is written for people first: each topic describes a feature from an architectural point of view, its intent and main decisions, how it is meant to be used and extended, and what tends to go wrong. Every topic also ends with a *Review tips* section, which the `frontend-infra-review` skill uses during PR reviews.

The topics describe; the code is the reference. They name files and concepts, not line numbers, and they do not restate what the code shows.

## How to use it

1. **Find the topic.** Match the question, or the files being worked on, against the index below. A folder topic starts at its `README.md`, which has its own index. Read only what matches.
1. **Answer from the topic, then confirm in the code.** Topics can lag behind master. Open the files a topic names (in the liferay-portal checkout) before stating details as current fact, and say so when the code and the topic disagree.
1. **Treat flags as open questions.** Text marked `REVIEW-FLAG` has not been confirmed for current master. Present it as uncertain.
1. **Say when coverage is missing.** If the question falls into an area listed under *Coverage* as not covered, say that the knowledge base does not cover it yet.

Paths in the topics are relative to the liferay-portal root, unless they say otherwise.

## Topic index

| Topic | Read it for work or questions involving |
| --- | --- |
| `build-process.md` | Module `package.json` (scripts, deps), `modules/package.json`, `modules/node-scripts.config.js`, `modules/frontend-sdk/node-scripts/**`, `build.gradle` node config, `tsconfig.json`, themes' `build:theme`, any leftover `npmscripts.config.js` / `liferay-npm-bundler.config.js` / `.babelrc` (legacy, should not appear) |
| `dev-environment-and-debugging.md` | JS-related `portal.properties` / `portal-developer.properties`, `NODE_ENV` checks, JavaScript Loader / Frontend Caching settings, source maps, debug URL parameters |
| `module-imports-and-exports.md` | Cross-module JS imports (`@liferay/*-web`, `frontend-js-*`), `exports` config, import maps, AMD loader, `Liferay.Loader` |
| `npm-packages-and-dependencies.md` | New or upgraded third-party deps, `modules/yarn.lock`, new npm packages, publishing |
| `linting-and-formatting.md` | `.eslintrc*`, `eslint-disable`, `.prettierrc`, stylelint config, custom lint rules |
| `resource-loading.md` | Top-head resources, portlet header/footer JS/CSS properties, `liferay-util:html-top/bottom`, combo servlet, cache-busting, `ScriptData` |
| `layout-rendering-and-spa.md` | Theme/layout templates, `frontend-js-spa-web`, SPA lifecycle events, `data-senna-off`, portlet cleanup on navigation |
| `urls.md` | Client-side URL building, `PortletURL`, `ThemeDisplay` path getters, `p_auth`, friendly URLs |
| `jsp-javascript-integration.md` | `<aui:script>`, inline `<script>` in JSPs, `<portlet:namespace />`, CSP nonces, extracting JS from JSPs |
| `component-registry.md` | `Liferay.component*`, `Liferay.destroyComponent*`, `<liferay-frontend:component>` |
| `react-rendering.md` | `<react:component>`, `render()` from `frontend-js-react-web`, props passed from Java to React |
| `react.md` | React components, hooks, context, state management |
| `drag-and-drop.md` | DnD code (`react-dnd`, drag handlers), reorder UIs |
| `javascript-and-typescript.md` | `.ts`/`.tsx` files, `tsconfig`, public JS API options, browser support |
| `global-event-bus.md` | `Liferay.on`, `Liferay.fire`, `Liferay.detach`, `Liferay.once`, event names |
| `session.md` | `Liferay.Session`, session timeout, browser storage helpers |
| `requests.md` | `fetch` from `frontend-js-web`, headless calls, `Liferay.Util.fetch`, form data, CSRF |
| `runtime-utilities.md` | `Liferay.Browser`, debounce/throttle, AOP, other `Liferay.Util.*` helpers, ad-hoc reimplementations of them |
| `rich-text-editors.md` | `frontend-editor/*`, `liferay-editor:editor`, `EditorConfigContributor`, CKEditor/AlloyEditor config |
| `clay-in-dxp.md` | `@clayui/*` versions, `frontend-js-clay-web`, Clay icons/spritemap, Clay upgrades |
| `css-custom-properties.md` | `var(--…)` / custom property definitions, `frontend-token-definition.json`, style book tokens |
| `theme-bleeding.md` | Theme SCSS, admin/control-menu styles, `cadmin`, global selectors |
| `css-authoring.md` | `.scss`/`.css` in modules, new CSS components, utility classes, breakpoints, RTL |
| `taglibs.md` | `<aui:*>`, `<clay:*>`, `<liferay-ui:*>`, `<liferay-frontend:*>` usage or taglib implementation changes |
| `testing.md` | `__tests__`, `*.test.{js,ts,tsx}`, jest config, test utilities |
| `frontend-data-set/` (folder: start at its `README.md`) | `modules/apps/frontend-data-set/**`, `<frontend-data-set:*>` taglibs, `FrontendDataSet` imports, `SystemFDSEntry` / FDS views, filters, actions, sorts, props transformers of data sets, `L_DATA_SET*` objects, the FDS fragment, `FDSConnection`, `@liferay/js-api/data-set` |
| `glossary.md` | Read on demand when a term is unclear |

## Coverage

This first version is distilled from the old `guidelines/` folder of liferay-frontend-projects and checked against liferay-portal master as of November 2026. The list below is every topic known to be missing. When a question or a PR falls mostly into an unchecked area, say that coverage is limited, and still read the existing topics named under "Partly in", since they hold what is known so far.

To cover a topic: write `topics/<name>.md` (or a `topics/<name>/` folder, see *Maintaining this skill*), add its row to the topic index, tick the box below and add the file name after it, then resolve the `gap` flags listed under "Partly in" (remove them or point them at the new file).

### Planned

- [ ] **Convert the remaining topics to the descriptive format** (see *Topic format*). Done: `frontend-data-set/`. Pending: every other topic, which still uses the old review-oriented sections (*What the reviewer needs to know*, *Review checklist*) and cites code down to the line.

- [ ] **CKEditor 5 in depth**: Liferay plugin authoring (`js/ckeditor5/plugins/*`, item selector), `getDefaultEditorConfig` presets and toolbars, GHS/`htmlSupport` and server-side sanitization, content migration from CKEditor 4/BBCode/Creole, premium features and license key, upgrade procedure. Partly in: `rich-text-editors.md` (gap flag).
- [ ] **Client extensions framework**: the framework itself, not just individual extensions. A good candidate for a folder topic (`topics/client-extensions/`), with one aspect file per family of CET types. Covers `modules/apps/client-extension/*` (`client-extension-api`, `-service`, `-type-api`, `-type-impl`, `-web`), the CET type model (`CET.java` and one class per type: `GlobalJSCET`, `GlobalCSSCET`, `CustomElementCET`, `IFrameCET`, `ThemeCSSCET`, `ThemeSpritemapCET`, `ThemeFaviconCET`, `JSImportMapsEntryCET`, `EditorConfigContributorCET`, `FDSCellRendererCET`, `FDSFilterCET`, `FDSVisualizationModeCET`, `StaticContentCET`, …), how each type reaches the page, and the compatibility contract every type property creates for deployed customer extensions. Partly in: `resource-loading.md`, `clay-in-dxp.md` (gap flag on Theme CSS / Spritemap), `rich-text-editors.md`, `theme-bleeding.md`, `css-custom-properties.md`, `frontend-data-set/client-extensions.md` (the FDS CET types and `@liferay/js-api/data-set`).
- [ ] **portal-url-builder framework**: `modules/apps/portal-url-builder` (`AbsolutePortalURLBuilder`, `AbsolutePortalURLBuilderFactory` and the per-resource builders for ES modules, bundle and web-context scripts and stylesheets, combo requests, portlet dependencies, images, servlets), its CDN, cache (`t=`) and path-proxy awareness, `FrontendESMImpl`, and why server-side code should build resource URLs through it rather than concatenating paths. Partly in: `urls.md`, `resource-loading.md`, `build-process.md`, `css-authoring.md`, `review-process.md` of the frontend-infra-review skill (CODEOWNERS).
- [ ] **Frontend Data Set (FDS)**: folder topic `frontend-data-set/`, first draft. Covered so far: architecture and entry points, headless vs classic display, data set kinds, import policies, the fragment and its tokens, views and renderers, filters/search/sorting/pagination, actions and selection, the CX slice, and the cross-cutting review matrix. Still to write, each in the aspect file named (resolve that file's gap flag when done):
  - [ ] Context contributors, `FDSAPIURLResolver`, side and info panels, inline editing and adding, nested items, `FDS_EVENT` events as a public surface. In `frontend-data-set/architecture.md`.
  - [ ] Schema builders (`FDSTableSchemaBuilder`, `FDSCardSchemaBuilder`), view context contributors, and what each built-in view supports. In `frontend-data-set/views-and-renderers.md`.
  - [ ] Snapshots and their sharing, the user configuration lifecycle, the full `FDSConnection` handshake. In `frontend-data-set/filters-search-sorting.md`.
  - [ ] Decision on the `SystemFDSSerializer.isAvailable()` discrepancy (ticket to link). In `frontend-data-set/data-set-kinds.md`.
- [x] **FDS internal props-transformer contracts**: `frontend-data-set/props-transformers.md` catalogues the 17 use cases from the samples in `frontend-data-set-sample-web` (`AdvancedPropsTransformer.ts` and the others), with their input and output props, callback signatures, consuming code, exported types and Playwright guards, and makes an unannounced break blocking. Open: two use cases without a Playwright guard (gap flag in that file). Add a row there whenever a PR adds a transformer capability.
- [ ] **Data Set Manager**: admin-defined data sets and how they relate to FDS: screens, mapping to `L_DATA_SET*` entries, permissions, export/import between environments, snapshots and user configurations, Playwright coverage. Partly in: `frontend-data-set/data-set-manager.md` (placeholder with gap flag), `frontend-data-set/importing.md`, `frontend-data-set/data-set-kinds.md`.
- [ ] **Frontend caching**: hashed files (`name.(hash).ext`), `HashedFilesRegistry`, `FrontendResourceFilter`, per-web-context `/o/js/-/` URLs, `FrontendCachingConfiguration` strategies, `t=` and ETags, CDN, and how they interact with import maps and SPA. Partly in: `resource-loading.md` (gap flag), `dev-environment-and-debugging.md`.
- [ ] **`@liferay/node-scripts` build internals**: `exports`/`submodules`/`symbols`, the generated `modules/node-scripts.config.js`, the linker plugin, import and AMD bridges, `build:custom`, CSS/SCSS exports, bundle reports, generated tsconfig and the repo-wide `tsc` check. Partly in: `build-process.md` (gap flag), `module-imports-and-exports.md`, `javascript-and-typescript.md`.
- [ ] **Playwright**: `modules/test/playwright`, existing frontend infra specs (`tests/frontend-*`), what to test in Playwright rather than Jest (taglibs, the `Liferay` global, SPA, loader), `featureFlagsTest`. Complements master's `.claude/rules/playwright.md`. Partly in: `testing.md` (gap flag).

### Found while writing the first version

- [ ] **Theme build and theming**: `node-scripts build:theme`, `_clay_variables.scss`/`_custom.scss` injection, theme RTL and `@noflip`, the theme inventory (Classic, Dialect, Prism, Admin, CMS, styled/unstyled), style books and frontend tokens from the theme side, and the Clay `Provider` `theme` prop for scoping React overlays to `cadmin`. Partly in: `css-authoring.md` (gap flag), `clay-in-dxp.md`, `css-custom-properties.md`, `theme-bleeding.md` (gap flag).
- [ ] **Color schemes and accessibility modes**: dark/light mode (`LPD-57922`), `data-color-scheme` handling and persistence, high contrast, the `cadmin` token set, and how to test them. Partly in: `css-custom-properties.md` (gap flag).
- [ ] **External theme and JS tooling**: `projects/js-themes-toolkit` and js-toolkit as customers still use them in Workspace, and what portal changes can break them. Partly in: `build-process.md`.
- [ ] **Content Security Policy**: policy configuration, nonces in taglibs, `script-src-attr`, raw `<script>` from `DynamicInclude`s, `<aui:style>` and inline styles, nonce handling for client extensions and FreeMarker. Partly in: `jsp-javascript-integration.md` (gap flag), `css-authoring.md`.
- [ ] **AMD loader deprecation and AlloyUI removal**: feature flag `LPD-48372`, JavaScript Loader settings, migration from AMD and `aui:script use` to ES modules, `frontend-js-aui-web` and `AUIConfiguration`, AUI-dependent pieces that still need a replacement (`liferay-form` validation, the event bus). Partly in: `dev-environment-and-debugging.md`, `jsp-javascript-integration.md`, `global-event-bus.md`, `taglibs.md`.
- [ ] **JSP forms vs React forms**: when a JSP form should become React (`react:component`, `@clayui/form`, `frontend-js-components-web`) instead of `aui:form`/`aui:input`, and the plan for `liferay-form` validation. Partly in: `taglibs.md` (gap flag).
- [ ] **SPA engine internals**: the vendored Senna in `frontend-js-spa-web`, surfaces, `data-senna-track`, routes, caching, events, `SPAConfiguration`. Partly in: `layout-rendering-and-spa.md` (gap flag).
- [ ] **Fragment and content page rendering**: `render-fragment-layout`, layout structure items, how fragment JS/CSS reach the page, SPA side effects. Owned by the layout team. Partly in: `layout-rendering-and-spa.md` (gap flag).
- [ ] **Public JS API contract**: when a module export, `/api` submodule or import map entry becomes a supported API for client extensions, `@liferay/js-api`, and how to deprecate. Partly in: `javascript-and-typescript.md` (gap flag), `module-imports-and-exports.md`, `frontend-data-set/client-extensions.md`.
- [ ] **ES modules from JSP and Java**: import maps (`JSImportMapsContributor`), `FrontendESMUtil`, the `{X} from <web-context>` syntax as a contract. Partly in: `module-imports-and-exports.md`, `jsp-javascript-integration.md`, `react-rendering.md`.
- [ ] **Global events catalogue**: the `Liferay.on`/`fire` events that count as public API (name, payload, firing module). Partly in: `global-event-bus.md` (gap flag).
- [ ] **Calling headless APIs from portal UI**: problem JSON errors, `Accept-Language`, pagination, abort, and whether a shared helper should exist. Partly in: `requests.md` (gap flag).
- [ ] **URL and redirect security**: `PortalUtil.escapeRedirect`, the redirect allow-list, `doAsUserId`/`doAsGroupId` propagation. Partly in: `urls.md` (gap flag).
- [ ] **Frontend accessibility**: keyboard alternatives (for example to drag and drop), live announcers, reduced motion through `render()`, a11y of taglib output, `jest-axe`. Partly in: `drag-and-drop.md`, `react.md`, `taglibs.md`, `testing.md`.
- [ ] **Browser storage and cookie consent**: registering new cookies and storage keys in the cookie inventory, consent-aware wrappers. Partly in: `session.md`.
- [ ] **Fast frontend dev loop**: the recommended iteration workflow now that `deployFast` is gone (`direct.servlet.context.reload`, `build:custom --serve`, and so on). Partly in: `dev-environment-and-debugging.md` (gap flag).
- [ ] **RTL CSS serving**: `frontend-css-rtl-servlet` and how `_rtl` files are picked at runtime. Partly in: `css-authoring.md`.
- [ ] **Glossary terms**: import map, FDS, Clay, frontend token, Senna/SPA, top head. Fill in as the topics above land. Partly in: `glossary.md` (gap flag); FDS terms are in `frontend-data-set/README.md` (link them from the glossary rather than repeating them).

Gap flags that point to code or tooling issues rather than missing knowledge stay in the topics and `REVIEW-FLAGS.md`, not here. Examples: lint holes, typings drift, the Jest rule's scope, duplicated `@liferay/*` lint packages, the PR template.

## Topic format

Each topic, or each file of a folder topic, has these parts:

- **Title** and a `Sources` comment.
- **Applies to:** the code areas, modules, taglibs, APIs and concepts it covers. Skills use this line to route; keep it at the level of modules, folders and architectural names.
- **How it works:** the architecture: the parts and how they relate, the intent, the main decisions and why they were made, and the contracts other code relies on. Name concrete examples at file level (`FrontendDataSet.tsx`, `AdvancedPropsTransformer.ts`) when they help. Do not cite line numbers or restate logic the code already shows; describe the mechanism (for example, "a built-in click handler runs the action's target, then calls the handlers a props transformer supplied") rather than its implementation.
- **Use cases and how-tos:** the standard way to do the common things.
- **Pitfalls and side effects:** non-obvious consequences of changes.
- **Review tips:** what a reviewer checks in this area, and what to ask the author.
- **Not carried over** (older topics only): what was dropped from the old guidelines, and why.

## Maintaining this skill

- **Flags.** Mark unconfirmed statements as `> **⚠️ REVIEW-FLAG [outdated|uncertain|policy|gap]:** …`, with evidence at file level, and resolve them by verifying against master. `grep -rn REVIEW-FLAG topics` lists the open ones. `REVIEW-FLAGS.md` indexes them for human review.
- **Folder topics.** When a topic outgrows one file, turn it into a folder `topics/<name>/`, as `frontend-data-set/` does:
  - `README.md` is the entry point. It holds an overview (a Mermaid diagram if useful), the key design decisions, the terms, a *Which file answers what* table, and the list of open flags in the folder.
  - An optional `review-checklist.md` holds only the cross-cutting review checks and links to the aspect files.
  - Each aspect file uses the topic format above, with its own **Applies to** line.
  - Explain each concept in one file and link to it from the others with relative links; do not repeat it.
  - The index above keeps one row for the whole folder.
- **New topics.** When you add a topic or aspect file, add its row to the index (or to the folder README's table) and tick it under *Coverage*. When you find a new missing area, add it to *Coverage*.
- **Installing.** Both skills live side by side in `.claude/skills/` of liferay-frontend-projects. To use them from a liferay-portal session, link both folders into `~/.claude/skills/`. `frontend-infra-review` finds this skill as its sibling folder.
