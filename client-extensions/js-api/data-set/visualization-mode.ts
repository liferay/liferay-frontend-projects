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
 * The container is part of the page, not an isolated frame, so the page's
 * styles reach what is drawn in it: Clay and the theme, and the page's text
 * direction and color scheme through inheritance. A visualization mode that
 * must not collide with them scopes its own styles to its container.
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
 * `selectedValues` holds, `isSelected()` tells whether an item is among them,
 * and `toggleItem()` takes any item with one, even a
 * page the visualization mode loaded by itself that is not in `items`.
 * `toggleItem()` selects an item that is not selected and clears one that is;
 * with `type` set to `single`, selecting one clears the rest. The data set
 * then calls `update()` with the new selection, so a visualization mode draws
 * what `selectedValues` says rather than what it expects the toggle to have
 * done.
 */
export interface FDSVisualizationModeSelection {
	isSelected: (item: FDSVisualizationModeItem) => boolean;
	readonly itemsKey: string;
	readonly selectedValues: ReadonlyArray<unknown>;
	toggleItem: (item: FDSVisualizationModeItem) => void;
	readonly type: 'multiple' | 'single';
}

/**
 * Which item field fills each section of a visualization mode, keyed by the
 * name the visualization mode gives that section. A timeline might name its
 * sections `date` and `title`, and a data set map them to `publishDate` and
 * `name`.
 *
 * The data set decides the mapping, not the visualization mode, so the same
 * visualization mode works across data sets whose items name their fields
 * differently. Read item fields through it rather than by fixed names; a
 * section the data set leaves unmapped is absent.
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
 * What a visualization mode may ask of `loadPage()` besides the page number.
 *
 * `pageSize` is how many items it wants on a page, a positive integer, instead
 * of the data set's own page size. It is a request: the endpoint may cap it.
 */
export interface FDSVisualizationModeLoadPageOptions {
	readonly pageSize?: number;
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

/* eslint-disable lines-around-comment */
/**
 * What the data set hands a visualization mode, when creating it and again on
 * every `update()`.
 *
 * Everything goes through the data set, so what the mode shows stays in step
 * with the data set's own search, filters, sorts and toolbar.
 */
export interface FDSVisualizationModeArgs {
	/**
	 * Whether the current user may change the item.
	 */
	canUpdateItem: (item: FDSVisualizationModeItem) => boolean;

	/**
	 * The options of the visualization mode, such as the columns of a board or
	 * the granularity of a timeline, as set for it in the data set's
	 * visualization mode configuration (the `configuration` of the mode in
	 * the Data Set Manager), without the mapping of the sections to fields,
	 * which `schema` holds. It is absent when none is set, and the
	 * visualization mode decides what it understands, so read it defensively.
	 */
	readonly config?: Readonly<Record<string, unknown>>;

	/**
	 * What the user can do with the item besides changing it, as the actions
	 * menu of the table and the cards lists it.
	 */
	getItemActions: (
		item: FDSVisualizationModeItem
	) => ReadonlyArray<FDSVisualizationModeItemAction>;

	/**
	 * The value that identifies the item in the data set, the one `selection`
	 * uses, whether or not the data set lets its items be selected. Use it to
	 * tell items apart, such as to skip the ones of a page from `loadPage()`
	 * that the visualization mode already has.
	 */
	getItemKey: (item: FDSVisualizationModeItem) => unknown;

	/**
	 * The value of the item for `section`, read through the data set's `schema`
	 * the way its own views read a field: a nested field is followed and a
	 * localized one gives the value for the language of the user. It is
	 * `undefined` when the schema does not map the section or the item has no
	 * value for it. Prefer it to reading `item[schema[section]]` yourself.
	 */
	getItemValue: (item: FDSVisualizationModeItem, section: string) => unknown;

	/**
	 * The page the data set is showing, already searched, filtered and sorted.
	 */
	readonly items: ReadonlyArray<FDSVisualizationModeItem>;

	/**
	 * Asks the data set to fetch its page again, for a mode that changed an
	 * item through the REST API. It resolves once the data is back, by which
	 * time this instance has been destroyed and a new one created.
	 */
	loadData: () => Promise<void>;

	/**
	 * Fetches page `page`, numbered from 1, with the data set's current
	 * search, filters and sorts, and with its page size unless
	 * `options.pageSize` asks for another. It changes nothing in the data set:
	 * the items are the mode's to keep, append, replace or drop. It rejects
	 * when the request fails or when `options.pageSize` is not a positive
	 * integer.
	 *
	 * A mode that shows more than one page hides the data set's pagination
	 * with the `showPagination` setting of its view. Pages of a size of its
	 * own count by that size, so do not match them to `items` by number.
	 */
	loadPage: (
		page: number,
		options?: FDSVisualizationModeLoadPageOptions
	) => Promise<FDSVisualizationModePage>;

	/**
	 * The language of the user as a BCP 47 tag, such as `en-US`, for dates,
	 * numbers and the texts of the visualization mode itself.
	 */
	readonly locale: string;

	readonly schema?: FDSVisualizationModeSchema;
	readonly selection?: FDSVisualizationModeSelection;

	/**
	 * Every item the search and filters match, shown or not.
	 */
	readonly total: number;

	/**
	 * Changes the item with the update action its REST endpoint gives it, the
	 * same request the data set makes to save an inline edit. `patch` holds
	 * only the fields to change, named as the endpoint names them.
	 *
	 * It resolves with the item as the data set keeps it. An item in `items`
	 * is replaced by the data set, which calls `update()`; any other, such as
	 * one of a page from `loadPage()`, is the mode's to replace. It rejects,
	 * changing nothing, when the item cannot be updated or the request fails.
	 *
	 * The data set reports the outcome itself, with a success toast or an error
	 * toast, as it does for an inline edit. A mode that reports it its own way
	 * sets `options.silent`, which shows neither; the promise still resolves or
	 * rejects as usual.
	 */
	updateItem: (
		item: FDSVisualizationModeItem,
		patch: Readonly<Record<string, unknown>>,
		options?: FDSVisualizationModeUpdateItemOptions
	) => Promise<FDSVisualizationModeItem>;
}

/* eslint-enable lines-around-comment */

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
