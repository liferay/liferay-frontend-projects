# Theme bleeding: keeping admin UI, product themes and customer themes apart

Reference for `theme-bleeding.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: guidelines/dxp/how_to_minimize_bleeding_themes.md -->

## What the reviewer needs to know

### Which theme styles which page

- Site pages use the layout's theme. The default is Classic (`default.regular.theme.id=classic_WAR_classictheme`), or Prism when `LPD-57922`/`LPD-84497` is on (`portal-impl/.../ThemeFactoryUtil.java:31-37`). It can be a customer theme, Dialect, or a **Theme CSS client extension** that replaces `clay.css` and `main.css` (`ClientExtensionsServicePreAction.java:71-82`).
- The control panel uses the **Admin** theme (`control.panel.layout.regular.theme.id=admin_WAR_admintheme`, `<control-panel-theme>true`). The site theme's CSS is not loaded there, and style book values are skipped (`StyleBookScopedCSSVariablesProvider.java:121-125`).
- So bleeding in master is mainly about **admin UI rendered inside site pages**: the control menu, product menu, add panel, page editor sidebars and toppers, style book editor, omni search, quick access, and modals and dropdowns opened from them. It is also about **portlet CSS** that a module adds to every page where its portlet is placed.

### The cadmin mechanism (still the way admin UI is isolated)

- `frontend-css-cadmin-web` registers `CadminTopHeadDynamicInclude` on `top_head.jsp#pre`. For **signed-in users only**, it writes `<link id="liferayCadminCSS" href=".../frontend-css-cadmin-web/clay_admin.css">`. `clay_admin.scss` imports Clay's `cadmin.scss` plus a few extras.
- `cadmin.scss` (`clay-css/src/scss/cadmin.scss`) wraps a full Clay component set in `html#{$cadmin-selector} { .cadmin { ... } }`, with `$cadmin-selector: ':not(#__):not(#___)'` (`cadmin/variables/_globals.scss:51`). That adds **two ID-level specificity points** to every cadmin rule. `cadmin/components/_reboot.scss` resets every HTML element inside `.cadmin`.
- Load order on a site page: `clay_admin.css` (`#pre`, `top_head.jsp:14`) → theme `clay.css` (`:21`) → portlet CSS (`:108`) → theme `main.css` (`:181`) → layout and portlet custom CSS (`:183-215`) → scoped CSS variables (`#post`, `:229`). cadmin loads **first** and wins on specificity, not order. A theme rule beats cadmin only with `!important` or with a selector of three or more IDs.
- Admin colors come from `--cadmin-*` custom properties (with dark and high-contrast variants), which style books never set (see `css-custom-properties.md`).
- Markup side: the admin chrome root must carry `class="cadmin"`. Examples: `product-navigation-taglib/.../control_menu/page.jsp:17` (`cadmin control-menu-container`), `ProductMenuBodyTopDynamicInclude.java:100` (`cadmin ... lfr-product-menu-panel`), `add_content_body.jsp:18` (`cadmin ... lfr-add-panel`), `portal-web/docroot/html/taglib/ui/quick_access/page.jsp:24`, `GlobalMenu.tsx:126`, `OmniSearch.tsx:200`.
- Module stylesheets for such UI do `@import 'cadmin-variables';` and scope as `html#{$cadmin-selector} .cadmin.<component> { ... }`. Example: `product-navigation-applications-menu-web/.../css/GlobalMenu.scss`. Roughly 140 module `.scss` files use `$cadmin-selector`.
- **React portals escape the `.cadmin` ancestor.** Clay dropdowns, modals, popovers and tooltips render into `document.body` through `ClayPortal`. The page editor passes the class explicitly (`containerProps={{className: 'cadmin'}}` on modals, `menuElementAttrs={{containerProps: {className: 'cadmin'}}}` or `menuElementAttrs={{className: 'cadmin'}}` on dropdowns: `ShortcutModal.js:22`, `CustomCSSField.js:123`, `TopperItemActions.js:311-315`, `common/components/SpacingBox.js:212`). Clay's `Provider` has a `theme` prop that adds a class to all portals (`clay-provider/src/Provider.tsx:51-95`, `clay-shared/src/Portal.tsx:62-66`), but no DXP code uses it today.
- The source formatter's upgrade check `UpgradePortletFTLCheck` adds `cadmin` to `portlet.ftl` toppers and icon menus (`modules/util/source-formatter/.../check/UpgradePortletFTLCheck.java`). Customer themes are expected to mark admin chrome in their own templates too.

### Page structure (for scoping advice)

- `portal_normal.ftl` (Classic, Prism, Admin, CMS, unstyled) renders `<html data-color-scheme data-prefers-contrast>` → `body` → quick access → `div.d-flex.flex-column.min-vh-100` → control menu (`nav.cadmin.control-menu-container`) → `#wrapper` → `header#banner`, `#content`, footer. The product menu is injected by a body-top dynamic include as `.cadmin.lfr-product-menu-panel`.
- Every fragment (including widgets placed on content pages) is wrapped in an element whose ID starts with `fragment-` (`fragment-api/.../DefaultFragmentRendererContext.java:32`, `DefaultFragmentEntryProcessorContext.java:44`). Portlets render `.portlet-boundary` > `.portlet` > `.portlet-content` > `.portlet-body`.

## Use cases and how-tos

- **Style a new admin control shown on site pages:**

  ```scss
  @import 'cadmin-variables';

  html#{$cadmin-selector} .cadmin.my-panel {
  	background-color: $cadmin-white; // resolves to var(--cadmin-white)
  	padding: $cadmin-spacer;
  }
  ```

  ```jsx
  <ClayModal containerProps={{className: 'cadmin'}} observer={observer}>...</ClayModal>
  ```

  Check the exact `--cadmin-*` / `$cadmin-*` names in `clay-css/src/scss/cadmin/variables/`.
- **Customer theme or sample code that must not leak into admin UI** (old guideline advice, still valid):
  - Scope site styles to content, e.g. `[id^='fragment-'] a { ... }`. The attribute selector counts as a class (low specificity) and leaves the control menu, product menu and page editor chrome alone. Admin controls rendered *inside* widgets still need case-by-case handling.
  - Do not restyle Clay base classes (`.btn`, `.card`). Add a modifier (`.btn.my-theme-btn`, `.my-theme-btn-primary`). The Clay mixin `clay-button-variant($map)` (`clay-css/src/scss/mixins/_buttons.scss`) generates all states from a Sass map.
  - Style elements through classes (`.my-theme-h1`, `.my-theme-a`), not bare `h1` / `a`, because DXP emits many unclassed elements.
- **Style one portlet's content:** scope under the portlet's root class (e.g. `.portlet-my-app`, or a component root class rendered by the JSP), never at top level.

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [outdated]:** Admin controls on site pages are namespaced with `.cadmin` and get their own `clay_admin.css`. The old guideline's premise that they share global Clay CSS no longer holds for cadmin-scoped UI. Evidence: `frontend-css-cadmin-web/.../CadminTopHeadDynamicInclude.java`, `clay-css/src/scss/cadmin.scss:19`, `product-navigation-taglib/.../control_menu/page.jsp:17`. Old guideline said: "Liferay Portal admin controls use Clay CSS components extensively and aren't namespaced" (`guidelines/dxp/how_to_minimize_bleeding_themes.md`).
> **⚠️ REVIEW-FLAG [gap]:** There is no team guidance on the Clay `Provider` `theme` prop as a way to scope all portals of a React admin app to `cadmin`. DXP passes `className: 'cadmin'` per overlay today, which is easy to forget. Evidence: `clay-provider/src/Provider.tsx:51-95`, `git grep 'theme="cadmin"'` finds nothing outside Clay. Old guideline said: nothing.

## Not carried over

- "This document will outline some methods to minimize bleeding CSS for 7.3" and the "Liferay 7.3 GA6 markup structure" sample (`senna_surface1-screen_5`, `#tooltipContainer`, `.alert-container`) — version-specific. The current structure is summarized above from `portal_normal.ftl`.
- The full Material-style purple button CSS and the `$my-theme-btn-primary` map — tutorial content. Kept as a one-line pointer to `clay-button-variant`.
- The `.btn` ruleset copied from Classic — it shows Classic's values at that time and goes stale.
- The intro quote about upgrading DXP 7.0 → 7.2 — anecdotal.
