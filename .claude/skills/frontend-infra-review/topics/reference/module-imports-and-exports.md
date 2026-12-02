# Module imports and exports

Reference for `module-imports-and-exports.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/bundler_imports.md, guidelines/dxp/exporting.md, guidelines/general/imports.md -->

## What the reviewer needs to know

### The build links modules, the browser loads ES modules

- Portal JS is built per OSGi module by `@liferay/node-scripts` (`modules/frontend-sdk/node-scripts`, `"build": "node-scripts build"`) with esbuild, as **ES modules**. The old liferay-npm-bundler / AMD pipeline is gone from portal modules. There are 315 `node-scripts.config.js` files, no `liferay-npm-bundler.config.js` or `npmscripts.config.js`, and `.npmbundlerrc` only appears in Gradle workspace plugin test fixtures (`git ls-files '*.npmbundlerrc'`).
- Each module produces one ESM bundle per entry point (`main` → `__liferay__/index.js`, each submodule → `__liferay__/<name>.js`). Each third-party package the module exports gets its own `__liferay__/exports/<flat-name>.js` (`util/esbuild/util/getURL.mjs`). Code splitting is off, so every entry point is self-contained (`util/esbuild/bundleJavaScriptMain.mjs`).
- **Cross-module imports are resolved at build time, not at runtime.** `util/esbuild/plugins/getLinkerPlugin.mjs:99-201` looks the import specifier up in the generated global map `modules/node-scripts.config.js`:
  - `'<pkg-name>'` of another module → external URL `../../<web-context>/__liferay__/index.js`.
  - `'<pkg-name>/<submodule>'` → external URL `…/__liferay__/<submodule>.js`.
  - a third-party package that some module lists in `exports` → an import bridge re-exporting `…/<provider-context>/__liferay__/exports/<pkg>.js`.
  - `*.css` that a provider exports → a CSS loader module.
  - anything else → **bundled into the importing module** (normal esbuild resolution).
- The global map is generated from every module's `node-scripts.config.js` (`util/createGlobalConfig.mjs`). Every buildable module (one that has a `node-scripts.config.js`) appears in it under its `package.json` `name`, with its `exports` and `./<submodule>` entries. **Any module with a `main` can be imported by other modules through its package name.** Running `node-scripts format` from `modules/` rewrites the file whenever a `node-scripts.config.js` changes (`util/format/formatters/formatGlobalNodeScriptsConfig.mjs`), and `checkFormat` fails if it is stale.
- The URL is computed from the package name, not from `bnd.bnd`: `@liferay/` is stripped and the rest is used as the web context path (`util/configuration/getGlobalImports.mjs:58`). The comment there admits nothing enforces that the two match.
- **Import maps** (`frontend-js-importmaps-extender`, which prints `<script type="importmap">` at `top_head.jsp#pre`, `JSImportMapsExtenderTopHeadDynamicInclude.java:55`) are for code that is **not** built by node-scripts: client extensions, fragments, and inline module scripts. Contributors are `JSImportMapsContributor` / `DynamicJSImportMapsContributor` services. Examples: `FrontendJSReactWebDynamicJSImportMapsContributor` (react, react-dom…), `FrontendJSDependenciesWebDynamicJSImportMapsContributor` (`@liferay/frontend-js-api`), `FDSDynamicJSImportMapsContributor` (`@liferay/frontend-data-set-web/api`), `ClientExtensionJSImportMapsContributor`. Every import-map entry is a public contract with code Liferay does not control.
- **AMD is legacy compatibility only.** For each module with a `main` or `exports`, node-scripts still writes AMD bridges (`util/amd/writeMainBridge.mjs:42` `Liferay.Loader.define("<name>@<version>/index", …)` re-exporting the ESM), a `manifest.json` and a `package.json`, so `frontend-js-loader-modules-extender` can serve `Liferay.Loader.require('<name>@<version>/index')`. Portal itself barely uses it (2 calls: `frontend-js-web/.../liferay/lazy_load.js:47`, `.../utils/client_extensions/loadModule.ts:50`). No JSP uses `<aui:script require=…>` any more.
- **From JSP/Java**, ES modules are referenced as `module="{Symbol} from <web-context>[/<submodule>]"` in `<react:component>` / `<liferay-frontend:component>` (hundreds of JSPs; none still uses a bare AMD module name), or with explicit URLs `FrontendESMUtil.buildURL(themeDisplay, "<web-context>", "<submodule>")` in `<aui:script type="module">`. The part after `from` is the **web context path** (bnd `Web-ContextPath` without the slash), not the npm name: `ESImportUtil._getURL` (`frontend-js-loader-modules-extender-api/.../esm/ESImportUtil.java:83`) splits on the first `/` and builds `/o/<context>/__liferay__/<path>.js`.

### What makes a module importable (its public API)

`node-scripts.config.js` (the old `package.json`-only model is outdated):

```js
module.exports = {
	main: './src/main/resources/META-INF/resources/index.ts', // public entry, named exports only
	submodules: {                                              // optional extra public entry points
		api: './src/main/resources/META-INF/resources/js/api/api.ts',
	},
	exports: ['some-npm-package', 'some-npm-package/sub/path', 'pkg/dist/x.css'], // re-share 3rd-party pkgs
	symbols: {'some-npm-package': ['default', 'foo']}, // override inferred export names (only for own `exports`)
	typescript: {main: './src/main/resources/META-INF/resources/index.d.ts'},   // types entry if different
};
```

- `main` and submodule paths must be under `./src/main/resources/META-INF/resources/` (or end in `/src/index.ts`), or the build throws (`util/configuration/getProjectEntryPoints.mjs:75`).
- `package.json` `main` (relative to `META-INF/resources`) must point to an existing file that has no `export default` (`util/format/formatters/formatPackageJSONFiles.mjs:161`, "use named exports only"). `@liferay/portal/no-default-export-from-frontend-js-web` enforces the same idea for consumers of `frontend-js-web`.
- `symbols` may only name packages the module itself `exports` (`util/createGlobalConfig.mjs:34`). Overrides are exhaustive (see the comment block in `modules/node-scripts.config.js`).
- **`api` submodule convention**: a submodule named `api` must live at `…/resources/js/api/api.{js,ts}` (`formatAPISubmodules.mjs`). Files there may not import relative paths outside `js/api/` (`@liferay/portal/no-api-submodule-import`, enabled in `plugin:@liferay/portal`). Static import-map entries contributed from Java must be named `…/api` and point to `__liferay__/api.js` or `__liferay__/exports/…` (source-formatter `JavaJSImportMapsContributorCheck.java:55`). Current `api` submodules: `@liferay/fragment-impl`, `@liferay/frontend-data-set-web`, `dynamic-data-mapping-form-field-type`.
- Deep imports into another module are blocked by `@liferay/portal/no-cross-module-deep-import` (`modules/.eslintrc.js:81`, configured with the global map). Importing `'<module>/<x>'` fails unless `<x>` is a declared submodule or export.
- Third-party packages are shared by one **provider** module listing them in `exports`. Main providers: `frontend-js-dependencies-web` (generic libraries, `@liferay/js-api`), `@liferay/frontend-js-react-web` (React family, formik, classnames, prop-types), `@liferay/frontend-js-clay-web` (`@clayui/*`, Clay CSS), `frontend-editor-ckeditor-web` (CKEditor 5, CodeMirror 6), `frontend-js-recharts`, `@liferay/frontend-js-codemirror-web`.

## Use cases and how-tos

- **Consume another module's API**: add `"<pkg-name>": "*"` to `dependencies` in your `package.json` (source-formatter forces `*` for internal modules, `JSONPackageJSONDependencyVersionCheck.java:170`). Then `import {x} from '<pkg-name>'` or `'<pkg-name>/<submodule>'`.
- **Expose a function to other modules**: export it (named) from `main`, or from a submodule declared in `submodules`. For something client extensions should use, create the `api` submodule at `js/api/api.ts` and, if needed, an import-map contributor named `<pkg>/api`.
- **Use a shared third-party library**: declare it in your `package.json` `dependencies` at exactly the provider's version and import it normally. The build links it to the provider. See `npm-packages-and-dependencies.md` for adding a library nobody provides yet.
- **Reference a module from JSP**: `<react:component module="{MyComponent} from my-module-web" props="<%= … %>" />`, or in `<aui:script type="module">` use `import {x} from '<%= FrontendESMUtil.buildURL(themeDisplay, "my-module-web", "submodule") %>';`.
- **Diagnose a runtime "does not provide an export named X"** for a linked third-party package: check `symbols` overrides in the provider's `node-scripts.config.js`. Inferred symbols come from requiring the package in Node, which can differ from its browser build.

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [outdated]:** The bundler-v2 "imports" mechanism (`.npmbundlerrc` `config.imports`, `<provider>$<pkg>` namespacing, `>=` runtime version ranges, liferay-npm-bundler presets) no longer exists in portal. It was replaced by node-scripts `exports` plus build-time linking against `modules/node-scripts.config.js`, with exact versions. Evidence: `git ls-files '*.npmbundlerrc'` (only `modules/sdk/gradle-plugins-workspace/src/gradleTest/...`), `modules/frontend-sdk/node-scripts/util/esbuild/plugins/getLinkerPlugin.mjs`. Old guideline said: "If you want to use `react` from `frontend-js-react-web` just say so in your `.npmbundlerrc` file" (`guidelines/dxp/bundler_imports.md`).
> **⚠️ REVIEW-FLAG [outdated]:** The public entry point is declared in `node-scripts.config.js` `main` (full path), not only in `package.json`. TypeScript entries (`index.ts`) are allowed and common, the `package.json` `version` is kept in sync with `bnd.bnd` by source-formatter (`JSONPackageJSONBNDVersionCheck`), and new module names must be `@liferay/`-scoped. Evidence: `modules/apps/frontend-js/frontend-js-react-web/node-scripts.config.js` (`main: '…/js/index.ts'`), `formatPackageJSONFiles.mjs:86`. Old guideline said: "You want the value of the `main` field to be `index.js`… you must use `index.js` and not `index.es.js`" (`guidelines/dxp/exporting.md`).
> **⚠️ REVIEW-FLAG [gap]:** Nothing enforces `package.json` `name` == `Web-ContextPath`, even though cross-module linking depends on it, and about 10 modules already mismatch. A preflight check, or a documented rule, is missing. Evidence: comment in `modules/frontend-sdk/node-scripts/util/configuration/getGlobalImports.mjs:58`. A loop over `node-scripts.config.js` dirs comparing names found e.g. `apps/site/site-memberships-web pkg=site-membership-web`. Old guideline said: "Make sure to change the `name` so that it matches the name of the OSGi module" (`guidelines/dxp/exporting.md`).
> **⚠️ REVIEW-FLAG [outdated]:** `modules/frontend-sdk/node-scripts/AGENTS.md` (which other topics may quote) names commands and files that do not exist in master: `node-scripts generate:global-config`, `check:ci`, `util/preflight/*`, `checkGlobalNodeScriptsConfig.mjs`. The global config is regenerated by `node-scripts format` in `modules/`. Evidence: `modules/frontend-sdk/node-scripts/bin.js` (commands: build, build:custom, build:theme, format, format:file, gitmerge:*, report:*, setup, test), `util/format/formatPortal.mjs`. Old guideline said: nothing (new doc drift).

## Not carried over

- Import sorting, grouping, blank-line and `require()` placement rules (`guidelines/general/imports.md`: Sorting, Grouping, Other lints, `require()` vs `import`): code shape, enforced by `@liferay/sort-imports`, `@liferay/group-imports`, `@liferay/imports-first`, `@liferay/no-duplicate-imports`, `@liferay/destructure-requires`, `@liferay/no-absolute-import`, `@liferay/no-dynamic-require`, `@liferay/no-require-and-call` in `modules/frontend-sdk/eslint-plugin/rules/general/`. The only functional point kept: side-effect-only imports (`import './x.scss'`) form a barrier the sorter will not reorder across, and `@liferay/portal/no-loader-import-specifier` requires SCSS to be imported for side effects only.
- Bundler v2 versioning strategies (same / different / omitted version in `package.json` vs `.npmbundlerrc`), the `billboard.js` / `frontend-taglib-clay` Slack Q&A, nested `.npmbundlerrc` semantics, `liferay-npm-bundler-preset-liferay-dev` default imports: obsolete with the removal of the bundler from portal (evidence above).
- `scripts` block example with `liferay-npm-scripts build/check/fix` (`guidelines/dxp/exporting.md`): obsolete. Scripts are now `node-scripts build`, `node-scripts format --check`, `node-scripts format`, enforced by source-formatter `JSONPackageJSONCheck`.
- Links to `liferay-frontend-guidelines` / `liferay-npm-tools` repos: dead or moved.
