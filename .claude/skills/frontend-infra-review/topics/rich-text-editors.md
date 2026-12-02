# Rich text editors (CKEditor 5, CKEditor 4, AlloyEditor)

**Applies when the PR touches:** `modules/apps/frontend-editor/**` (`frontend-editor-api`, `frontend-editor-taglib`, `frontend-editor-ckeditor-web`, `frontend-editor-alloyeditor-web`, `frontend-editor-ckeditor4-sample-web`, `frontend-editor-ckeditor5-sample-web`); `portal-kernel/src/com/liferay/portal/kernel/editor/**`; `util-taglib/**/InputEditorTag.java`; any JSP using `<liferay-editor:editor`, `<liferay-editor:input-localized`, `<liferay-editor:resources`, `<liferay-ui:input-editor`; JS importing from `frontend-editor-ckeditor-web` (`CKEditor5ClassicEditor`, `CKEditor5BalloonEditor`, `ClassicEditor`, `BalloonEditor`, `Editor`, `InputLocalized`, `LiferayEditorConfig`, `TEditor`, `EEditorConfigPreset`) or from `@ckeditor/ckeditor5-*`, `ckeditor5`, `ckeditor5-premium-features`, `ckeditor4`, `ckeditor4-react`, `liferay-ckeditor`, `alloyeditor`; Java implementing `EditorConfigContributor`, `EditorOptionsContributor`, `EditorConfigTransformer`, `EditorRenderer`, `EditorEmbedProvider`; code signals `editorName=`, `configKey=`, `toolbarSet=`, `editor.name=`, `editor.config.key=`, `ckeditor:ready`, `editorTransformerURLs`, `loadEditorClientExtensions`, `editorConfigTransformer`, `licenseKey`, `CKEditor5Configuration`, `FeatureFlags['LPD-11235']`, `isEnabled("LPD-11235")`; portal properties `editor.wysiwyg.*`; client extension type `editorConfigContributor`.

## Review checklist

- **New editor usage targets CKEditor 5.** New JSPs should use `editorName="ckeditor5_classic"` or `"ckeditor5_balloon"`, or `<liferay-editor:input-localized>`. New React code should use `CKEditor5ClassicEditor`/`CKEditor5BalloonEditor`. Push back on new `ckeditor`, `ckeditor_classic`, `ballooneditor`, `alloyeditor*`, `<liferay-ui:input-editor>` or `ckeditor4/Editor` usage unless it sits inside an existing `LPD-11235` branch.
- **Migrations must keep both paths behind `LPD-11235`** until the flag is removed. Check that:
  - the CKEditor 4 branch is untouched;
  - the CKEditor 5 branch posts the same parameter name and format, so the server-side `ParamUtil` reads, sanitization and storage are unchanged;
  - existing content (CKEditor 4 HTML, BBCode, Creole) round-trips.
  - Ask for a test or manual test plan with the flag on and off.
- **The CKEditor 4 JSP contract does not exist in CKEditor 5.**
  - `ckeditor.jsp` exposes `window[namespace + name]` with `getHTML()`, `setHTML()`, `create()`, `dispose()`, … and honors `onChangeMethod`, `onInitMethod`, `onBlurMethod`, `onFocusMethod`, `toolbarSet`, `showSource`, `resizable` and `placeholder`.
  - `ckeditor5_*.jsp` read only `contents`, `data`, `disabled`, `formInputEnabled` and `formInputName`.
  - Inline JS that calls `window['<portlet:namespace />editor'].getHTML()`, or taglib callbacks, silently stops working after switching to `ckeditor5_*`. Ask how the value reaches the form: `formInputEnabled="<%= true %>"` + `formInputName`, or `ckeditor:ready` + `editor.getData()`.
- **`EditorConfigContributor` targeting.** Check that:
  - the contributor sets the narrowest criteria that work (`editor.config.key` + `editor.name`, plus `jakarta.portlet.name` when portlet-specific). A contributor with only `editor.name=ckeditor5_classic` changes every CKEditor 5 classic instance in the portal;
  - it uses the right `editor.name` for the engine. CKEditor 4 config keys (`toolbar_*`, `extraPlugins` strings) mean nothing to CKEditor 5 (`toolbar.items`, plugin arrays) and vice versa;
  - it modifies the JSON in place without clobbering keys set by less specific contributors (merge, don't replace `toolbar`).
- **`configKey` is an extension point.** Renaming or removing a `configKey` on an existing `<liferay-editor:editor>` breaks customer contributors and CXs targeting it. Treat it like a public API, and keep it or document the change.
- **Editor names are an extension point.** `editorName` values appear in customer `portal-ext.properties` (`editor.wysiwyg.*`) and in CX `editorNames`. Do not rename them, and keep reading the existing property keys when moving a JSP.
- **Client Extension contract.** Changes to `loadEditorClientExtensions`, the `editorTransformerURLs` key or `@liferay/js-api/editor` are breaking for deployed CXs. Ask for backwards compatibility and a `js-api` release note. For CKEditor 5 upgrades (49.x today), a CX that imports `@ckeditor/ckeditor5-*` from the import map must keep working: no removed packages from `exports` / `_MODULE_NAMES`.
- **No bundling a second CKEditor 5.** A module adding `ckeditor5` or `@ckeditor/ckeditor5-*` dependencies must consume the shared exports: no local copy, no `ckeditor5` CDN build. Check `node-scripts.config.js` and the built output if in doubt.
- **CKEditor 5 upgrades are coordinated.** All `@ckeditor/*`, `ckeditor5`, `ckeditor5-premium-features` versions in `frontend-editor-ckeditor-web/package.json`, and in every module that lists them, must move together (version alignment preflight). The import map list in `CKEditor5DynamicJSImportMapsContributor._MODULE_NAMES` must match `exports`. Upgrades have been reverted before (LPD-108197, Oct 2026), so ask for the sample module (`frontend-editor-ckeditor5-sample-web`) and Playwright coverage.
- **License key handling.** Premium features depend on `CKEditor5Configuration.licenseKey`. Do not hardcode keys in JS, do not log them, and do not make features unconditionally on. Gate them through the contributor flags (`showPasteFromOfficeEnhanced`, `showSourceEditingEnhanced`).
- **Security.** Editor output is HTML. Persisting it must go through the app's existing server-side sanitization. Do not trust client-side filtering (CKEditor 5 GHS `htmlSupport`, source editing, `html-embed`). Enabling `SourceEditing`, `HtmlEmbed` or broad `htmlSupport.allow` in a config widens XSS surface. Ask who can edit and where the content renders.
- **SPA and teardown.** React editors are unmounted by `render()` on portlet destroy. Hand-instantiated editors (`BaseCKEditor5ClassicEditor.create(...)` or `<liferay-editor:resources>` + global APIs) must be destroyed on `destroyPortlet`/unmount. Otherwise they leak and keep `Liferay.on` listeners alive.

## Pitfalls and side effects

- An unknown `editorName` (typo, or a module not deployed) silently falls back to `editor.wysiwyg.default` (`ckeditor`, i.e. CKEditor 4), not an error.
- A broad `EditorConfigContributor` (only `editor.name`) changes editors in unrelated apps, including customer pages.
- CKEditor 5 output differs from CKEditor 4 output (markup normalization, GHS filtering). Saving old content in CKEditor 5 can strip unsupported markup. Check content compatibility on migration.
- CX transformers run asynchronously before the CKEditor 5 editor mounts (`loading` state in `BaseEditor.tsx`). Code that expects the editor synchronously after render breaks when a CX is deployed.
- The `editor.wysiwyg.*` keys look like file paths but are plain property names. Moving or renaming the JSP does not change the key, and changing the key breaks customer overrides.

## Unconfirmed

> **⚠️ REVIEW-FLAG [policy]:** Whether reviewers should *reject* any new CKEditor 4/AlloyEditor usage outside `LPD-11235` branches, and what the removal timeline for the flag is, needs human confirmation. The code only shows the flag is of type `deprecation`. Evidence: `portal.properties:7436`; about 130 files branching on `LPD-11235`. Old guideline said: "As we're moving towards a single editor module…" (`guidelines/dxp/rich_text_editors.md`).

> **⚠️ REVIEW-FLAG [uncertain]:** `FFBalloonEditorConfiguration.enable()` (default `false`, no UI) exists in `frontend-editor-ckeditor-web`. I did not establish what it gates or whether it is still in use. Evidence: `frontend-editor-ckeditor-web/.../configuration/FFBalloonEditorConfiguration.java`. Old guideline said: nothing on this.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/rich-text-editors.md`. Grep it for the term you need; do not read it whole.
