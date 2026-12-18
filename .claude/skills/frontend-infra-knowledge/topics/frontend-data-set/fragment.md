# The Data Set fragment

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** `frontend-data-set-fragment-web` (the fragment renderer and its configuration), URL token interpolation and the token mappings, feature flag `LPD-38564`.

## How it works

The Data Set fragment places a data set on pages that end users build, where no taglib can be written (`FDSFragmentRenderer.java`). It renders through the same renderer as the taglib.

**Only custom data sets are offered**, including imported copies. System data sets are not offered, on purpose: each one is tied to the admin JSP it was written for, and placing it on an arbitrary page makes no sense.

### URL tokens (`LPD-38564`)

Behind the release feature flag `LPD-38564`, the data set's API URL and its selection filters' URLs can contain `{token}` placeholders. They are resolved when the fragment renders:

-   **Automatic tokens** are resolved from the request. For example, `{siteId}` and `{scopeKey}` become the page's site, and `{userId}` the current user.
-   **Mapped tokens** are set in the fragment configuration. A mapped token takes either a literal value or a field of the item a display page shows, or it is explicitly left unresolved.
-   **Escaping:** resolved values are escaped.
-   **Unresolved tokens:** in edit mode, the fragment shows a preview that names the unresolved tokens instead of the data set.

**Resolution depends on the page.** The same fragment configuration can resolve differently, or not at all, depending on:

-   the site of the page;
-   the user;
-   whether the page is a display page with an item.

Some data sets are only correctly configured once a page-dependent token supplies a value. This is the intended design: one data set definition, adapted to where it is placed.

## Use cases and how-tos

-   **A data set on an end-user page:**
    1. Create a custom data set in the Data Set Manager, or import a system one.
    2. Place the Data Set fragment.
    3. Map the URL tokens.
-   **A data set that follows the displayed item:** use a display page template and map a token to a field of the displayed item.

## Pitfalls and side effects

-   A data set that works on one page can show the unresolved preview, or query the wrong scope, on another. One page is not a test.

## Review tips

-   **Token handling stays safe.** Resolved values must stay escaped, and the unresolved-token preview must remain.
-   **Feature flag.** Token handling must stay behind `LPD-38564` until the flag graduates, and both flag states must work.
-   **Several page types.** Ask for tests on a content page, a display page with an item, and a page in another site, with both a signed-in user and a guest.
-   **No system data sets in the fragment.** Offering them goes against the design; ask why.
-   **Renderer and serializer changes** must keep the fragment path working.
