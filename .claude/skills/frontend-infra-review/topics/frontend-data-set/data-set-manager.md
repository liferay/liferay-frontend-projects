# Data Set Manager

**Applies when the PR touches:** `modules/apps/frontend-data-set/frontend-data-set-admin-web/**`, the `L_DATA_SET*` object definitions (`frontend-data-set-impl/.../batch/01-object-definition.batch-engine-data.json`), upgrade processes in `frontend-data-set-impl/.../upgrade/`, `CustomFDSSerializer`.

## Review checklist

- **Object definition changes need upgrades.** Adding or renaming fields in `L_DATA_SET*` requires:
  - batch-data changes;
  - an upgrade process for existing entries (see `frontend-data-set-impl/.../upgrade/`);
  - keeping the Data Set Manager UI and `CustomFDSSerializer` in sync.
- **Existing custom data sets keep rendering.** Customers' data sets and imported copies are stored data. A change in how the manager writes entries must still let `CustomFDSSerializer` read the old ones.
- **Tests:** ask for the `frontend-data-set-admin-web` Playwright suites when the manager or import changes.

Background, how-tos, gap notes and outdated-guideline notes: `topics/reference/frontend-data-set/data-set-manager.md`. Grep it for the term you need; do not read it whole.
