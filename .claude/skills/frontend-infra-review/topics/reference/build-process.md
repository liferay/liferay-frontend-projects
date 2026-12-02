# Frontend build process and dependency management

Reference for `build-process.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/build_process.md, guidelines/dxp/dev_dependencies.md, guidelines/dxp/javascript_minification.md (build-time minification part), guidelines/dxp/environment.md (NODE_ENV / build.properties part) -->

## What the reviewer needs to know

### The toolchain in master

- Portal modules are built by **`@liferay/node-scripts`**, which lives in the portal repo at `modules/frontend-sdk/node-scripts` (moved there in `ca8da074a5725`, LPD-79497, Feb 2026). It is a yarn workspace package, so it versions with the portal. Entry point: `modules/frontend-sdk/node-scripts/bin.js`. Commands: `build`, `build:custom`, `build:theme`, `format`, `format:file`, `test`, `setup`, `report:*`, `gitmerge:*`.
- Count of module `build` scripts in master: 287 `node-scripts build`, 7 `node-scripts build:theme`, 4 `node-scripts build:custom`, 2 that chain both (`frontend-js-web`, …). The 41 vendored Clay packages under `frontend-js-clay-web/clay/clay-*` use their own `build:cjs && build:esm`.
- **`liferay-npm-scripts` / `@liferay/npm-scripts` and `liferay-npm-bundler` are not used by any portal module.** They appear only in `modules/sdk/gradle-plugins-workspace/src/gradleTest/**` fixtures (external Workspace projects). `@liferay/npm-scripts` is not in `modules/yarn.lock`. `projects/npm-tools/packages/npm-scripts` in liferay-frontend-projects is no longer what portal consumes.
- Other in-tree tooling in the same workspace: `modules/frontend-sdk/eslint-plugin` (`@liferay/eslint-plugin` 1.9.1), `prettier-config`, `prettier-plugin`, `stylelint-plugin`.
- Runtimes: Node `20.20.2`, npm `10.8.2` (`modules/sdk/gradle-plugins/src/main/java/com/liferay/gradle/plugins/NodeDefaultsPlugin.java:186-188`), Yarn classic `1.22.22` with workspaces declared in `modules/package.json` and an offline mirror (`modules/.yarnrc`: `yarn-offline-mirror "./node_modules_cache"`).
- `modules/frontend-sdk/node-scripts/AGENTS.md` is master's own design note for the tool. It is useful but partly stale (see flag below).

> **⚠️ REVIEW-FLAG [outdated]:** The whole liferay-npm-scripts pipeline (Soy → Babel → webpack → liferay-npm-bundler → liferay-npm-bridge-generator, `npmscripts.config.js`, `.npmbridgerc`) is gone. Master builds with esbuild through `node-scripts build`. Evidence: `modules/frontend-sdk/node-scripts/bundle/index.mjs`; `git ls-files '*/npmscripts.config.js' '*/.npmbridgerc'` returns 0; Soy has no build step any more (only a leftover `"errors during Soy compilation"` check at `modules/sdk/gradle-plugins-node/src/main/java/com/liferay/gradle/plugins/node/NodePlugin.java:353`). Old guideline said: "When running `liferay-npm-scripts build` it executes other tools in a sequence … Soy … Babel … webpack … liferay-npm-bundler" (`guidelines/dxp/build_process.md`).

### How Gradle drives the build

- The `com.liferay.node` Gradle plugin adds `packageRunBuild`, which runs the `build` script of `package.json` (`NodePlugin.java:329-376`). If the script starts with `node-scripts`, Gradle first copies **the whole** `src/main/resources/META-INF/resources` into `build/node/packageRunBuild/resources` and then lets the build write its output there. `processResources` then merges that folder into the JAR (`NodePlugin.java:698-800`). So every non-entry file (legacy JS, JSP, images, and also the `.ts`/`.tsx` sources) ships as-is, next to the bundles.
- `modules/build.gradle:272-288` adds the module's `node-scripts.config.js`, the global `modules/node-scripts.config.js`, and (for modules with `.scss`) the Clay SCSS sources as `packageRunBuild` inputs. Changing the global config therefore invalidates every JS build. Master's `/pr-check` (`.claude/skills/pr-check/validations/portal/per-module-compile.md:63-71`) already widens the deploy set for this.
- `NODE_ENV` comes from the `nodejs.node.env` property (`NodeDefaultsPlugin.java:104-109` sets the env var whenever the property is non-empty). `build.properties:597` sets `nodejs.node.env=production`, and `build.properties:590` sets `nodejs.ci.node.env=production` for Jenkins (`LiferayCIPlugin.java:202-206`). Ant copies `nodejs.*` into `.gradle/gradle.properties` at `setup-sdk` time (`build-common.xml:2172,2235`). The task's environment is a Gradle `@Input` (`ExecuteNodeTask.java:114-117`), so changing `-Pnodejs.node.env` re-runs `packageRunBuild`.
- The `yarnInstall` at the root owns installs. A normal `deploy` never installs a newly added npm dependency, and `nodejs.yarn.install.frozen.lockfile=true` (`build.properties`) makes CI reject a `package.json` change without a matching `modules/yarn.lock` change. `/pr-check` checks the lockfile already (`per-module-compile.md:92-104`).

> **⚠️ REVIEW-FLAG [outdated]:** `NODE_ENV` no longer defaults to "production" when unset. Gradle builds are production only because `build.properties` sets `nodejs.node.env=production`. Running `yarn build` / `node-scripts build` straight from a shell with no `NODE_ENV` gives an **unminified, development** build (`minify: process.env.NODE_ENV === 'production'`, and esbuild then defines `process.env.NODE_ENV` as `"development"`). A shell `env NODE_ENV=development gradlew …` is also overridden by the property. Evidence: `modules/frontend-sdk/node-scripts/util/esbuild/util/runEsbuild.mjs:37`, `build.properties:597`, `NodeDefaultsPlugin.java:104-109`; checked with esbuild 0.21.5 from `modules/node_modules`. Old guideline said: "in the absence of an explicit `NODE_ENV`, our build tooling will behave suitably for a production environment" and "It defaults to empty, which is equivalent to 'production'" (`guidelines/dxp/environment.md`).

### What `node-scripts build` does (`bundle/index.mjs`)

1. **Reads config.** From the module: `node-scripts.config.js` (`main`, `submodules`, `exports`, `symbols`, `alias`, `typescript`), `package.json` (`name`, `version`, `main`), `bnd.bnd` `Web-ContextPath` (the build fails if it is missing: `util/configuration/getProjectWebContextPath.mjs`), and `src/main/resources/META-INF/resources/language.json`. From the global `modules/node-scripts.config.js`: `imports` and `symbols`. Entry points must sit under `./src/main/resources/META-INF/resources` or the build throws (`util/configuration/getProjectEntryPoints.mjs:72-84`).
2. **Cleans** `build/node/packageRunBuild/resources/__liferay__` and `.sass-cache` (LPD-74323).
3. **CSS/Sass** (`util/sass/processSassFiles.mjs`, `util/css/processCSSFiles.mjs`). Dart Sass (a downloaded binary, with the `sass` npm package as fallback) compiles each non-partial `.scss` with load paths `bourbon`, `liferay-frontend-common-css` and `@clayui/css`. Output is `compressed` when `NODE_ENV=production` and `expanded` otherwise (`util/sass/util/runSass.mjs:16`). Source maps are always on. **`rtlcss` writes a `_rtl.css` twin** for every output. Imported `.css` URLs get a `?t=<timestamp>` (the code itself calls this "completely flawed"). Sass is skipped when no `.scss` changed.
4. **esbuild** (`util/esbuild/bundleJavaScriptMain.mjs:36-66`). The main entry and its `submodules` are bundled as `format: 'esm'`, `target: ['es2022']`, `sourcemap: true`, `entryNames: '[dir]/[name].([hash])'`, into `__liferay__/`. `.js` files are parsed as JSX, `.scss` imports become CSS, `.png` imports become empty. Types are stripped, not checked. Exports (`exports` in `node-scripts.config.js`) are bundled separately into `__liferay__/exports/…` by `bundleJavaScriptExports.mjs`, and CSS exports by `bundleCSSExports.mjs`. `process.env.USE_REACT_16` is defined from the environment (`runEsbuild.mjs:28-34`).
5. **Linking** (`util/esbuild/plugins/getLinkerPlugin.mjs`). This decides, for each bare import, whether to bundle it or link it at runtime:
   - The import path **exactly** matches a key of the global `imports` (a package another module `exports`, or a `@liferay/<module>` name): it becomes an external URL into the provider's `/o/<provider>/__liferay__/…` through a generated import bridge, so the code is shared at runtime.
   - `@liferay/<module>/<submodule>` matching a declared submodule: external URL to that submodule.
   - A `.css` import of an exported CSS file: external URL to a CSS export loader module.
   - Anything else is bundled into the module. Imports inside the module that cross its own submodule boundaries are rewritten to the submodule URL (`util/esbuild/util/CrossSubmoduleImportsChecker.mjs`).
6. **`Liferay.Language.get` plugin** (`util/esbuild/plugins/getLiferayLanguageGetPlugin.mjs`). It scans module sources for `Liferay.Language.get('literal')`, collects the keys into `build/.../language.json`, and injects `import '@liferay/language/<webContextPath>/all.js'`. **A non-literal argument is skipped with a console warning and the label is missing at runtime.**
7. **AMD bridges and metadata** (`util/amd/*`). It writes an AMD `index.js` (`Liferay.Loader.define("<name>@<version>/index", …)` re-exporting the ESM bundle), export bridges, a `manifest.json` (flags `esModule`, `useESM`) and a `package.json`, so legacy AMD consumers (`Liferay.Loader.require`, `<aui:script require>`) still resolve ESM code.
8. With `CREATE_BUNDLE_REPORTS` set, Sonda writes bundle-size reports to `build/bundle-reports/`. Every esbuild config used is dumped to `build/node-scripts/esbuild/config/<name>.json` (`runEsbuild.mjs:56-70`).

> **⚠️ REVIEW-FLAG [gap]:** The old material has nothing on the esbuild/import-map pipeline: the role of `exports`/`submodules`/`symbols`, the generated global `modules/node-scripts.config.js`, import bridges, hashed entry names and how they relate to import maps and `FrontendCachingConfiguration`, and the AMD bridge layer. This file is a first pass taken from code. A dedicated "node-scripts build pipeline" topic should be written with the Frontend Infra owners. Evidence: `modules/frontend-sdk/node-scripts/bundle/index.mjs`, `util/esbuild/plugins/getLinkerPlugin.mjs`. Old guideline said: "Run liferay-npm-bundler … converted to AMD so that they can be deployed as an OSGi package" (`guidelines/dxp/build_process.md`).

> **⚠️ REVIEW-FLAG [gap]:** Master's own `modules/frontend-sdk/node-scripts/AGENTS.md` names commands and files that `bin.js` does not have (`check:ci`, `generate:global-config`, `generate:tsconfig`, `check/preflight.mjs`, `util/preflight/*`). In the current code the global config and tsconfig regeneration and the package policy checks run inside `node-scripts format` at `modules/` (`util/format/formatPortal.mjs`). Reviewers and agents that read AGENTS.md may give the wrong commands. Evidence: `modules/frontend-sdk/node-scripts/bin.js:8-197`; there is no `check/` directory. Old guideline said: n/a (master doc drift).

### The global config: `modules/node-scripts.config.js`

- It is generated (header "AUTO-GENERATED: DO NOT EDIT"), with a `hash`. `util/createGlobalConfig.mjs` builds it from every module's `exports`, `submodules` and `symbols`. `node-scripts format` run at `modules/` regenerates it (`util/format/formatters/formatGlobalNodeScriptsConfig.mjs`), and `checkFormat` fails when it is stale.
- `symbols` overrides the export names the build infers for a package. It is needed when the package cannot be `require`d in Node (it touches `window`), when it is polymorphic, or when it needs an explicit `default`. A module may only declare `symbols` for packages it `exports` (`createGlobalConfig.mjs:31-37`).
- Most shared third-party packages are exported by `frontend-js-dependencies-web` (`@liferay/js-api`, `dompurify`, `moment`, `date-fns`, `qs`, …), React by `frontend-js-react-web` (`react`, `react-dom`, `react-16`, `react-18`, `formik`, `prop-types`, …), Clay by `frontend-js-clay-web`.

### CSS from JS

- `import './Foo.scss'` makes the linker emit an inline ESM stub. It builds the URL of the compiled CSS, switches to `_rtl.css` when `document.documentElement` has `direction: rtl`, resolves it against `import.meta.url`, and appends a `<link>` carrying `Liferay.CSP.nonce` (`util/esbuild/util/getCSSLoadJavaScript.mjs`).
- Server-side CSS is still referenced through portlet properties such as `com.liferay.portlet.header-portlet-css`. That part of the old guideline is unchanged and belongs to the resource-serving topic.

> **⚠️ REVIEW-FLAG [outdated]:** Portal modules no longer compile SCSS with the CSS Builder Gradle plugin. `buildCSS`/`copyCSS` are disabled for every project outside `:sdk:`, `:test:`, `:util:` and site initializers, and for `-theme` projects built by node-scripts. node-scripts compiles Sass and makes RTL with `rtlcss`. The CSS-from-JS loader is now an ESM stub, not a `Liferay.Loader.define` module. Evidence: `modules/build.gradle:584-628`, `modules/frontend-sdk/node-scripts/util/sass/processSassFiles.mjs`, `util/esbuild/util/getCSSLoadJavaScript.mjs`. Old guideline said: "DXP handles the SCSS build using the CSS Builder Gradle Plugin" and showed a `Liferay.Loader.define('module-name@1.0.0/Button/Button.scss', …)` loader (`guidelines/dxp/build_process.md`).

### Themes

- Portal themes (`frontend-theme-classic`, `-admin`, `-styled`, `-unstyled`, `-dialect`, `-cms`, `-prism`, `-ai-hub`, the commerce themes) must use `node-scripts build:theme` (`JSONPackageJSONCheck.java:71-87`). The steps are in `util/theme/tasks/build.mjs:39-57`: base theme copy (`_styled`/`_unstyled`), WEB-INF, look-and-feel XML, hook, Sass compile, R2 (RTL), **terser JS minification only when `NODE_ENV=production`** (`build.mjs:232-267`), and WAR.
- Master's `/pr-check` has a `theme-build.md` validation.

> **⚠️ REVIEW-FLAG [outdated]:** In-portal themes no longer build with gulp / `liferay-theme-tasks` / Yeoman. Those are still the external (Workspace) theme toolchain from `projects/js-themes-toolkit`, which this file does not cover. Evidence: `modules/frontend-sdk/node-scripts/bundle/theme.mjs`; 7 module `package.json` files with `"build": "node-scripts build:theme"`; `gulp build` only in `modules/sdk/gradle-plugins-workspace/src/gradleTest/**`. Old guideline said: "The build can be initiated by the `gulp build` or `gulp deploy` tasks" (`guidelines/dxp/build_process.md`).

### Minification is build-time only

- JS: esbuild minifies when `NODE_ENV=production` (`runEsbuild.mjs:37`, and `bundle/custom.mjs:44` for `build:custom`). Themes use terser. CSS: Sass `compressed` style.
- The server does **not** minify JS any more (see `dev-environment-and-debugging.md`). A JS file that skips the node-scripts bundle (a legacy file under `META-INF/resources`, a `Liferay-JS-Resources-Top-Head` script) ships unminified.

### Dependency policy (enforced in code)

Source Formatter (`modules/util/source-formatter/src/main/java/com/liferay/source/formatter/check/JSONPackageJSONCheck.java`) checks `package.json` files under `modules/apps`, `modules/dxp/apps` and `modules/private/apps` that sit next to a `build.gradle`/`bnd.bnd` and have `scripts`:

- `devDependencies` gives `Entry "devDependencies" is not allowed` (`:69`). Current suppressions are in `source-formatter-suppressions.xml:192,196`, `modules/apps/frontend-js/source-formatter-suppressions.xml:7-8`, `modules/apps/commerce/source-formatter-suppressions.xml:24-28`, `modules/dxp/apps/portal-workflow/source-formatter-suppressions.xml:5`. About 9 non-Clay module `package.json` files carry `devDependencies` today. They are either suppressed (`frontend-js-react-web`, `frontend-js-clay-web`, `analytics-client-js`, `commerce-frontend-js`) or skipped because they have no `scripts` (the three generated `*-client-js` REST clients).
- `build` must end with `build`, `build:custom` or `webpack` (themes: `build:theme`). `checkFormat` must end with `--check`/`check`/`check:ci`. `format` is required.

node-scripts `format` at `modules/` (`util/format/formatPortal.mjs`, part of `checkFormat` / `portalYarnCheckFormat`, run by `portal-impl/build.xml:881`):

- `modules/package.json` must not have `dependencies` (`FORBIDDEN_ROOT_PACKAGE_JSON_SECTIONS.mjs`). Its `devDependencies` may only be `@types/*`, keys of `ALLOWED_PACKAGE_VERSION_DIVERGENCES`, or entries in `ALLOWED_ROOT_PACKAGE_JSON_DEPENDENCIES` (`eslint-plugin-react-compiler`, `jsdoc`, each with a written reason).
- `@types/*` may only be declared in `modules/package.json` (`formatPackageJSONTypesLocation.mjs`).
- Versions must be exact, except Clay (`formatPackageJSONExplicitVersions.mjs`, `ALLOWED_RANGE_VERSIONED_PACKAGES.mjs`).
- A dependency must have the same version in every module, unless it is listed in `ALLOWED_PACKAGE_VERSION_DIVERGENCES` (`formatPackageJSONVersionAlignment.mjs`).
- `alloy-ui` is only allowed in the three listed migrating projects ("Do not add new entries", `ALLOWED_AUI_DEPENDENT_PROJECTS.mjs`).
- No nested workspaces. The workspace project set must match the `EXPECTED_YARN_WORKSPACE_PROJECTS.mjs` snapshot.
- `resolutions` must be selective and listed with a reason (currently none, `ALLOWED_ROOT_PACKAGE_JSON_RESOLUTIONS.mjs`).
- `yarn.lock` must not reference a local registry (`formatYarnLock.mjs`).
- Per-module tool config files are forbidden (`.babelrc*`, `babel.config.*`, `.eslintrc` variants other than `.eslintrc.js`, `.prettierrc*`, `.stylelintrc*`, local ignore files; `formatConfigFileNames.mjs`). An `api` submodule must live at `js/api/api.{js,ts}` (`formatAPISubmodules.mjs`).
- TypeScript is type-checked here (`formatTypeScript.mjs`, skippable with `--ignore-typescript`), not during `build`.

## Use cases and how-tos

- **Standard module**: `package.json` scripts `"build": "node-scripts build"`, `"checkFormat": "node-scripts format --check"`, `"format": "node-scripts format"`, `"test": "node-scripts test"`. `node-scripts.config.js` contains at least `main: './src/main/resources/META-INF/resources/js/index.ts'`.
- **Expose a package or symbol to other modules**: add it to `exports` in the provider's `node-scripts.config.js` (add `symbols` if the inference fails), run `yarn format` (`node-scripts format`) from `modules/`, and commit both files.
- **Expose a sub-entry of a `@liferay` module**: `submodules: {foo: './src/main/resources/META-INF/resources/foo.ts'}`. Consumers import `@liferay/<module>/foo`.
- **Development build of one module**: `gradlew deploy -Pnodejs.node.env=development` from the module, or set `nodejs.node.env=development` in `build.<user>.properties` and run `ant setup-sdk`. From a shell, `yarn build` with no `NODE_ENV` already gives a development build (it does not deploy).
- **Find why a package is bundled or duplicated**: `CREATE_BUNDLE_REPORTS=yes ant all` (or a module build with the env var), then `node-scripts report:bundle-imports`, `report:bundle-sizes [--with-internals]`, `report:dependencies` from `modules/`. Read `build/node-scripts/esbuild/config/main.json` for the exact esbuild config.
- **Build timing**: set `LIFERAY_NPM_SCRIPTS_TIMING=<dir>`, then run `node-scripts report:build <dir>`.

## Not carried over

- Soy build phase, `metalsoy`, Babel config defaults, webpack phase, `liferay-npm-bundler` presets (`liferay-npm-bundler-preset-liferay-dev`), `liferay-npm-bridge-generator` / `.npmbridgerc`, `npmscripts.config.js` validation: obsolete. None of them exist in portal module builds (`git ls-files` returns 0 for these config files; `bundle/index.mjs` has no such phases).
- "Bundler v2 imports" cross-link: obsolete with the bundler.
- Theme Generator (Yeoman) and the `liferay-theme-tasks` gulp pipeline in detail (themelets, `gulp deploy`): not used in portal. It belongs to a separate external-themes topic (`projects/js-themes-toolkit`) if needed.
- Lerna case study (package counts, BundlePhobia numbers): an illustration from 2020 with stale numbers. Its point is kept in the dependency checklist.
- Links to `liferay-npm-tools` / `liferay-js-toolkit` GitHub trees: dead or archived references.
- `JSLoaderConfigServlet` / `JSBundleConfigServlet` minifying their output: moved to the dev-environment topic. The first no longer exists, and the second does not minify.
