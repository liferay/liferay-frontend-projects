---
allowed-tools: [Bash, Glob, Grep, Read]
argument-hint: "[none = current local branch | <PR number or URL> | <branch> | <base>..<head>]"
description: Review the current local branch (default) or a liferay-portal pull request with Frontend Infrastructure domain knowledge (resource loading, SPA, JS/React runtime, Clay/CSS/themes, taglibs, npm build and dependencies, editors, testing). Complements pr-check and pr-reviewer; it does not review code shape.
name: frontend-infra-review
---

# Frontend Infra Review

Add the Frontend Infrastructure layer to a review: what `pr-reviewer/rules`, `pr-check`, lint and the source formatter cannot see.

- **Side effects**: load order, SPA navigation, leaks, cache invalidation, theme bleeding, duplicated singletons.
- **Compatibility**: public JS APIs, event names, taglib markup, CSS classes and custom properties that customers, other teams or themes depend on.
- **Maintenance**: deprecated mechanisms, the current standard way, utilities that already exist.
- **Risk**: feature flags, release timing, frontend test coverage.

If a finding is about how the code looks rather than what it does, drop it.

## Inputs

Run from a liferay-portal (or liferay-portal-ee) checkout; topic paths point into it. Without `modules/apps`, stop and say so. Never fetch, pull, rebase or check out: the review must not change the checkout.

Write the diff to `${DIFF}` (a temp file) and resolve the argument:

1. **None: the current branch.** Base is `master`, or `master-private` when a remote points at `liferay-portal-ee`. Compute `git merge-base HEAD <ref>` for each of the local base, `upstream/<base>` and `origin/<base>` that exists, and take the newest (the one the others are ancestors of) as `MB`. `${DIFF}` is `git diff $MB`; list untracked files with `git ls-files --others --exclude-standard`. When `HEAD` is the base or nothing is committed on top, use `git diff HEAD`. No diff at all: say so and stop. Intent comes from `git log --format='%s%n%b' $MB..HEAD`; description and test plan checks become reminders, not findings. State branch, base, `MB` and whether uncommitted changes were included.
2. **PR number or URL.** `gh pr view <n|url> --json title,body,baseRefName` and `gh pr diff <n|url>`. Bare numbers resolve against `gh repo set-default --view`; use the URL for other forks.
3. **`<base>..<head>`.** `git diff <base>..<head>`.
4. **Branch name.** `git rev-parse --verify`, then diff against its merge base with the base branch.

## Workflow

1. **Size the diff first.** Run `git diff --stat` (or `grep '^diff --git' ${DIFF}`). Do not read hunks of `yarn.lock`, the generated `Language_<locale>.properties` files, snapshots, `@generated` files or `node-scripts.config.js`; note that they changed and move on. The source `Language.properties` is reviewed: check each new or changed key against the code and tests that use it.

1. **Route.** Run `<skill-dir>/route.sh ${DIFF}`, where `<skill-dir>` is the directory holding this file. It prints the topic files to read, then a `# skipped:` line. Read each listed file in full. For `topics/frontend-data-set/`, read its `README.md` and `review-checklist.md`, then only the aspect files its routing table matches. Add a skipped topic by hand only when the diff clearly needs it, and say why.

1. **Review.** Read the hunks of the files the topics apply to. Walk each topic's checklist and pitfalls against them. Topic files can be stale: open the master code a topic cites before asserting behavior. `REVIEW-FLAG`s under a topic's *Unconfirmed* heading (`uncertain` or `policy`) must not ground a blocking finding on their own; verify them in the code or ask a question.

1. **Moved or extracted code.** When code moves between modules or a component is extracted into a shared one, compare it with its previous version (`git show <base>:<old-path>`). Look for behavior lost on the way: error handling, guards, request helpers, props that were passed before.

1. **Background on demand.** When a checklist item needs more context, `grep -n <term>` the topic's reference file (`topics/reference/...`) and read only the matching lines. Never read a reference file whole. `topics/glossary.md` explains terms.

1. **Report.** Group findings by topic. For each: file and line, the functional consequence, why it matters, and a concrete suggestion or question. Label it **blocking**, **non-blocking** or **question**. Drop anything `pr-reviewer` rules or lint would flag, and anything you could not ground in the code. End with what you did not check: the skipped topics that might have applied and the uncovered areas below.

## Uncovered areas

No topic exists yet for: CKEditor 5 internals, the client extensions framework, `portal-url-builder`, Data Set Manager, frontend caching and hashed files, `@liferay/node-scripts` internals, Playwright, theme build, color schemes and accessibility modes, external theme tooling, CSP, AMD/AlloyUI removal, JSP vs React forms, Senna internals, fragment rendering, the public JS API contract, ES modules from JSP/Java, the global events catalogue, headless calls from UI, redirect security, frontend accessibility, cookie consent, the fast dev loop, RTL serving. These areas are not out of scope: review changes in them with general frontend judgement, as thoroughly as any other part of the diff, and say in the report that domain coverage was limited.

Maintainers: see `MAINTAINING.md`.
