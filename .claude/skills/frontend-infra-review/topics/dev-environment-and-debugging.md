# Development environment, runtime toggles and debugging

**Applies when the PR touches:** `portal-impl/src/portal.properties` or `portal-impl/src/portal-developer.properties` keys `javascript.*`, `theme.*.fast.load*`, `combo.*`, `minifier.*`, `strip.*`, `layout.template.cache.enabled`, `template.engine.cache.enabled`, `com.liferay.portal.servlet.filters.{strip,etag,header,gzip,themepreview,aggregate}.*`, `feature.flag.*`; `build.properties` `nodejs.*`; `portal-impl/src/com/liferay/portal/minifier/**`, `portal-impl/src/com/liferay/portal/servlet/ComboServlet.java`, `portal-impl/src/com/liferay/portal/servlet/filters/{strip,aggregate}/**`, `portal-kernel/.../frontend/source/map/FrontendSourceMapUtil.java`, `ServicePreAction.java` fast-load logic; `frontend-js-loader-modules-extender` (`Details` configuration, `JSLoaderTopHeadDynamicInclude`); `frontend-js-web` `FrontendCachingConfiguration`, `SessionTimeoutConfiguration`. Code signals: `process.env.NODE_ENV`, `console.log|info|debug|warn|error`, `MinifierUtil`, `isThemeJsFastLoad`, `js_fast_load`, `css_fast_load`, `explainResolutions`, `logLevel`, `exposeGlobal`, `configuration.override.`.

## Review checklist

- **New `console.*` calls in shipped code**: `no-console` allows only `warn` and `error` (`modules/frontend-sdk/eslint-plugin/configs/general.js:149`), so `log` is lint's job. For `warn`/`error`, ask whether the user can act on the message. Prefer graceful recovery and UI-level error states, and put diagnostic or deprecation messages behind `process.env.NODE_ENV === 'development'`.
- **Dev-only branches**: they must use the exact literal `process.env.NODE_ENV === 'development'` (or `!== 'production'`) so esbuild can remove them. Remember they never run in CI builds or in Jest (`NODE_ENV=test`). A test cannot cover them, and behavior must not depend on them. A typo makes them silently dead (real example: `ai-creator-openai-web/.../AICreatorModal.tsx:102` compares against `'developm̀ent'`).
- **New code calling `MinifierUtil`, or relying on server-side JS minification**: `MinifierUtil` is deprecated and only handles CSS. Large non-bundled JS (legacy `META-INF/resources/*.js`, top-head resources) ships unminified. Ask for it to go through the node-scripts bundle, or accept the size knowingly.
- **New dependencies on the AMD loader's debug knobs** (`explainResolutions`, `exposeGlobal`, `Liferay.Loader` logging): that configuration is deprecated under `LPD-48372`. Do not build new features or docs on it. `exposeGlobal=true` publishes `define` globally and breaks third-party UMD libraries.
- **Changes to defaults of the toggles in the table above, or to `portal-developer.properties`**: `portal-developer.properties` changes every developer's environment and the production-readiness check. A default change in `portal.properties` changes production caching behavior. Ask for the reason and for an upgrade note if production is affected.
- **New frontend toggle added as a portal property**: master has been moving such keys into OSGi configurations (System Settings), for example session auto-extend. Ask whether a configuration interface fits better (company or instance scope, editable at runtime).
- **Changes to `ServicePreAction` fast-load logic, `ComboServlet` caching or `FrontendSourceMapUtil`**: these affect every page. Ask for testing with `javascript.fast.load` both on and off, and with `combo.check.timestamp` on and off.

## Pitfalls and side effects

- `js_fast_load` / `css_fast_load` are stored in the session (`SessionParamUtil`). After testing with `=0`, the session keeps that mode until it is reset or ends.
- `combo.check.timestamp=false` (the production default) caches combined responses forever. A developer who hot-swaps a file under a running production-like portal sees stale content.
- Production bundles ship source maps (`.js.map`) and the `.ts`/`.tsx` sources, publicly reachable under the module web context. Do not put secrets or internal-only comments in frontend sources.
- `theme.images.fast.load.check.request.parameter=true` gives a false sense of control: `images_fast_load` is ignored (`ServicePreAction.java:1463-1466`).
- Disabling the AMD loader feature flag (`LPD-48372`) removes `window.__CONFIG__`, `Liferay.Loader` and the AMD bridges' runtime. Code still using `Liferay.Loader.require` breaks.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** The team logging stance ("Log as little as possible. Recover gracefully (and preferably silently) from errors", with `warn`/`error` used sparingly and only for actual problems) is a team convention. Lint enforces only the `log` ban. Confirm it still holds. Evidence: `modules/frontend-sdk/eslint-plugin/configs/general.js:149`. Old guideline said: "Log as little as possible. Recover gracefully (and preferably silently) from errors." (`guidelines/dxp/debugging.md`).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/dev-environment-and-debugging.md`. Grep it for the term you need; do not read it whole.
