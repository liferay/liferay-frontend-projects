# Session: timeout, session values and consent-aware storage

**Applies when the PR touches:** `modules/apps/frontend-js/frontend-js-web/**/liferay/session.ts`, `**/liferay/util/session.es.js`, `**/liferay/util/{storage,local_storage,session_storage}.js`, `**/liferay/util/cookie/cookie.js`, `portal-web/docroot/html/common/themes/session_timeout.jspf`, `portal-impl/src/com/liferay/portal/action/SessionClickAction.java`, `portal-kernel/**/SessionClicks.java`, `SessionTimeoutConfiguration`/`SessionTimeoutImpl`; code signals `Liferay.Session`, `Liferay.Session.extend(`, `.autoExtend`, `sessionState`, `sessionExpired`, `getSessionValue`, `setSessionValue`, `Liferay.Util.Session.get/set`, `useHttpSession`, `/portal/session_click`, `/portal/extend_session`, `/portal/expire_session`, `localStorage`, `sessionStorage`, `Liferay.Util.LocalStorage`, `Liferay.Util.SessionStorage`, `Liferay.Util.Cookie`, `getCookie`/`setCookie`/`checkConsent`, `CONSENT_TYPE_*`, `COOKIE_TYPES`; portal properties `session.timeout*`, `session.clicks.*`.

## Review checklist

- **Code that touches session timeout UI must handle `Liferay.Session` being undefined** (Remember Me users and some popups). Ask for optional chaining.
- **Long-running editors and wizards: does the author keep the client timer in sync?** If the screen can stay open past `session.timeout` while the user works (typing, drag and drop, background saves), require `Liferay.Session.extend()` on activity or a temporary `autoExtend = true` that is restored on unmount. Otherwise the user gets "session expired" mid-edit and the server session is actively invalidated.
- **Do not reimplement session warnings.** Toasts, countdowns and redirects belong to `Liferay.Session`. Listen to `Liferay.on('sessionExpired', …)` or read `Liferay.Session.sessionState` instead.
- **Changes to `session.ts` or `session_timeout.jspf` have portal-wide side effects:** every page, every tab, guests and SSO redirects. Ask:
  - Is the multi-tab case covered (shared `localStorage` timestamp)?
  - Is SPA navigation covered (`destructor`, the interval cleared on `beforeNavigate`)?
  - Is the Remember Me path covered?
  - Is the FIPS idle timeout covered?
  - Is the change visible to customers who override the JSPF via `bottom-ext.jsp`?
- **`setSessionValue` is a server round trip with persistence.** Check that:
  - the value is small (≤ 1024 chars, otherwise silently dropped);
  - the key is namespaced (module/portlet prefix, e.g. `com.liferay.foo.web_bar`) because the default namespace is shared;
  - it is not called on every keystroke or scroll (debounce it, or use `sessionStorage` if the server never needs it);
  - it does not contain sensitive data (it is persisted in portal preferences);
  - the author knows the value survives logout. If it should not, ask for `{useHttpSession: true}`.
- **Storage: pick the right consent type.** `NECESSARY` is only for things the site cannot work without (auth/session state, security). UI preferences are `FUNCTIONAL` or `PERSONALIZATION`; analytics is `PERFORMANCE`. Reject:
  - calls that omit `type` (they silently bypass consent);
  - code that assumes `setItem` succeeded. It returns `false` without consent, and the next `getItem` returns `null`.
- **Raw `window.localStorage` or `window.sessionStorage`.** The lint rule matches the bare globals; check for `window.` or `globalThis.` access that sidesteps it.
- **Storage keys are global per origin.** Require a module prefix and, when per-user, a user or company id in the key. Per-site state should include the site id.
- **New first-party cookies or storage keys:** ask whether they need an entry in the cookie inventory shown by the cookie banner (`modules/apps/cookies/cookies-impl/.../batch/03-object-entry.batch-engine-data.json`).

## Pitfalls and side effects

- `expire()` is not cosmetic. It calls `/portal/expire_session`, so a client timer that is out of sync kills a valid server session.
- **`getSessionValue` for a key that was never set resolves to the string `'get'`, not `''` or `undefined`.** `SessionClickAction.getValue()` passes `cmd` as the default value to `SessionClicks.get(request, key, cmd)` (`SessionClickAction.java`, `getValue`). Non-serialized values always come back as strings, and `'false'` is truthy. Ask callers to compare against expected values explicitly, or to store JSON objects (the `serialize://` path) so that "missing" is distinguishable.
- Session values written without `useHttpSession` are stored in portal preferences. For signed-in users that means database writes per call.
- Without consent, storage `setItem` is a silent no-op. Features then "forget" state only for users who rejected optional cookies, which is hard to reproduce in QA.
- The cookie inventory entry for `LFR_SESSION_STATE_userID` still describes a cookie, but master stores it in `localStorage` (`session.ts:51-52`, `_setTimestamp`).

## Unconfirmed

> **⚠️ REVIEW-FLAG [uncertain]:** Code reading says `getSessionValue('neverSetKey')` resolves to `'get'`, because the request's `cmd` is used as the default value. This looks like a long-standing bug rather than intended behavior. Confirm it at runtime before citing it in a review, and consider filing a fix. Evidence: `portal-impl/src/com/liferay/portal/action/SessionClickAction.java` (`getValue`: `SessionClicks.get(httpServletRequest, key, cmd)`), `portal-kernel/.../SessionClicks.java:27-50`. Old guideline said: "retrieves string data from the user's session" (`guidelines/dxp/session.md`).

> **⚠️ REVIEW-FLAG [uncertain]:** `checkConsent` allows access when the `CONSENT_TYPE_*` cookie is absent. Whether that cookie is pre-set to `'false'` before the user decides depends on cookie banner configuration (explicit consent mode, which is itself marked deprecated). I did not verify the effective default behavior at runtime. Evidence: `frontend-js-web/.../liferay/util/cookie/cookie.js` (`checkConsent`), `cookies-api/.../CookiesPreferenceHandlingConfiguration.java:72-75`. Old guideline said: nothing on consent.

> **⚠️ REVIEW-FLAG [policy]:** Whether new first-party cookies or `localStorage` keys must be registered in the cookie inventory (`cookies-impl/.../03-object-entry.batch-engine-data.json`) is a process question that needs human confirmation. The existing `LFR_SESSION_STATE_userID` entry is already stale. Evidence: `03-object-entry.batch-engine-data.json:88-94`. Old guideline said: nothing on this.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/session.md`. Grep it for the term you need; do not read it whole.
