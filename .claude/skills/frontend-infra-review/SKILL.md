---
allowed-tools: [Bash, Glob, Grep, Read]
argument-hint: '[none = current local branch | <PR number or URL> | <branch> | <base>..<head>]'
description: Review the current local branch (default) or a liferay-portal pull request with Frontend Infrastructure domain knowledge (Frontend Data Set, resource loading, SPA, JS/React runtime, Clay/CSS/themes, taglibs, npm build and dependencies, editors, testing), taken from the frontend-infra-knowledge skill. Complements pr-check and pr-reviewer; it does not review code shape.
name: frontend-infra-review
---

# Frontend Infra Review

Add a Frontend Infrastructure domain layer to a pull request review. The existing master tooling already covers code shape. `pr-reviewer/rules` handles naming, sorting and idioms, `pr-check` runs the premerge validations, and lint/source-formatter handle formatting. This skill covers what those tools cannot see:

-   **Side effects**: load order, SPA navigation, memory leaks, cache invalidation, theme bleeding, duplicated singletons.
-   **Compatibility and extension**: public JS APIs, event names, taglib markup, CSS class names and custom properties that customers, other teams or themes depend on.
-   **Maintenance**: deprecated mechanisms, the standard way to do something in portal today, utilities that already exist.
-   **Risk**: feature flags, release-cycle timing, test coverage of the frontend part.

Never repeat what `pr-reviewer` or lint would flag. If a finding is about how the code looks rather than what it does, drop it.

## Knowledge base

The domain knowledge lives in the sibling skill **frontend-infra-knowledge**, at `../frontend-infra-knowledge/` from this skill's base directory. Its `SKILL.md` holds the topic index and the coverage list, and its `topics/` folder holds the topics. If that folder is missing, stop and say that both skills must be installed side by side.

This skill adds only the review workflow and `review-process.md` (in this skill's folder), which covers PR descriptions, test plans, feature flags, risk and how to phrase feedback.

## Inputs

Run from a liferay-portal (or liferay-portal-ee) checkout. All paths in the topic files are relative to its root. If the working directory has no `modules/apps` folder, stop and say the skill must run inside a portal checkout.

Resolve the argument in this order:

1. **No argument: the current local branch (default).** This is the mode for reviewing your own work while developing.
    - **Base branch:** `master`, or `master-private` when a remote points at `liferay-portal-ee`. Do not fetch, pull or rebase; the review must not change the checkout.
    - **Merge base:** compute `git merge-base HEAD <ref>` for every candidate that exists: the local base branch, `upstream/<base>` and `origin/<base>`. Use the newest one, the one the others are ancestors of (`git merge-base --is-ancestor`). A stale local `master` would otherwise pull upstream commits the branch was rebased onto into the diff. Call the result `MB`.
    - **Diff:** review `git diff $MB`. That covers commits on the branch plus staged and unstaged changes to tracked files. Also list new untracked files with `git ls-files --others --exclude-standard` and read the relevant ones.
    - **On the base branch itself:** when `HEAD` is the base branch, or `MB` equals `HEAD` with nothing committed on top, review only the uncommitted changes (`git diff HEAD` plus untracked files).
    - **Nothing to review:** when there is no diff at all, say so and stop.
    - **Intent:** there is no PR description. Read it from the branch's commit messages (`git log --format='%s%n%b' $MB..HEAD`) and the Jira keys in them. Treat the description and test plan checks in `review-process.md` as reminders for when the PR is opened, not as findings.
    - **Report header:** state the branch, the base and the merge base used, and whether uncommitted changes were included.
2. **A PR number or GitHub PR URL.** Use `gh pr view <n|url> --json title,body,files,headRefName,baseRefName` and `gh pr diff <n|url>`. A bare number resolves against the checkout's `gh` default repository (`gh repo set-default --view`), so for a PR on another fork use the full URL.
3. **`<base>..<head>`.** Review exactly that commit range, with no working tree changes.
4. **Anything else: a local branch name.** Check it with `git rev-parse --verify`, then diff it against its merge base with the base branch, with no working tree changes unless it is the current branch.

## Workflow

1. **Collect the diff and the intent**, as described under _Inputs_ for the resolved mode. List the changed files, then read the diff.

1. **Route to topics.** Read the knowledge skill's `SKILL.md` and match changed paths and code signals against its topic index. Each topic also starts with an **Applies to** line with finer signals (older topics call it **Applies when the PR touches**). Read every matching topic in full, plus this skill's `review-process.md` for every PR. Do not load topics that do not match.

    - **Folder topics.** For a matching folder, read its `README.md` and, when it has one, its `review-checklist.md`. Then use the README's _Which file answers what_ table to read only the files whose area the diff touches. A change to a central file can match most of them; then read them all.

1. **Review against the topics.** Use _How it works_ to understand what the change affects. Then walk the _Review tips_ and _Pitfalls and side effects_ of each matching topic against the diff. Older topics call the tips _Review checklist_ and the background _What the reviewer needs to know_. Open the master files a topic names when you need to confirm current behavior. Topics can be out of date, so check the code before you assert anything.

1. **Respect review flags.** Text marked `REVIEW-FLAG` in a topic has not been confirmed for current master. Do not base a blocking finding on flagged text alone. Verify it in the code first, or present it as a question.

1. **Report.** Group findings by topic. For each one give the file and line of the diff, what happens (the functional consequence), why it matters, and a concrete suggestion or question for the author. Label each finding **blocking**, **non-blocking** or **question**, as `review-process.md` describes. End with what you did not check, including areas the knowledge skill's _Coverage_ list marks as not covered yet.

## Maintaining this skill

-   Keep domain knowledge in the knowledge skill, not here. This file holds only the review workflow, and `review-process.md` holds only the review process.
-   Topic format, coverage and flags are maintained as the knowledge skill's `SKILL.md` describes.
