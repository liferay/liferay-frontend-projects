/**
 * SPDX-FileCopyrightText: © 2026 Liferay, Inc. <https://liferay.com>
 * SPDX-License-Identifier: LGPL-3.0-or-later
 */

/**
 * Public type contracts for Frontend Data Set (FDS) custom visualization
 * modes: the factory a Client Extension exports to show the items of a data
 * set its own way, next to the table, list and cards the data set ships with.
 *
 * The data set owns the data and the Client Extension owns the drawing. The
 * data set fetches, searches, filters, sorts and paginates, then hands the
 * current page of items to the visualization mode, which draws them into the
 * container it is given with plain DOM. No framework crosses the boundary, so
 * the Client Extension may use any or none, and never depends on the version
 * the portal runs.
 *
 * A visualization mode lives as long as the data set shows that page: the
 * data set creates an instance when the mode becomes visible and calls
 * `update()` on it right away, calls `update()` again whenever what it was
 * handed changes while it stays visible, and calls `destroy()` before taking
 * it away. Reloading data, which every search, filter, sort and page change
 * does, takes it away and creates a new one, so nothing kept on the instance
 * outlives a reload.
 */

/**
 * An item of the data set, as the data set's REST endpoint returns it.
 */
export type FDSVisualizationModeItem = Record<string, unknown>;

/**
 * How a visualization mode takes part in the data set's selection, present
 * only when the data set lets its items be selected.
 *
 * An item is identified by the value at `itemsKey`, which is what
 * `selectedValues` holds, and `toggleItem()` takes any item with one, even a
 * page the visualization mode loaded by itself that is not in `items`.
 * `toggleItem()` selects an item that is not selected and clears one that is;
 * with `type` set to `single`, selecting one clears the rest. The data set
 * then calls `update()` with the new selection, so a visualization mode draws
 * what `selectedValues` says rather than what it expects the toggle to have
 * done.
 */
export interface FDSVisualizationModeSelection {
	readonly itemsKey: string;
	readonly selectedValues: ReadonlyArray<unknown>;
	toggleItem: (item: FDSVisualizationModeItem) => void;
	readonly type: 'multiple' | 'single';
}

/**
 * Which item field fills each part of a visualization mode, keyed by the name
 * the visualization mode gives that part. A timeline might name its parts
 * `date` and `title`, and a data set map them to `publishDate` and `name`.
 *
 * The data set decides the mapping, not the visualization mode, so the same
 * visualization mode works across data sets whose items name their fields
 * differently. Read item fields through it rather than by fixed names; a part
 * the data set leaves unmapped is absent.
 */
export type FDSVisualizationModeSchema = Readonly<Record<string, string>>;

/**
 * One page of items, as `loadPage()` resolves it.
 *
 * `items` are the page's items, which the data set has not kept: what to do
 * with them is up to the visualization mode. `page` is the number the data
 * set loaded, `lastPage` is the number of the last one, and `total` counts
 * every item the search and filters match, loaded or not.
 *
 * `stale` is true when the page no longer belongs to what the data set shows,
 * because the data set reloaded after the page was requested, with other
 * search, filters or sorts, or because a newer `loadPage()` call superseded
 * it. Discard a stale page instead of adding it to the items the mode shows.
 */
export interface FDSVisualizationModePage {
	readonly items: ReadonlyArray<FDSVisualizationModeItem>;
	readonly lastPage: number;
	readonly page: number;
	readonly stale: boolean;
	readonly total: number;
}

/**
 * An action the data set offers for one item, such as the ones of the item's
 * actions menu in the table and the cards, already resolved for that item.
 *
 * The data set decides which actions an item has, hiding the ones the user may
 * not run, and how to run them: a link, a modal, a side panel, a request and
 * so on. The visualization mode only shows `label` and `icon` with the
 * controls it prefers, and calls `execute()` when the user picks the action.
 * Groups and separators of the data set's menu are not part of the contract,
 * so the actions come as one flat list, in the order of the menu.
 */
export interface FDSVisualizationModeItemAction {
	readonly disabled: boolean;
	execute: () => void;
	readonly icon?: string;
	readonly label: string;
}

/**
 * What a visualization mode may ask of `updateItem()` besides the item and the
 * patch.
 *
 * `silent` keeps the data set from showing its success or error toast, for a
 * mode that reports the outcome its own way.
 */
export interface FDSVisualizationModeUpdateItemOptions {
	readonly silent?: boolean;
}

/**
 * What the data set hands a visualization mode, when creating it and again on
 * every `update()`.
 *
 * `items` is the page the data set is showing, already searched, filtered and
 * sorted, and `total` counts every item the search and filters match, shown
 * or not. `loadData()` asks the data set to fetch that page again, which a
 * visualization mode that changed an item through the REST API calls to show
 * the result. It resolves once the data is back, by which time the instance
 * that called it has been destroyed and a new one created.
 *
 * `canUpdateItem()` tells whether the current user may change an item, which
 * a visualization mode that lets the user move or edit items asks before it
 * offers to. `updateItem()` changes an item with the update action the REST
 * endpoint gives it, the same request the data set makes to save an inline
 * edit, and `patch` holds only the fields to change, named as the endpoint
 * names them. The data set replaces the item in `items` and calls `update()`,
 * so the instance stays, and `updateItem()` resolves with the item as the data
 * set keeps it; an item that is not in `items`, such as one of a page loaded
 * with `loadPage()`, is the visualization mode's to replace. It rejects when
 * the item cannot be updated or the request fails, and it changes nothing, so
 * a visualization mode that showed the change before calling it draws what it
 * had again.
 *
 * The data set tells the user the outcome itself, with a success toast or an
 * error toast. A visualization mode that reports it its own way sets
 * `options.silent`, which shows neither; the promise still resolves or
 * rejects as usual.
 *
 * `getItemActions()` lists what the user can do with an item besides changing
 * it, as the actions menu of the table and the cards does.
 *
 * `loadPage()` fetches a page, numbered from 1, with the search, filters and
 * sorts the data set has now and its page size, and changes nothing in the
 * data set: the items it resolves with are the visualization mode's to keep,
 * append, replace or drop. A visualization mode that shows more than one page
 * hides the data set's pagination with the `showPagination` setting of its
 * view. A search, filter or sort change reloads the data set and creates a new
 * instance, so pages kept on the old one start over. It rejects when the
 * request fails.
 */
export interface FDSVisualizationModeArgs {
	canUpdateItem: (item: FDSVisualizationModeItem) => boolean;
	getItemActions: (
		item: FDSVisualizationModeItem
	) => ReadonlyArray<FDSVisualizationModeItemAction>;
	readonly items: ReadonlyArray<FDSVisualizationModeItem>;
	loadData: () => Promise<void>;
	loadPage: (page: number) => Promise<FDSVisualizationModePage>;
	readonly schema?: FDSVisualizationModeSchema;
	readonly selection?: FDSVisualizationModeSelection;
	readonly total: number;
	updateItem: (
		item: FDSVisualizationModeItem,
		patch: Readonly<Record<string, unknown>>,
		options?: FDSVisualizationModeUpdateItemOptions
	) => Promise<FDSVisualizationModeItem>;
}

/**
 * One visualization mode drawn into one container, as its factory returns it.
 *
 * `update()` draws. The data set calls it right after the factory returns,
 * and again whenever what it handed over changes, always with the full
 * arguments rather than what changed, so one function covers the first page
 * and every later change. `destroy()`
 * releases whatever the instance holds outside its container, such as
 * listeners on `document` or timers; the data set empties the container
 * itself.
 */
export interface FDSVisualizationModeInstance {
	destroy: () => void;
	update: (args: FDSVisualizationModeArgs) => void;
}

/**
 * The default export of a visualization mode Client Extension: called once
 * per instance with the empty container to draw into.
 *
 * The factory sets the instance up and leaves the drawing to `update()`,
 * which the data set calls with the same arguments as soon as the factory
 * returns. The arguments are there for setup that depends on them, such as
 * building a selection toolbar only when `selection` is present.
 *
 * A page may hold several data sets showing the same visualization mode, each
 * with its own instance, so keep state on the instance the factory returns
 * rather than in the module.
 */
export interface FDSVisualizationMode {
	(
		container: HTMLElement,
		args: FDSVisualizationModeArgs
	): FDSVisualizationModeInstance;
}
