# Review process and risk judgment

**Applies when the PR touches:** any liferay-portal PR reviewed from the Frontend Infrastructure angle; especially PRs whose description lacks context or a verification story, PRs that add or remove feature flag checks (`Liferay.FeatureFlags[`, `FeatureFlagManagerUtil.`, `feature.flag.` in `portal.properties`, `"feature.flag.key=`, `featureFlagKey =`, `featureFlagsTest(`), and PRs touching paths owned by `@liferay-frontend` in `.github/CODEOWNERS`.

## Review checklist

- **Description explains why and how the change was verified** — if it is only "what", ask for the motivation, the rejected alternatives (for shared infrastructure) and the manual steps or screenshots. Without them you have to rebuild the author's context.
- **`## Why Are There No Tests?` is credible** — "UI only" is not a reason when a Jest test with Testing Library or a Playwright spec could cover it. Push back unless the change has no runtime effect.
- **PR is small and focused** — mechanical changes across many modules, behavior changes and refactors belong in separate commits, or separate PRs when they can ship apart. Ask for a split if the diff mixes them.
- **Feature flag is literal and visible to the source formatter** — in JS/TS write `Liferay.FeatureFlags['LPD-12345']`: single quotes, bracket access, a literal key. `PropertiesFeatureFlagsCheck` only matches `Liferay\.FeatureFlags\['(.+?)'\]`. Dot access, double quotes or a computed key are invisible to it, so the `portal.properties` entry is never generated (or gets removed), and the flag cannot be toggled through properties or environment variables.
- **New flag has the right type and default** — a new unfinished feature should be `dev` (no `.type` line) and default `false`. Ask why if a PR adds `release`/`beta`, flips a default to `true`, or adds `.system=true`. A system flag ignores per-company settings.
- **Both flag states work** — check the code path when the flag is off: no errors, no half-rendered UI, no leftover listeners. In JS, `if (Liferay.FeatureFlags['KEY'])` is right, while `=== false` checks never match because disabled keys are absent.
- **Flag removal is complete** — when a feature graduates, every reference must go (Java, JSP, JS, JSON, YAML, `bnd.bnd`, tests, Playwright `featureFlagsTest` usages). Otherwise the source formatter keeps regenerating the property. Ask whether customers who set the flag explicitly need an upgrade note.
- **Deprecation flags** — a PR that adds `.type=deprecation` is announcing a removal. Ask for the replacement, and whether the deprecated path is still tested.
- **Release-phase risk** — near a quarterly release cut, prefer minimal, flag-guarded or easy-to-revert changes in shared frontend infrastructure. Ask whether the change must land now.
- **CI and `pr-check` results** — the `## PR Check` section must match the head SHA (the marker carries `sha`). Treat `NOT VERIFIED` rows and `--skip-pr-check`/`--skip-pr-reviewer` reasons as things to read, not boilerplate. For JS, a suite that fails without loading shows up only in `Test Suites:`, not `Tests:` (`.claude/skills/pr-check/validations/portal/javascript-unit-test.md`). A failure shared with upstream may still hide a new failure in the same test, so compare the failure messages.
- **Public names are API** — renaming or removing an export of `frontend-js-web`, a `Liferay.*` member, a taglib attribute, a `node-scripts.config.js` `submodules`/exports entry, or a `@liferay/js-api` symbol breaks other modules, themes and client extensions. Ask for a deprecation path rather than a rename.
- **Links in code comments are stable** — a comment that points at code should use a commit-pinned GitHub link (`/blob/<sha>/…`), not `/blob/master/…`, which drifts or breaks when files move. Jira links (`https://liferay.atlassian.net/browse/LPD-…`) are fine for the "why".
- **Feedback is explicit** — mark non-blocking remarks as such ("nit", "non-blocking"), show the suggested code instead of describing it, and end with Approve or Request changes. A comment-only review leaves the author without a decision.

## Pitfalls and side effects

- `Liferay.FeatureFlags` is fixed when the page renders. Toggling a flag in the admin UI only shows up on the next full page load, and SPA navigation may keep the old value (inferred from it being rendered by a dynamic include; not verified for SPA).
- Reading a flag at module top level stores the value once per page. That is fine for full page loads, but surprising in tests that toggle the flag after importing the module.
- `Liferay.FeatureFlags` exists only where the portal's `Liferay` global is rendered. Code that runs elsewhere (static export, external client extension hosts) cannot rely on it.
- A `system` flag cannot be enabled for one instance only. In multi-tenant setups this is a product decision, not an implementation detail.
- When a flag graduates, `false` stops meaning "off". Customers with `feature.flag.X=false` in their properties silently get the new behavior once the checks are removed.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** The old process sent every Frontend Infra PR to the `liferay-frontend/liferay-portal` fork, with assignees, status labels ("awaiting response", "needs update", "forwarding", "approved"), a named list of collaborators, and a Confluence repo-sync page. Master's `/pr` still lists `liferay-frontend` as a fork owner, so the fork exists, but the labels, the people and the sync process need human confirmation. Evidence: `.claude/skills/pr/SKILL.md` ("Target Repository" list includes `liferay-frontend`). Old guideline said: "Send PRs for code review to liferay-frontend/liferay-portal" (`guidelines/dxp/code_review.md`).

> **⚠️ REVIEW-FLAG [policy]:** Old guidance on CI analysis ("no unique failures", "failures in common with upstream" before `ci:forward`, ask in `#d-quality-assurance`) cannot be checked in code. `ci:forward` and `ci:close` still exist, and the forward target for `liferay-portal` is `brianchandotcom/liferay-portal`. `/test-plan` says the team "merges aggressively and relies on a daily full-suite run". Whether reviewers must still inspect shared failures before forwarding needs confirmation. Evidence: `.claude/skills/pr-check/SKILL.md:32`, `.claude/skills/test-plan/SKILL.md`. Old guideline said: "even a pull with a green CI result and 'no unique failures' should be carefully inspected before running `ci:forward`" (`guidelines/dxp/code_review.md`).

> **⚠️ REVIEW-FLAG [policy]:** No release-phase rules ("stabilization", code freeze dates for quarterly releases) are encoded in master that this review could check. The "higher-risk phase" check above depends on reviewer judgment. Evidence: no matches for `stabilization` or `code freeze` in `.claude/`. Old guideline said: "Are we at a higher-risk phase of the release cycle? (eg. during a stabilization phase)" (`guidelines/general/pull_requests.md`).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/review-process.md`. Grep it for the term you need; do not read it whole.
