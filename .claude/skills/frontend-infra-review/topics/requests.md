# Requests from the browser (`fetch`, headless, CSRF)

**Applies when the PR touches:** JS/TS/JSP that performs HTTP calls. Code signals: `fetch(`, `window.fetch`, `Liferay.Util.fetch`, `import {fetch} from 'frontend-js-web'`, `XMLHttpRequest`, `axios`, `A.io.request`, `Liferay.Service(`, `/api/jsonws`, `/o/headless-`, `/o/c/` (object REST), `p_auth`, `Liferay.authToken`, `x-csrf-token`, `credentials:`, `doAsUserId`, `objectToFormData`, `objectToURLSearchParams`, `postForm`, `createActionURL`/`createResourceURL`, `Accept-Language`, `response.ok`, `response.status`; Java `AuthTokenUtil.checkCSRFToken`, `SessionAuthToken`; ESLint `@liferay/portal/no-global-fetch`.

## Review checklist

- **Use the wrapper for portal-origin calls.** `window.fetch`, `XMLHttpRequest`, `axios` and similar to portal URLs skip the CSRF header, `doAsUserId` and the context path. Impersonation then silently acts as the admin, and installs under a context path break. Ask for `fetch` from `frontend-js-web`.
- **Never send the token cross-origin.** Hand-built headers with `Liferay.authToken`, or `p_auth` in URLs to external hosts (CDN, Client Extension backends, OAuth providers), leak the CSRF token. External services should use their own auth: OAuth2 for Client Extension microservices, through their own fetch.
- **Do not disable CSRF protection.** Overriding `credentials` or `x-csrf-token`, or adding endpoints that skip `checkCSRFToken`, needs a justification.
- **State-changing requests must not be `GET`.** Mutations through `GET` bypass `p_auth` expectations on many endpoints and can be triggered cross-site.
- **Handle HTTP errors explicitly.** Check `response.ok` or `status` before `response.json()`. A 403 (expired session or token), a 500 HTML error page, or a 204 with no body otherwise turns into an unhandled JSON parse error. The user should see a Clay toast or alert with a localized message, not a silent console error. Ask what the UI shows on failure and on an expired session (`Liferay.Session?.sessionState === 'expired'`).
- **Headless calls.** Check that:
  - `Accept-Language` is set when the response contains localized fields;
  - `Content-Type: application/json` is set when sending JSON;
  - pagination (`page`, `pageSize`) is not left to defaults for unbounded lists;
  - `fields=`/`restrictFields=`/`nestedFields=` are used instead of over-fetching;
  - filters built from user input are escaped (OData string quoting).
- **Prefer headless over JSONWS for new code.** New `Liferay.Service` or `/api/jsonws` usage needs a reason. JSONWS can be disabled or restricted per installation.
- **Race conditions and unmounts.** For type-ahead or search, ask for request cancellation (`AbortController` passed as `init.signal`) or a "latest request wins" guard, plus debouncing (see `runtime-utilities.md`). In React, results must not be set after unmount (`useIsMounted`/`useStateSafe` from `@liferay/frontend-js-react-web`).
- **`objectToFormData` gotchas.** Arrays of objects, `Blob` (non-`File`), `Date` and `null` values do not serialize the way most authors expect. Ask how the server reads the keys (`ParamUtil.getStringValues(name)` for repeated keys).
- **Do not duplicate one more headless helper.** If the module already depends on an app-level API helper (objects, data engine), reuse it rather than adding another wrapper.

## Pitfalls and side effects

- Building URLs with `themeDisplay.getPortalURL()` makes them absolute. They are still same-origin unless a CDN or virtual host differs from `window.location.origin`. If it differs, the wrapper treats the call as cross-origin and drops the CSRF header and credentials.
- `fetch` resolves on 4xx/5xx. Code that only has `.catch()` never sees server errors.
- A portal behind a context path breaks code that builds `'/o/...'` URLs for anything other than this wrapper: `<img src>`, `window.open`, `navigate()` with string concatenation.
- `doAsUserId` is appended only by the wrapper. Hand-rolled requests during impersonation act as the impersonating admin.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** Whether new `Liferay.Service`/JSONWS usage should be rejected outright in favor of headless is a team rule, not checkable in code; it needs human confirmation. Evidence: `Liferay.Service` still defined in `frontend-js-web/.../liferay/liferay.js`, with no `@deprecated`. Old guideline said: nothing on this.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/requests.md`. Grep it for the term you need; do not read it whole.
