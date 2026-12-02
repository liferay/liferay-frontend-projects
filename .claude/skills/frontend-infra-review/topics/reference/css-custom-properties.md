# CSS custom properties, frontend tokens and style books

Reference for `css-custom-properties.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/how_to_use_css_custom_properties.md -->

## What the reviewer needs to know

### Where custom properties come from

1. **Clay "custom properties" flavor** (`clay-css/src/scss/_atlas-custom-properties.scss`). The `$c-root` map (`atlas-custom-properties/variables/_c-root.scss`, about 520 properties) is written to `:root`. Values use `light-dark(light, dark)`, and the map sets `color-scheme: light`. Sass variables point at them (`$primary: var(--primary)`, `atlas-custom-properties/variables/_globals.scss:187`). Used by the **Prism** and **CMS** themes (`src/css/clay.scss`).
2. **Classic / Dialect**: Clay Atlas compiled with plain Sass values, then `src/css/custom_properties/_custom_properties_set.scss` reads custom properties with Sass fallbacks, e.g. `background-color: var(--body-bg, $body-bg)` and `padding-bottom: var(--aspect-ratio-4-to-3, 75%)`. Dialect defines Classic's names as aliases of its own tokens in `dialect/_classic_style_book_compat.scss` (`--primary: var(--color-brand-primary)`, ...). That is the existing pattern for keeping old variable names working.
3. **cadmin (admin UI on site pages)**: `$cadmin-c-root` / `$cadmin-c-dark` / `$cadmin-c-high-contrast` (`clay-css/src/scss/cadmin/variables/_c-root.scss`, `cadmin/components/_root.scss`) are written as `--cadmin-*` under `html:not(#__):not(#___):root .cadmin`. There are variants for `[data-color-scheme='dark']`, `[data-prefers-contrast='more']`, `prefers-contrast: more` and `forced-colors`. Style books never set `--cadmin-*`, so admin UI does not take site styling.
4. **Frontend token definitions** (`WEB-INF/frontend-token-definition.json`). These are the tokens a style book can edit. The JSON schema is `frontend-token-definition-api/.../frontend-token-definition.schema.json`: categories → sets → tokens, with `name` (required), `type` (`Boolean|Integer|Number|String`), `defaultValue`, `editorType` (`ColorPicker|Length`), `label` (language key), `validValues`, and `mappings` (required, `[{type: "cssVariable", value: "<name without -->"}]`; only `cssVariable` is used, `FrontendTokenMapping.TYPE_CSS_VARIABLE`). Sources (`FrontendTokenDefinitionRegistryImpl.java`):
   - Theme bundles: a bundle with both `WEB-INF/liferay-look-and-feel.xml` and the JSON. Today that is Classic (274 tokens), Prism (274), Dialect (601) and CMS (116). The definition ID is the JS-safe theme ID (`classic_WAR_classictheme`, ...). Theme type is `bundle`, priority 300.
   - Global: a bundle with the JSON but no look-and-feel. Today that is only `frontend-js-clay-web` (129 Clay tokens such as `colorPrimary` → `--primary`). The definition ID is the bundle symbolic name, priority 100. These tokens appear only when feature flag **`LPD-84497`** ("Clay's Global Frontend Token Definitions", default `false`, `portal.properties:7087`) is on (`FrontendTokenDefinitionRegistryImpl.java:139-170`).
   - Theme CSS client extensions: `ThemeCSSCET.getFrontendTokenDefinitionJSON()`, keyed by the CET external reference code, validated against the schema at registration.
   - Custom tokens defined in a style book itself (`StyleBookEntryLocalServiceImpl.updateFrontendTokenDefinition`, definition ID `StyleBookConstants.FRONTEND_TOKEN_DEFINITION_ID_CUSTOM`, priority 500).

### How token values reach the page

- `ScopedCSSVariablesTopHeadDynamicInclude` (`frontend-css-variables-web`) writes one `<style data-senna-track="temporary">`. It contains every `ScopedCSSVariablesProvider` OSGi service (`frontend-css-variables-api`), ordered by `service.ranking`, each as `<scope> { --name: value; }`.
- `DefaultThemeScopedCSSVariablesProvider` (`frontend-token-definition-impl`, ranking `Integer.MAX_VALUE`, emitted first) writes the **defaults** of the layout's token definition at `:root`. The definition is resolved per layout in this order: Theme CSS CET on the layout, on the master layout, on the layout set, then the theme bundle.
- `StyleBookScopedCSSVariablesProvider` (`style-book-service`) then writes the layout's default **style book values** at `:root`, so they override the defaults. It writes nothing on control panel groups and layouts, or when `styleBookEntryPreview` is set (`StyleBookScopedCSSVariablesProvider.java:115-131`).
- When several definitions map to the same CSS variable, keys are sorted by priority (global 100 < theme/legacy 300 < custom 500) and the higher one wins (`_getSortedKeys`, `:138-180`).

### How style book values are stored (the compatibility contract)

- `StyleBookEntry.frontendTokensValues` is JSON keyed by `"<tokenDefinitionId>:<tokenName>"` (`FrontendTokensValuesUtil.getFrontendTokensValuesKey`). Each value is `{value, cssVariableMapping, tokenDefinitionId, name?}`. The style book editor (`style-book-web/.../style-book-editor/FrontendTokenSet.js:62-76`) **copies the CSS variable name into `cssVariableMapping` at save time**. When one token is linked to another, it stores `name` and a literal `value: "var(--<linked mapping>)"`.
- At render time `StyleBookScopedCSSVariablesProvider` uses the **stored** `cssVariableMapping`, not the current definition. A saved style book keeps emitting whatever variable name was current when it was saved.
- Style books are exported and imported with a `frontend-tokens-values.json` (`StyleBookEntryImpl.java:68,89`), and 19 such files are committed (site initializers, samples). Customer LARs and site initializers carry the same keys.
- Upgrade `style-book-service/.../upgrade/v1_10_0/StyleBookEntryFrontendTokensValuesUpgradeProcess.java` rewrote old un-namespaced keys to `<definitionId>:<name>`. That is the precedent for fixing stored values with an upgrade process.
- Page editor common styles store token names and render them as `var(--<cssVariable>)` (`layout-api/.../CommonStylesUtil.java:465-478`). Spacing renders as `var(--spacer-N, <rem>)` (`:486-498`). Fragment configuration fields bound to tokens render `var(--<mapping>)` (`FragmentEntryConfigurationParserImpl.java:415-426`). So the CSS variable names and the `--spacer-0..10` set are referenced from saved page data, not only from theme CSS.

### Dark/light mode and contrast

- Every bundled theme's `portal_normal.ftl` (and `_unstyled` `portal_pop_up.ftl`) sets `<html data-color-scheme="..." data-prefers-contrast="...">`. The color scheme comes from the session click `com_liferay_application_list_taglib_SideNavigationColorScheme` (default `light`), and contrast from `ACCESSIBILITY_SETTING_HIGH_CONTRAST` (`frontend-theme-classic/src/templates/portal_normal.ftl:5-10`). The user toggles it with `UnifiedSidebarColorSchemeButton.tsx` (`frontend-js-components-web`).
- Feature flag **`LPD-57922`** ("Dark and Light Mode", type `release`, default `false`) gates the experience. Prism declares it in `liferay-plugin-package.properties`.
- The stylelint rule `liferay/no-hardcoded-colors` (`modules/frontend-sdk/stylelint-plugin/rules/no-hardcoded-colors.js`) rejects hex/`rgb()`/`hsl()` literals outside `var()`, `light-dark()` and `url()`. Existing violations are baselined in `modules/frontend-sdk/node-scripts/util/format/stylelint/suppressed_errors.txt`. `node-scripts format` runs it, so new violations show up in CI. Do not comment on it by hand.

## Use cases and how-tos

- **Make module CSS follow the site theme and style book:** read the token-mapped variable with a fallback, e.g. `color: var(--brand-color-1, #{$primary});`. Do not hardcode or rely on the Sass variable alone.
- **Make admin UI follow dark mode and contrast:** scope under `html#{$cadmin-selector} .cadmin` and use `var(--cadmin-<name>)`. The values switch automatically with `data-color-scheme` / `data-prefers-contrast`.
- **Rename a token-mapped variable safely:** emit both names for at least one release, e.g. in the theme's `_custom_properties_set.scss` or a compat file: `:root { --old-name: var(--new-name); }` (or the reverse, depending on which one style books write). Plan an upgrade process to rewrite stored `cssVariableMapping` values.
- **Read or set a variable from JS:** `getComputedStyle(element).getPropertyValue('--x')` (inherited value) or `element.style.setProperty('--x', value)` (inline). The style book editor preview uses the latter on the preview root (`LayoutPreview.js:43`).
- **Customize from a customer theme or Theme CSS CET:** ship a `frontend-token-definition.json` with `cssVariable` mappings. Tokens appear in the style book editor for layouts using that theme or CET.

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [outdated]:** Classic no longer ships `custom_properties/_custom_properties_variables.scss`. Only `_custom_properties_set.scss` remains, and the customizable list now lives in `frontend-token-definition.json`. Evidence: `git ls-files modules/apps/frontend-theme/frontend-theme-classic/src/css/custom_properties`. Old guideline said: "Copy the custom_properties folder into your theme ... `@import 'custom_properties/custom_properties_variables';`" (`guidelines/dxp/how_to_use_css_custom_properties.md`).
> **⚠️ REVIEW-FLAG [outdated]:** Style book CSS variables are no longer experimental. They are stored customer data with upgrade processes, headless APIs (`headless-admin-site` `StyleBook` DTO) and export/import. Evidence: `style-book-service/.../upgrade/v1_10_0/`, `headless-admin-site-impl/.../StyleBookResourceImpl.java`. Old guideline said: "these styles might be subject to changes so we don't recommend to using them in production" (`guidelines/dxp/how_to_use_css_custom_properties.md`).
> **⚠️ REVIEW-FLAG [gap]:** Dark/light mode (`LPD-57922`), the `cadmin` token set and high contrast are new, and this file only covers them from the custom property side. A dedicated topic on color schemes (how `data-color-scheme` is set and persisted, which themes support it, how to test it) is missing. Evidence: `clay-css/src/scss/cadmin/components/_root.scss`, `frontend-js-components-web/.../UnifiedSidebarColorSchemeButton.tsx`. Old guideline said: nothing.

## Not carried over

- The CSS custom properties primer (what they are, `.card { --btn-color: blue }` examples, CodePen links, MDN link) — general web knowledge, not review material.
- "CSS Custom Properties are not supported by Internet Explorer ... be careful using CSS Custom Properties in DXP versions lower than 7.4" and the polyfill note — obsolete. IE is not supported, and master is far past 7.4.
- The IFI-848 epic list of categories (aspect ratios, blockquotes, ...) — superseded by the actual token definitions in each theme's `frontend-token-definition.json`.
- The link to the epic Google Doc — external, cannot verify.
- "Customization Improvement" (`header { --h1-font-size }`) — tutorial content.
