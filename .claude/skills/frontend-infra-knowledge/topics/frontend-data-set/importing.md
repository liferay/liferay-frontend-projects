# Importing a system data set

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** the import of system data sets in the Data Set Manager, `FDSEntryItemImportPolicy`, how the custom serializer resolves proxied items, the ids of items that Java data set components return, and any change to a system data set that may have imported copies.

## How it works

System data sets are defined in code, so admins cannot change them. **Importing** one creates an editable copy as a custom data set with the same name. Because the renderer tries custom data sets first ([`architecture.md`](architecture.md)), the copy then replaces the original wherever that name is rendered, including the JSP the system data set was written for.

The copy takes:

-   the system data set's settings, including the name of its props transformer;
-   one related entry per creation menu item, filter, action, sort and view section.

**Import policies** decide whether each part stays a frozen copy or keeps following the code. The system components declare a policy per group:

| Policy        | The copy stores                                | At render time                         | Admins can                                 |
| ------------- | ---------------------------------------------- | -------------------------------------- | ------------------------------------------ |
| `DETACHED`    | a full copy of each item                       | the copy is used                       | edit freely; code changes no longer arrive |
| `ITEM_PROXY`  | a placeholder per item, keyed by the item's id | the live item from code with that id   | reorder or remove, not edit                |
| `GROUP_PROXY` | one placeholder for the whole group            | the whole live group, at that position | not edit its items                         |

**Defaults:**

-   Creation menu, item actions, bulk actions and filters are `ITEM_PROXY`. Selection filters are proxied; date and client extension filters are copied.
-   Sorts are `DETACHED`.
-   Views and sections are copied.

**Why proxies:** they let admins rearrange and trim what a product screen shows while fixes and new behavior in code still reach them. Copies are used where admins are expected to really edit.

## Pitfalls and side effects

-   **Copies freeze what is detached.** Detached items, views, sections and the props transformer **name** are fixed at import time. Proxied items and the transformer's **code** keep following the product.
-   **Ids are identity.** Changing the id of a proxied item makes it silently disappear from every imported copy.
-   **Renames break copies.** Renaming the system data set or its transformer module breaks the copies that stored the old name.

## Review tips

-   **New importable parts are complete.** A new group or item type must declare a policy, be handled by the import, and be resolved by the custom serializer under all three policies.
-   **Stable ids.** Ask whether any proxied item changed its id.
-   **Ask what copies will show.** For changes to an importable system data set, proxied parts follow the change and detached parts do not.
-   **Renames.** A rename of a system data set or its transformer needs an upgrade process, or a stated breaking change.
