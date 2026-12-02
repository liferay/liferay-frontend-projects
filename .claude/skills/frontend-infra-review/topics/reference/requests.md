# Requests from the browser (`fetch`, headless, CSRF)

Reference for `requests.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/requests.md -->

## What the reviewer needs to know

- **`fetch` from `frontend-js-web`** (`modules/apps/frontend-js/frontend-js-web/src/main/resources/META-INF/resources/liferay/util/fetch.es.js`, also `Liferay.Util.fetch`, `liferay/index.js:248`) is a thin wrapper over native `fetch`. Both paths resolve to the same function (`main/index.js` re-exports `Liferay.__INTERNALS`). What it adds:
  - **Relative URLs.** A URL starting with `/` gets `themeDisplay.getPathContext()` prepended unless it is already there (`fetch.es.js:45-53`). Portal deployments under a context path therefore work. Pass `/o/...`, not `${pathContext}/o/...` built by hand (that is tolerated, but redundant).
  - **Same-origin requests only** (`fetch.es.js:63-75`):
    - sets the header `x-csrf-token: Liferay.authToken`;
    - sets `credentials: 'include'`;
    - appends `doAsUserId` when impersonating.
    - Cross-origin requests get none of these, so the token does not leak to third parties.
  - The caller's `init` wins over the defaults, and caller headers are merged over the CSRF header. Passing `credentials: 'omit'` or overriding `x-csrf-token` disables the protection.
  - **What it does not do:**
    - it does not reject on HTTP errors (4xx/5xx resolve normally);
    - it does not parse JSON;
    - it does not set `Content-Type` or `Accept-Language`;
    - it has no timeout or retry;
    - it does not add `p_auth` as a URL parameter.
- **CSRF on the server.** `portal-impl/src/com/liferay/portal/security/auth/SessionAuthToken.java:170-174` accepts the token either as the `p_auth` parameter or the `X-CSRF-Token` header. Portlet action URLs generated server-side already carry `p_auth`. `createActionURL`/`createPortletURL` (`liferay/util/portlet_url/`) preserve it as a non-namespaced parameter. Struts-style portal actions check it explicitly, e.g. `SessionClickAction` calls `AuthTokenUtil.checkCSRFToken`.
- **Headless APIs (`/o/headless-*`, `/o/c/<object>`)** called from the portal UI rely on the session cookie plus the CSRF header, which the wrapper provides. The UI language is not implied: about 50 callers pass `'Accept-Language': Liferay.ThemeDisplay.getBCP47LanguageId()` explicitly (`git grep "'Accept-Language'"`). There is no shared portal-wide headless client. Apps carry their own helpers:
  - `object-js-components-web/.../utils/api.ts`;
  - `headless-builder-web/.../utils/fetchUtil.ts`;
  - `data-engine-taglib/.../utils/client.es.js`;
  - `data-engine-js-components-web/.../utils/fetch.es.js`, which also checks `Liferay.Session.sessionState`.
- **Form helpers in `frontend-js-web`:**
  - `objectToFormData(obj)` (`liferay/util/form/object_to_form_data.es.js`): nested objects become `parent[child]` keys. Array items are appended repeatedly under the **same key, without `[]`**. `File` is kept as is. Other objects, including `Blob` and `Date`, are recursed into, which yields nothing. `null`/`undefined` become the strings `'null'`/`'undefined'`.
  - `objectToURLSearchParams`, `postForm(form, {data, url})` (sets values on a real `<form>` and submits it through `submitForm`), `setFormValues` and `getFormElement`.
- **Legacy channels still present:**
  - `Liferay.Service(...)` (JSON web services at `/api/jsonws/invoke`, `liferay/liferay.js`), about 20 callers;
  - `A.io.request` (AUI), a handful of callers;
  - `PortletBase#fetch`, deprecated since 7.3 in favor of `Liferay.Util.fetch` (`liferay/PortletBase.es.js:141`).
- **Lint.** `@liferay/portal/no-global-fetch` is `error` in `modules/frontend-sdk/eslint-plugin/configs/portal.js`. It flags a bare `fetch(` call when the file does not import `fetch` from `frontend-js-web`. It does **not** catch `window.fetch(`, `globalThis.fetch(`, `XMLHttpRequest`, or third-party clients.

## Use cases and how-tos

- JSON from a headless endpoint, in the UI language:

  ```js
  import {fetch} from 'frontend-js-web';

  const response = await fetch(`/o/headless-delivery/v1.0/sites/${siteId}/structured-contents?pageSize=20`, {
  	headers: {
  		'Accept': 'application/json',
  		'Accept-Language': Liferay.ThemeDisplay.getBCP47LanguageId(),
  	},
  });

  if (!response.ok) {
  	throw new Error(`Request failed: ${response.status}`);
  }

  const {items} = await response.json();
  ```

- POST JSON: `fetch(url, {body: JSON.stringify(data), headers: {'Content-Type': 'application/json'}, method: 'POST'})`.
- POST to a portlet `MVCResourceCommand` or action: use the server-generated URL (`<portlet:resourceURL>` / `<portlet:actionURL>`, passed as a prop) with `body: objectToFormData(Liferay.Util.ns(portletNamespace, data))`. Portlet parameters must be namespaced unless the portlet sets `requires-namespaced-parameters=false`.
- Non-module scripts (JSP `aui:script`, FreeMarker): `Liferay.Util.fetch(...)`.

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [outdated]:** The old guideline tells authors to pin `frontend-js-web` in `package.json` to the version in its `bnd.bnd` (`"4.0.0"`) and mentions an IE11 `fetch` polyfill. In master, all 219 consumers declare `"frontend-js-web": "*"` (the module is provided by the platform; current `Bundle-Version: 5.0.155`), and the IE compatibility module no longer exists. Evidence: `git grep -hE '"frontend-js-web": ' -- 'modules/**/package.json' | sort | uniq -c`; `ls modules/apps | grep -i compat` (empty). Old guideline said: "make sure ... the version corresponds to the one declared in the `frontend-js-web/bnd.bnd` file" and "a polyfill is also served for Internet Explorer 11" (`guidelines/dxp/requests.md`).
> **⚠️ REVIEW-FLAG [gap]:** There is no portal-wide guidance or shared helper for headless calls from the UI: error shape (`{status, title}` problem JSON), `Accept-Language`, pagination, abort handling. Each app rolls its own (`object-js-components-web/.../utils/api.ts`, `headless-builder-web/.../fetchUtil.ts`, data-engine `client.es.js`). A topic on "calling headless APIs from portal UI" should be written. Evidence: `git grep -lE "export (async )?function (fetchJSON|fetchData|request)\b|class ApiHelper"`. Old guideline said: nothing beyond a JSON example.

## Not carried over

- The IE11 polyfill note. IE support and `frontend-compatibility-ie` are gone (see flag).
- "Visit MDN for fetch". This is generic and not review knowledge.
- Browser detection, from `guidelines/dxp/browser_detection.md`. It moved to `runtime-utilities.md`.
