# Frontend testing

**Applies when the PR touches:** `modules/**/test/**/*.{js,ts,tsx}`, `modules/**/__snapshots__/**`, a module `package.json` (`scripts.test`, a `"jest"` key, `USE_REACT_16`), `jest.config.js`, `jest-setup.config.{js,ts}`, `modules/frontend-sdk/node-scripts/util/jest/**`, `modules/frontend-sdk/node-scripts/test/**`, and `modules/test/playwright/**`. Code signals: `@testing-library/*`, `userEvent`, `fireEvent`, `toMatchSnapshot`, `data-testid`, `jest.mock(`, `Liferay.FeatureFlags[`, `checkAccessibility`.

## Review checklist

- **New behavior has a test that would fail without the change** — `/pr` accepts any added test. Check that the test exercises the changed path, including the flag-off path when the change is behind `Liferay.FeatureFlags[...]`.
- **Tests do not reach into implementation** — look for assertions on component state, CSS classes used only for styling, `container.querySelector` on presentational markup, or `toHaveBeenCalledWith` on internal module functions. Ask for a user-visible assertion instead.
- **No mocking of the module's own internals** — `jest.mock('../../src/...')` of a sibling file in the same module needs a reason. Mocking `frontend-js-web` wholesale (`jest.mock('frontend-js-web', ...)`) duplicates the shared mock and leaks between tests (`.claude/rules/jest-testing.md`, "Overriding the Shared Mocks").
- **Snapshots are smoke tests, not the assertion** — a new `toMatchSnapshot()` (about 75 test files and 139 `__snapshots__` files today) should come with targeted assertions. A PR that rewrites large snapshot files needs an explanation of each meaningful change. A blanket `jest -u` can hide a regression.
- **Shared component changes update consumer snapshots** — changes in `frontend-js-web`, `frontend-js-components-web`, `frontend-taglib*` or Clay can break snapshots in other modules, because tests import the source directly. Check that the consumers listed by `pr-check` ran ("PASS (8 of N consumers)" means some did not).
- **`data-testid` is a last resort** — nothing strips it from production builds (no `testid` handling in `modules/frontend-sdk`), and about 80 source files under `src/main/resources` already ship it. A new one in production code becomes markup that tests (and maybe customers) depend on. Ask for a role, label or text query first.
- **No new `USE_REACT_16=true`** — a new module, or a module not already on the list, must not opt in. Tests added to an opted-in module have to use the old APIs (`user-event` 4 is synchronous, so no `userEvent.setup()`, and `renderHook` comes from `@testing-library/react-hooks`). Moving a module off the flag is welcome but changes the test API under every test in it, so review it as its own PR.
- **Module Jest config changes are additive** — `deepmerge` concatenates arrays, so a module's `setupFiles`/`testPathIgnorePatterns` add to the shared ones (e.g. `frontend-js-web/package.json` adds `test/liferay/portlet/mock/setup.es.js`). Overriding `testEnvironment`, `transform` or `moduleNameMapper` changes how that module behaves compared with the rest of portal. Ask why.
- **Deleting tests does not fail the build** — `--passWithNoTests` means a module whose last test file was removed or moved out of `testMatch` passes quietly. Check deletions and moves under `test/`.
- **Helpers and fixtures are not picked up as tests** — every file under `test/` matches unless it sits in `test/__lib__` or `test/stories`, or the module adds `jest.testPathIgnorePatterns` (master rule, "File Naming").
- **No reliance on real network** — any unmocked `fetch` throws by design. A test that "works" because it catches that error is not testing the request.
- **Extra test devDependencies are justified** — Testing Library, `jest-fetch-mock` and `jest-axe` come from `@liferay/node-scripts`. A module that adds its own copy or a different version (e.g. `frontend-js-clay-web` declares `@testing-library/user-event-13-2-1`) can get different behavior from the rest of portal.
- **Changes to the shared Jest setup affect every module** — a PR touching `modules/frontend-sdk/node-scripts/util/jest/**` or `mocks/Liferay.js` changes the behavior of hundreds of suites (`modules/frontend-sdk/node-scripts/AGENTS.md`: "Changes here can affect hundreds of modules at once"). Ask for a broad run (`yarn test:all` from `modules/`, or a large sample) and check that `mocks/Liferay.js` stays consistent with the real `Liferay` global.
- **Accessibility assertion for new UI components** — ask for `checkAccessibility` (master rule, "Accessibility"). Remember that color contrast is not checked in JSDOM.
- **The right test level** — Jest/JSDOM cannot verify layout, real focus handling across iframes, CSS, AMD/ESM loading or SPA navigation. Those need Playwright (`modules/test/playwright/tests/<module>/`), which `/test-plan` selects, not `/pr-check`.

## Pitfalls and side effects

- Babel strips TypeScript types during Jest runs, so a green Jest run says nothing about types. Type errors in tests surface in `yarn checkFormat` (the master rule mentions this for `jest-dom` matchers).
- Fake timers combined with `userEvent` hang unless `userEvent.setup({advanceTimers: jest.advanceTimersByTime})` is used (master rule). In `USE_REACT_16` modules this API does not exist.
- `jest.spyOn(...).mockRestore()` on a shared `jest.fn` from `mocks/Liferay.js` strips its implementation for the rest of the worker, which causes failures in unrelated tests that depend on the order they run in (master rule).
- The Jest timezone is fixed to UTC and the language to `en_US`, so date and locale bugs that show up in other zones can pass in CI.
- `--silent` hides `console.error` output from React (act warnings, prop-type warnings). Use `--force-debug` locally when reviewing a flaky test.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** The old ban on generating `describe()`/`it()` blocks in loops conflicts with current practice: 51 test files use `it.each`/`test.each`/`describe.each`. Confirm whether the reviewer should still discourage this (it hurts traceability of CI failures) or accept `.each` with descriptive `%s` titles. Evidence: `git grep -l '\(it\|test\|describe\)\.each' -- 'modules/**/test/**'`. Old guideline said: "Don't dynamically create describe() and it() blocks" (`guidelines/general/testing/README.md`).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/testing.md`. Grep it for the term you need; do not read it whole.
