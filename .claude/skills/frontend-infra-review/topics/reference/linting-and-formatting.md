# Linting and formatting

Reference for `linting-and-formatting.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/linting.md, guidelines/dxp/formatting.md, guidelines/general/formatting.md -->

## What the reviewer needs to know

### Which tools run, and where

- **`@liferay/node-scripts` (`modules/frontend-sdk/node-scripts`) is the only frontend lint/format runner in portal.** Module scripts are `"checkFormat": "node-scripts format --check"` and `"format": "node-scripts format"` (enforced by source-formatter `JSONPackageJSONCheck`). At the root, `modules/package.json` has `checkFormat` = `node-scripts format --check --current-branch`, `format`, `formatCurrentBranch` and `formatLocalChanges`. Gradle: `checkSourceFormatting` is finalized by `packageRunCheckFormat` and `formatSource` by `packageRunFormat` (`modules/sdk/gradle-plugins/.../SourceFormatterDefaultsPlugin.java:113,135`).
- **Per file type** (`util/format/util/formatSourceFile.mjs`). Globbed extensions are `graphql, js, jsp, jspf, mjs, scss, ts, tsx` (`formatSourceFiles.mjs:20`):
  - `.js/.mjs/.ts/.tsx`: **Prettier first, then ESLint with `fix: true`** (`util/format/eslint/formatWithEslint.mjs`).
  - `.scss`: Prettier, then **Stylelint**. Plain `.css` is not in the extension list, so `format` neither formats nor stylelints it. The `.css` branch in `formatSourceFile.mjs` is never reached from `format`.
  - `.jsp/.jspf`: Prettier only on the JS inside `<script>`/`<aui:script>` blocks (`util/format/jsp/formatScriptTagsWithPrettier.mjs`). **No ESLint on JSP code.**
  - `.graphql`: Prettier.
  - `.ts/.tsx` (and changed `package.json`/`node-scripts.config.js`): **`tsc` type check** (`formatTypeScript.mjs`). From `modules/` it checks every buildable project, because "a change in one project may break others" (`formatPortal.mjs`).
- **From `modules/` only**, `format` also runs the repo policies: config file names, global `node-scripts.config.js` freshness, generated `tsconfig` files, `package.json` policies, the `yarn.lock` guard, and the node-scripts hash (`util/format/formatPortal.mjs`, see `npm-packages-and-dependencies.md`). Run inside a module, it only formats, lints and type-checks that module (`formatProject.mjs`).
- **Liferay source-formatter (Java, `modules/util/source-formatter`) also inspects frontend files.** It checks `package.json` (`JSONPackageJSONCheck`, `JSONPackageJSONDependencyVersionCheck`, `JSONPackageJSONBNDVersionCheck`, `JSONDeprecatedPackagesCheck`), `.js` (`JSStylingCheck`, `JSWhitespaceCheck`, `JSLodashDependencyCheck`, `LanguageKeysCheck`), import-map contributors (`JavaJSImportMapsContributorCheck`) and JSP (many `JSP*Check`). Its suppressions go in `source-formatter-suppressions.xml` files.
- **Versions in master**: ESLint 8.57.1 (legacy `.eslintrc` cascade, not flat config), Prettier 3.2.5, Stylelint 17.16.0, TypeScript 4.7.4, `@typescript-eslint/*` 5.27.0 (`modules/frontend-sdk/node-scripts/package.json`, `eslint-plugin/package.json`).

### Where the configs live

- **ESLint**: `modules/.eslintrc.js` is `root: true` and extends `plugin:@liferay/portal`. That preset → `react` → `general` (`eslint:recommended` + `eslint-config-prettier` + Liferay rules), all in `modules/frontend-sdk/eslint-plugin/configs/`. The root config adds globals (`AUI`, `Liferay`, `themeDisplay`, …), the copyright `notice/notice` rule, `@liferay/no-extraneous-dependencies` (imports must be declared in `package.json`), `@liferay/portal/no-cross-module-deep-import` (fed with the global `node-scripts.config.js`) and `react-compiler/react-compiler: error`.
  - ESLint resolves config by file path (`formatWithEslint.mjs`: "Eslint reads configuration files based on the filePath"), so **a module's `.eslintrc.js` is honoured** and merges over the root one. There are 39 such files, e.g. `layout-content-page-editor-web/.eslintrc.js` turning off `react/no-string-refs`, and `frontend-js-web/.eslintrc.js` adding globals.
  - `.eslintrc.js` is the only accepted ESLint config name. Per-directory `.eslintignore` files are rejected: use the global `modules/.eslintignore` (`formatConfigFileNames.mjs`).
- **Prettier**: `modules/.prettierrc.js` (with `@liferay/prettier-plugin`). **Stylelint**: `modules/.stylelintrc.js` (`@liferay/stylelint-plugin` defaults, plus `liferay/no-hardcoded-colors: true`). Per-module `.prettierrc*`/`.stylelintrc*` files are rejected ("embedded in 'node-scripts' and cannot be overriden"). Only the paths in `ALLOWED_FILE_PATTERNS` may have them (`formatConfigFileNames.mjs:12`).
- **Baselines of known violations**: `util/format/eslint/suppressed_errors.txt` (≈300 entries, about 200 of them React Compiler "skipped optimizing" messages) and `util/format/stylelint/suppressed_errors.txt` (≈1500). A message is dropped if `<portal-relative-path>:<message>` is listed (`formatWithEslint.mjs:43`). The files are regenerated with `node-scripts format --emit-suppressed[-css]` from `modules/`, and the header says "DO NOT UPDATE THIS FILE IF YOU DON'T KNOW WHAT YOU ARE DOING".
- **Warnings fail too.** Any ESLint message, `warn` or `error`, makes `format --check` fail (`formatWithEslint.mjs:66` `errorsPresent: !filteredErrors?.length`, consumed in `formatSourceFile.mjs`). That is why rules configured as `warn`, such as `react-hooks/exhaustive-deps` (`configs/react.js:50`), still need inline disables: 306 `eslint-disable-next-line react-hooks/exhaustive-deps` in master.

## Use cases and how-tos

- **Check or fix only what you changed**: from `modules/`, run `yarn checkFormat` (current branch) or `yarn formatLocalChanges`. In a module: `yarn checkFormat` / `yarn format`. Via Gradle: `gradlew packageRunCheckFormat` / `packageRunFormat`, or `formatSource`, which chains it.
- **Legitimate inline suppression**:

  ```js
  // eslint-disable-next-line @liferay/portal/no-global-fetch -- third-party endpoint, must not send portal auth headers
  const response = await window.fetch(externalURL);
  ```

  ESLint configuration comments (`/* eslint rule: "off" */`, `/* global Foo */`) must be block comments. A `// eslint no-undef: "warn"` line comment is ignored. `eslint-disable*` directives work in both forms.
- **Module-specific globals or one rule off for legacy code**: add or extend that module's `.eslintrc.js` (`globals`, `rules`). Never add `ignorePatterns`.
- **Exclude generated files**: add a path to `modules/.eslintignore` / `.prettierignore` / `.stylelintignore` under the right commented section.
- **See what the baseline hides**: `node-scripts format --emit-suppressed` (ESLint) or `--emit-suppressed-css` (Stylelint) from `modules/`.

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [outdated]:** Local `.eslintrc.js` files are honoured. node-scripts no longer forces a temporary config with `--config`, so module-level overrides work, and 39 exist. Evidence: `modules/frontend-sdk/node-scripts/util/format/eslint/formatWithEslint.mjs` (`new ESLint({fix: true, resolvePluginsRelativeTo: MODULES_DIR})`, no `overrideConfigFile`), `git ls-files '*.eslintrc.js' | wc -l`. Old guideline said: "these settings will actually override any settings that might be present in a local `.eslintrc.js` file. As such, overrides need be applied using in-file comments" (`guidelines/dxp/linting.md`).
> **⚠️ REVIEW-FLAG [outdated]:** Downgrading a rule to `warn` no longer keeps CI green, because any ESLint message fails `format --check`. Evidence: `formatWithEslint.mjs:66`, `util/format/util/formatSourceFile.mjs` (`if (!errorsPresent) checksPassed = false`). Old guideline said: "If a suppression is temporary, prefer downgrading it from an error to a warning… it won't cause CI runs to fail" (`guidelines/dxp/linting.md`).
> **⚠️ REVIEW-FLAG [outdated]:** The toolchain is `@liferay/node-scripts` plus `@liferay/eslint-plugin` (`plugin:@liferay/portal`), both in-tree under `modules/frontend-sdk/`. `liferay-npm-scripts` and `eslint-config-liferay` (`extends: ['liferay']`, `liferay/react`) are gone, and React rules apply to all portal code through the `portal` preset. Evidence: `modules/.eslintrc.js:25`, `modules/frontend-sdk/eslint-plugin/configs/portal.js` (`extends: [require.resolve('./react')]`). Old guideline said: "create an `.eslintrc.js` in the project root that instead extends the 'liferay/react' preset" (`guidelines/dxp/linting.md`).
> **⚠️ REVIEW-FLAG [gap]:** `formatIgnoreFilePatterns.mjs` reports `ignores`/`ignorePatterns` in `.eslintrc.js` and `ignoreFiles` in `.stylelintrc.js`, but declares `const checksPassed = true` and never sets it to false. The check never fails CI. Evidence: `modules/frontend-sdk/node-scripts/util/format/formatters/formatIgnoreFilePatterns.mjs:13,60`. Old guideline said: nothing.

## Not carried over

- All Prettier option values and their rationale (`bracketSpacing`, `singleQuote`, `useTabs`, `tabWidth`, `endOfLine`, `jsxSingleQuote`, `trailingComma`) and the sample `.prettierrc` for standalone projects (`guidelines/general/formatting.md`): formatting rules are out of scope for review, because the tool enforces them. Note that master's values differ from the old table (`jsxSingleQuote: false`, `trailingComma: 'es5'`, `quoteProps: 'consistent'` in `modules/.prettierrc.js`).
- IDE integration instructions (VS Code extension, IntelliJ FileWatchers, global npm install of prettier/eslint-config-liferay) (`guidelines/general/formatting.md`): developer setup, not review knowledge, and they reference the removed `eslint-config-liferay`.
- "Only JSP, JavaScript and SCSS files are formatted using Prettier" (`guidelines/dxp/formatting.md`): superseded by the per-extension list above (TS/TSX, MJS and GraphQL added).
- `gradlew npmRunFormat` and `liferay-npm-scripts check/fix` scripts (`guidelines/dxp/formatting.md`, `linting.md`): obsolete names. Replaced by `packageRunFormat`/`packageRunCheckFormat` and `node-scripts format [--check]`.
- "Comparison with usage in open source projects" (`guidelines/dxp/linting.md`): about external projects consuming `eslint-config-liferay`, not relevant to portal review.
