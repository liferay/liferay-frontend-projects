# The Data Set fragment

**Applies when the PR touches:** `frontend-data-set-fragment-web/**` (`FDSFragmentRenderer`, its configuration), `FDSAPIURLBuilder`, `apiURLTokenMappings` / `selectionFilterAPIURLTokenMappings`, `UnresolvedDataSetPreview`, feature flag `LPD-38564`.

## Review checklist

- **Fragment tokens:**
  - Token handling must keep escaping resolved values.
  - It must keep the edit-mode preview for unresolved tokens.
  - It must stay behind `LPD-38564` until the flag graduates, and both flag states must work.
- **Test on several page types.** Because resolution depends on the page, ask for tests on:
  - a content page;
  - a display page template with an info item (for `context` mappings);
  - a page in another site (for `{siteId}`/`{scopeKey}`).

  Check both signed-in and guest users (`{userId}`).
- **No system data sets in the fragment.** A PR that offers system data sets in the fragment selector goes against the design. Ask why, and involve the FDS owners.
- **Changes to `FDSRenderer` or the serializers** must keep the fragment path working. The fragment passes its own namespace and style, and the data set is custom.

## Pitfalls and side effects

- A data set that works on one page can show the unresolved preview, or call the wrong scope, on another. A test on a single page proves little.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/fragment.md`. Grep it for the term you need; do not read it whole.
