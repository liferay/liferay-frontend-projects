# Building URLs (client and server)

**Applies when the PR touches:** JS/TS/JSX/JSP that builds or edits URLs: `new URL(`, `URLSearchParams`, string concatenation with `'/o/'`, `'/c/'`, `'/web/'`, `'/group/'`, `'/combo'`, `'/documents/'`, `'http://'`, `'localhost'`, `window.location`, `location.href =`; `Liferay.Util.PortletURL.*`, `createPortletURL`, `createRenderURL`, `createActionURL`, `createResourceURL` (from `frontend-js-web`), `Liferay.Util.navigate`, `Liferay.Util.fetch`/`fetch` from `frontend-js-web`, `Liferay.Util.getPortletNamespace`, `Liferay.Util.ns`, `Liferay.ThemeDisplay.get*` (`getPathContext`, `getPortalURL`, `getPathMain`, `getLayoutURL`, `getLayoutRelativeURL`, `getCDNBaseURL`, `getPathImage`, `getPathThemeImages`, `getDoAsUserIdEncoded`, `getCanonicalURL`), `Liferay.authToken`, `p_auth`, `p_p_auth`, `x-csrf-token`, `doAsUserId`, `getURLWithSessionId`. JSP/Java: `<portlet:renderURL|actionURL|resourceURL>`, `<liferay-portlet:renderURL|actionURL|resourceURL>`, `escapeXml=`, `PortletURLBuilder`, `ResourceURLBuilder`, `PortalUtil.getPathContext|getPathProxy|getPortalURL|getLayoutFriendlyURL|getLayoutRelativeURL|escapeRedirect`, `themeDisplay.getI18nPath()`, `AbsolutePortalURLBuilder`, `HashedFileUtil.getURL`. Config: `portal.proxy.path`, `locale.prepend.friendly.url.style`, `layout.friendly.url.*.servlet.mapping*`, `auth.token.*`, `portlet.url.escape.xml`, `cdn.host.*`, virtual hosts.

## Review checklist

- **Hard-coded paths or hosts?** Literals like `'/o/...'`, `'/c/portal/...'`, `'/web/guest'`, `'/group/...'`, `'/documents/...'` or `'http://localhost:8080'` break under a proxy path or non-root context, a CDN, a virtual host, an i18n prefix, or a changed friendly-URL mapping. Ask for `Liferay.ThemeDisplay.getPathContext()`/`getPortalURL()`, `Liferay.Util.fetch` (auto-prefixes path context), or a server-provided URL.
- **Portlet URL built from scratch on the client?** Concatenating `p_p_id`/`p_p_lifecycle`/namespaced params by hand is fragile, and an action URL built that way lacks `p_auth` (request rejected with a CSRF error), as does a cross-portlet URL without `p_p_auth`. Ask for a server-generated base URL plus `createPortletURL`/`createActionURL` for extra params.
- **CSRF on state-changing requests.** POST/PUT/DELETE to portal endpoints must go through `Liferay.Util.fetch` (adds `x-csrf-token`), carry `p_auth`, or target headless APIs with their own auth. Flag manual `p_auth=${Liferay.authToken}` in a URL: it works, but the token leaks into logs/Referer. Prefer the header or a form field. Flag any new `check-auth-token=false` or `auth.token.ignore.*` entry and ask for the security reasoning.
- **Same-origin assumption.** `fetch` only adds the token and credentials for same-origin URLs. URLs built from `getCDNBaseURL()` or absolute hosts are cross-origin. Never send `Liferay.authToken` to a third-party origin.
- **Escaping.** Server-generated URLs are not XML-escaped by default (`portlet.url.escape.xml=false`). Check `HtmlUtil.escapeAttribute`/`escapeJS` when a URL is printed into markup/inline JS, or that it travels as JSON data.
- **`URL` object vs string.** `createPortletURL` and friends return `URL`. Check callers that do string operations (`.indexOf`, `+ '&x=1'`) or compare with `===`. Use `.toString()` or `searchParams`.
- **Navigation.** Use `Liferay.Util.navigate(url)` rather than `window.location.href = url`, so SPA is honored and non-HTTP schemes are rejected. Redirect targets taken from request params must be sanitized server-side (`PortalUtil.escapeRedirect`).
- **Parameter namespacing.** Params for a portlet must be namespaced (`createPortletURL` does it). Raw unnamespaced params are ignored by the portlet unless `requires-namespaced-parameters=false`.
- **Session id in URLs.** If code builds URLs for environments without cookies, use `Liferay.Util.getURLWithSessionId` (honors `themeDisplay.isAddSessionIdToURL()`).

## Pitfalls and side effects

- With `locale.prepend.friendly.url.style=3`, the same page has different URLs per user locale. Client code comparing `window.location.pathname` with a stored friendly URL can fail for non-default-locale users.
- `getPortalURL()` contains no context path. `getPortalURL() + '/o/x'` breaks on non-root deployments; `getPortalURL() + getPathContext() + '/o/x'` is right.
- `Liferay.authToken` is session-bound. Long-lived pages that cached the token in a closure before a re-login will send a stale token. Read `Liferay.authToken` at request time.
- `createPortletURL` silently namespaces anything not in its reserved list, including portal params it does not know (custom `p_*` params). Check the generated URL in the test.
- `Liferay.Util.fetch` only rewrites URLs starting with `/`. Relative URLs (`'o/x'`, `'../x'`) are resolved by the browser against the current page path, which changes with friendly URLs and i18n prefixes.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** The checklist below recommends that portlet/page URLs be generated on the server and passed to JS (rather than composed client-side from `ThemeDisplay` parts), and that client helpers only add parameters to such a base URL. This matches how the helpers are built (no token handling) but is a team convention to confirm. Evidence: `frontend-js-web/.../portlet_url/create_portlet_url.es.js`. Old guideline said: only "We now recommend using the native URL API" (`guidelines/dxp/urls.md`).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/urls.md`. Grep it for the term you need; do not read it whole.
