# Frontend taglibs: aui, clay, liferay-ui, liferay-frontend

**Applies when the PR touches:** `*.jsp`, `*.jspf`, `*.tag` using `<aui:input`, `<aui:select`, `<aui:form`, `<aui:validator`, `<aui:model-context`, `<aui:field-wrapper`, `<clay:*`, `<liferay-ui:*`, `<liferay-frontend:*`, `<react:component`; `portal-web/docroot/html/taglib/**`; `util-taglib/src/com/liferay/taglib/**`; `util-taglib/src/META-INF/*.tld`; `util-taglib/src/com/liferay/taglib/liferay-aui.xml`; `modules/apps/frontend-taglib/**` (especially `frontend-taglib-clay/src/main/java/**/servlet/taglib/**`, `liferay-clay.tld`, `META-INF/resources/*.js`); Java classes named `*DisplayContext` or `*ManagementToolbarDisplayContext` that build `DropdownItem`, `NavigationItem`, `CreationMenu`, `LabelItem`; JS files named `*PropsTransformer.js`; `propsTransformer=` attributes in JSPs.

## Review checklist

- **New JSP code uses the right tag family.**
  - For layout, buttons, links, alerts, icons, tabs, panels, dropdowns, cards, management toolbars and pagination, expect `clay:*`. Source-formatter already rejects the replaced `aui:`/`liferay-ui:` tags in added lines.
  - Form fields inside an `<aui:form>` that need server-side repopulation, `checkboxNames` handling, model hints or `<aui:validator>` rules are still properly done with `aui:input`/`aui:select`.
  - New React-heavy forms should be React components (`react:component`) rather than piles of `aui:input` with AlloyUI scripts.
- **Escaping of user data passed to tags.** If `label`, `title`, `placeholder`, `helpMessage` (localized), `prefix`/`suffix`, a dynamic attribute on `aui:input`, or `name`/`value`/`label` on `clay:checkbox`/`radio`/`toggle` carries user-controlled content, ask for `HtmlUtil.escape`/`escapeAttribute` at the call site. These paths are not escaped (security).
- **`label=""` without another accessible name.** The control falls back to `title` = formatted `name`, which is rarely a good accessible name. Ask for a real label (visually hidden if needed) or a meaningful `title`/`aria-label`.
- **Validators actually take effect.**
  - The input is inside `<aui:form>`.
  - The rule name exists (watch for typos like `digit` or `maxlength`).
  - Server-side validation exists too.
  - For `name="custom"`, the body is a function expression and does not interpolate unescaped Java strings into JavaScript.
- **Hidden value overrides.** A new `<aui:input>` inside `<aui:model-context bean>`, or with `bean`, whose `name` matches a bean property shows the bean or request value, not the `value` attribute. Ask whether that is intended, or whether `ignoreRequestValue` is needed.
- **`type` added to a model-bound input.** Adding `type` to an input that relied on `model` + `field` turns off `liferay-ui:input-field`, model-hint validators (`required`, `maxLength`, ...), and localized handling. Ask the author to carry those over explicitly.
- **JS targeting radios by id.** Radio ids are generated unless `id` is passed. JavaScript or tests that use `#<ns>fieldName` on a radio break.
- **Clay `name`/`id` namespacing.** For `clay:checkbox`, `clay:radio`, `clay:toggle` (and `clay:select` with `useNamespace="<%= false %>"`), check that the author namespaced the name (`liferayPortletResponse.getNamespace() + "x"`). Otherwise the portlet won't see the parameter, depending on the portlet's `requires-namespaced-parameters`.
- **`propsTransformer` wiring.**
  - The value uses the `{Export} from module-web` form.
  - The export is added to the module's `index.js`.
  - The module's `package.json`/bnd actually builds and serves it.
  - The transformer spreads the incoming props and does not drop server-provided ones.
  - Asking for `defaultEventHandler` in new code is wrong. It is deprecated, so use a transformer.
- **Changes to a taglib's output** (`portal-web/docroot/html/taglib/**`, `util-taglib/**/aui/*`, `frontend-taglib-clay/**/servlet/taglib/*Tag.java`, any TLD) affect every caller.
  - `aui:input` alone has about 5200 call sites in master, plus customer JSPs, themes, CSS selectors (`.input-text-wrapper`, `.field`, `.toggle-switch`, `.form-group`), Selenium/Playwright locators, and JSP or dynamic-include customizations.
  - Ask for: the reason for the change, a search of master for selectors and JS that depend on the old markup, a note for the breaking-changes doc (or LPD) if markup, attribute names or defaults change, and tests in `util-taglib/test` or the clay sample (`frontend-taglib-clay-sample-web`) if one applies.
- **TLD and API compatibility.**
  - Removing or renaming a TLD attribute breaks compilation of every JSP that uses it, including customer modules.
  - Deprecate in the `<description>` instead, and keep accepting the attribute.
  - For `aui`, keep `liferay-aui.tld`, `liferay-aui.xml`, `Base*Tag` and `init.jsp` consistent.
  - New methods on exported clay interfaces (`ManagementToolbarDisplayContext`, `VerticalCard`, ...) must be `default`, with a `packageinfo` bump.
- **Clay version changes.** A PR that changes an `@clayui/*` version in one module only gets reverted by source-formatter. Upgrades go to `frontend-js-clay-web/package.json` first, then every consumer, then `modules/yarn.lock`.
- **Deprecated delegates.** Flag new `aui:input type="editor"` (it uses deprecated `liferay-ui:input-editor`; use `liferay-editor:editor`), new `aui:col`/`aui:row`, and new `liferay-ui:tabs`/`panel`/`section`.

## Pitfalls and side effects

- `aui:input` request repopulation reads the **non-namespaced** request parameter `name` in the portlet request. A render URL that carries a parameter with the same name pre-fills the field.
- `fieldParam` changes the submitted `name` only for `textarea` (`page.jsp:322`) and model inputs (`InputTag.getInputName`). For the editor it is the editor's name. For a plain `<input>` it only acts as a value source.
- `timeZone` `nullable`/`daylight` are dynamic attributes parsed with `GetterUtil.getBoolean`, and `daylight` is ignored by `input_time_zone/page.jsp`.
- Textarea `resizable` with stored dimensions writes `title` text into the `style` attribute (`page.jsp:322` concatenates `+ title +` inside `style`). This is a latent bug, so don't copy the pattern.
- The prefix/suffix suffix wrapper lacks the `input-group-item` class (`page.jsp:376`). Customers may already style around that, so fixing it is a markup change.
- Clay tags that switch to React add an extra wrapper `<div>` (`hydratedContainerElement`) and render on the client. Adding `additionalProps` or `propsTransformer` to an existing `clay:button`/`clay:link`/`clay:select` changes its DOM structure and timing (hydration), and selectors or tests may break.
- `ClayTagContextContributor` (the exported `servlet/taglib/contributor` package) and the `contributorKey` attribute have no consumer in master: `ClayTagContextContributorsProvider.getClayTagContextContributors` has no callers. Don't let new code depend on them.
- Taglib JSPs in `portal-web` can be overridden by customers. Renaming a request attribute (`aui:input:*`) or a local variable in `init.jsp`/`init-ext.jspf` breaks those overrides even when the visible markup stays the same.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** The Clay upgrade procedure (ncu on `@clayui/*`, `ant format-source-all`, `yarn` in `modules`, `yarn-deduplicate`) was not re-verified as current team practice. The source of truth is now `frontend-js-clay-web/package.json`, and `modules/yarn.lock` still exists. Evidence: `ls modules/yarn.lock`, `JSONPackageJSONDependencyVersionCheck.java`. Old guideline said: "Update all `@clayui/*` and `clay-*` dependencies in `frontend-taglib-clay`'s package.json ... Navigate to `./portal-impl` and run `ant format-source-all`" (`guidelines/dxp/frontend_taglib_clay.md`).

> **⚠️ REVIEW-FLAG [uncertain]:** `liferay-aui.xml` marks `aui:a`, `aui:alert`, `aui:button` and `aui:button-row` as deprecated (7.4), but `liferay-aui.tld` does not. Source-formatter bans `aui:a`/`aui:alert` but not `aui:button`. It is unclear whether `aui:button` is officially discouraged in new code, and whether the XML still drives generation. Evidence: `util-taglib/src/com/liferay/taglib/liferay-aui.xml:12,90,133,226` vs `util-taglib/src/META-INF/liferay-aui.tld:14`, `source-formatter.properties:1058-1071`. Old guideline said: nothing (not covered).

> **⚠️ REVIEW-FLAG [uncertain]:** The AlloyUI FormValidator behavior (unknown rules ignored, non-required rules skipped on empty fields, ARIA attributes) was checked against upstream `alloy-ui` 3.1.0 source in the local yarn cache. Liferay ships the fork `3.1.0-deprecated.132`, which may differ. Evidence: `modules/apps/frontend-js/frontend-js-aui-web/build.gradle:10`, `aui-form-validator.js` `validatable()` and the per-field rule loop (`isFunction(rule)` guard). Old guideline said: nothing (not covered).

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/taglibs.md`. Grep it for the term you need; do not read it whole.
