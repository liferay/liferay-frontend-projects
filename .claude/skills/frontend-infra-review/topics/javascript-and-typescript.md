# JavaScript and TypeScript in portal

**Applies when the PR touches:** `**/*.ts`, `**/*.tsx`, `**/*.d.ts` (especially `liferay.d.ts`, `modules/global.d.ts`, `frontend-js-web/.../main/index.d.ts`), any `tsconfig.json` under `modules/`, `node-scripts.config.js` (`main`, `exports`, `submodules`, `typescript`), `modules/package.json` (`typescript`, `@types/*`), `@liferay/js-api` imports or version bumps, `src/main/resources/META-INF/resources/js/api/**`, `frontend-js-web/.../liferay/index.js` (the `Liferay.*` globals), function signatures exported from `frontend-js-web` or other modules' entry points, `@deprecated` JSDoc, `// @ts-ignore` / `// @ts-expect-error` / `any` additions, and custom esbuild config (`customBuild`, `build:custom`).

## Review checklist

- **Type errors are not hidden** — new `// @ts-ignore`, `// @ts-expect-error`, `as any`, `as unknown as X` or `any` in exported signatures. Because the build never type-checks, these silence the only safety net. Ask for a real type, or a comment explaining why the cast is safe (the `Liferay.State` boundary cast in `frontend-js-state-web/.../main/State.ts:534` is an example of a justified, documented one).
- **No hand edits to generated `tsconfig.json`** — they are regenerated and hash-checked. Wrong `paths` or `references` usually mean a missing `package.json` dependency. Ask the author to add the dependency and run `node-scripts format`.
- **TypeScript version constraints** — no TS ≥4.8-only syntax. Do not bump `typescript`/`@types/*` in a module `package.json`: version alignment with `modules/package.json` is enforced, and divergences are allow-listed in `ALLOWED_PACKAGE_VERSION_DIVERGENCES.mjs`.
- **Runtime API availability** — code using recently added built-ins or DOM APIs will not be polyfilled. Ask whether all supported browsers have it (see the policy flag above).
- **Public signature change** — changes to `Liferay.Util.*`, `frontend-js-web` exports, module `exports`/`api` submodules, `@liferay/js-api` types or `<react:component>` props must stay backwards compatible:
  - Keep old parameters and options working.
  - Add new options as optional, with defaults that preserve current behavior.
  - Do not change the meaning or type of an existing option.
  - Do not remove an export without a `@deprecated` cycle.
  - Ask for a search of JSPs, `.ftl`, fragments, `liferay-sample-workspace` client extensions and Playwright tests for callers. TypeScript does not see them.
- **Options object for multi-argument public functions** — new public functions with several optional settings should take an `options` object destructured with defaults (`{a = x, b = y} = {}`), not positional booleans. An `options = options || {...defaults}` pattern drops all defaults as soon as a caller passes one option. Example in master: `openToast({autoClose = TOAST_AUTO_CLOSE_INTERVAL, type = 'success', …})` in `frontend-js-components-web/.../toast/openToast.tsx:205`, exposed as `Liferay.Util.openToast`.
- **Adding to `@liferay/js-api`** — new public types for client extensions belong there, not in ad hoc `.d.ts` copies inside a client extension. Ask whether the portal implementation imports the type from `@liferay/js-api` (single source of truth, as FDS does) and whether the js-api release and the portal version bump are coordinated.
- **Deprecations are explicit** — removal or replacement of a public JS function needs a `@deprecated As of <Codename> (<version>), replaced by …` notice and a working shim. Removals of long-deprecated globals affect customers' JSP overrides and themes. Ask for an LPD ticket and release note.
- **Cross-module imports via entry points only** — deep imports such as `other-module/src/...` fail lint and break at runtime because they are not linked. Ask the author to export the symbol from the other module's `main` or a submodule.
- **Consumers cast or re-declare a shared component's types** — `as unknown as`, a local copy of a callback signature, or a dynamic `import('...')` type in a consumer means the exported types do not fit the use. Ask for the component to export types that fit (generic over the varying part if needed) and for consumers to import them with a static `import type`.

## Pitfalls and side effects

- Because esbuild does not type-check, a PR can pass a local `gradle deploy` and fail CI on `checkFormat`. Conversely, `--ignore-typescript` locally hides type breakage in *dependent* projects caused by a changed exported type.
- Changing an exported type in a core TS project (`frontend-js-web` d.ts, `frontend-js-state-web`, `frontend-js-react-web`) can break type checks in many dependent projects through project references.
- `checkJs: false` means JS callers of a TS API get no type checks. A renamed option silently becomes `undefined` in JS callers.
- `Liferay.*` globals and import-map exports are used by customer code that Liferay cannot grep. Treat any behavior change there as breaking, even when portal callers are all updated.
- Deprecated globals in `liferay/index.js` have shims dating back to 7.3. Removing one is a customer-facing change, not cleanup.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** Which browsers are officially supported is defined by the Liferay DXP Compatibility Matrix, outside the code. The code shows only the syntax target, and no runtime polyfilling policy is visible. Someone should confirm whether reviewers must check newer runtime APIs (ES2023+ methods, newer DOM APIs) against the matrix. Evidence: no `browserslist` in portal modules except `analytics-client-js/package.json`. Old guideline said: "we expect the transpiled code to work on all environments defined in the Liferay DXP Compatibility Matrix" (`guidelines/general/javascript.md`).

> **⚠️ REVIEW-FLAG [uncertain]:** Version skew of `@liferay/js-api`: portal pins `0.10.0`, while the local checkout of this repo's `client-extensions/js-api/package.json` is at `0.9.1`. The local clone may simply be behind. Confirm where 0.10.0 was published from before reviewing a js-api bump. Evidence: `modules/apps/frontend-js/frontend-js-web/package.json:3`, `client-extensions/js-api/package.json`. Old guideline said: nothing; it predates js-api.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/javascript-and-typescript.md`. Grep it for the term you need; do not read it whole.
