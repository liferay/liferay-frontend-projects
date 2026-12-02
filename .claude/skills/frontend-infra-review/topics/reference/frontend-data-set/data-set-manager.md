# Data Set Manager

Reference for `data-set-manager.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: placeholder. Part of the frontend-data-set topic; start at README.md. -->

## What the reviewer needs to know

The Data Set Manager (`frontend-data-set-admin-web`) is the admin app that creates and edits **custom data sets**: `L_DATA_SET` object entries and their related entries ([`data-set-kinds.md`](data-set-kinds.md)). It also imports system data sets ([`importing.md`](importing.md)). `CustomFDSSerializer` turns those entries into component props ([`architecture.md`](architecture.md)), and the Data Set fragment places them on pages ([`fragment.md`](fragment.md)).

## Flags from Review checklist

> **⚠️ REVIEW-FLAG [gap]:** The Data Set Manager is not described yet. Still to write:
>
> - its screens (data set list, views and sections, filters, actions, sorts, the creation menu);
> - how each screen maps to `L_DATA_SET*` entries and relationships;
> - permissions;
> - export and import of data sets between environments;
> - how snapshots and user configurations relate to it;
> - its Playwright coverage.
>
> Evidence: `modules/apps/frontend-data-set/frontend-data-set-admin-web/`.
