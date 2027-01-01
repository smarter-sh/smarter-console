/**
 * The LLMTool list's Extensions tab api contract: generated from contract/extension-list.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * The responses of the read-only Extensions tab of the web console's LLMTool list. Generated from smarter.apps.backoffice.llmtool.views.listview.contract; do not edit.
 */
export interface SmarterLLMToolListExtensionsApiContract {
  [k: string]: unknown;
}
/**
 * An installed Extension, as the read-only Extensions tab of the LLMTool list shows it.
 *
 * This interface was referenced by `SmarterLLMToolListExtensionsApiContract`'s JSON-Schema
 * via the `definition` "ExtensionListItem".
 */
export interface ExtensionListItem {
  createdAt: string;
  description: string;
  displayName: string;
  /**
   * Whether the extension's tools are offered to LLMs.
   */
  enabled: boolean;
  /**
   * The homepage, from the installed version's manifest.
   */
  homepage: string | null;
  id: number;
  /**
   * The license, from the installed version's manifest.
   */
  license: string | null;
  /**
   * The publisher's registry id, or an uploaded archive's authors.
   */
  publisher: string;
  /**
   * The extension's slug, e.g. weather. An LLMClient manifest lists it by slug.
   */
  slug: string;
  source: "registry" | "upload";
  trustBadge: "official" | "verified" | "community" | "unverified";
  /**
   * The badge, as people read it, e.g. Official Smarter Extension.
   */
  trustBadgeLabel: string;
  updatedAt: string;
  /**
   * The installed version.
   */
  version: string | null;
}
/**
 * A page of the Extensions tab: the extensions, and the description of the page.
 *
 * This interface was referenced by `SmarterLLMToolListExtensionsApiContract`'s JSON-Schema
 * via the `definition` "ExtensionListPage".
 */
export interface ExtensionListPage {
  objects: ExtensionListItem[];
  pagination: ListViewPagination;
}
/**
 * Describes one page of a list: where the page is in the whole list, and how the list was narrowed and sorted.
 *
 * A client shows a long list one page at a time. This object, which accompanies the page in the response, is what the
 * client needs to draw the page numbers, the search box and the column headers, and to request the next page. It is
 * the ``pagination`` of the Smarter Journal's REST API, and of the lists of the web console.
 *
 * Every value is what the server actually applied. If a request names a filter or a column that the list doesn't have,
 * the server ignores it, and the field here is empty.
 *
 * **Fields**
 *
 * - ``page``, ``pageSize`` and ``numPages``: the number of this page, from 1, how many resources a page holds, and how
 *   many pages there are.
 * - ``count``: how many resources match, on all the pages together.
 * - ``search``: the text that was searched for.
 * - ``ordering`` and ``sortFields``: the column that sorts the list, with a minus sign for descending order, and the
 *   columns that can sort it.
 * - ``filter`` and ``filters``: the named filter that was applied, and the filters that the list offers.
 * - ``tags`` and ``annotations``: the tags and annotation requirements that every listed resource meets.
 * - ``annotationError``: why the annotation selector is invalid. In that case it wasn't applied, and the list isn't
 *   narrowed by it.
 *
 * For example, the second page of a list of 61 resources, sorted by name in descending order::
 *
 *     {
 *         "page": 2, "pageSize": 25, "numPages": 3, "count": 61,
 *         "search": "", "ordering": "-name", "sortFields": ["createdAt", "name"],
 *         "filter": "", "filters": [], "tags": [], "annotations": [], "annotationError": ""
 *     }
 *
 * This interface was referenced by `SmarterLLMToolListExtensionsApiContract`'s JSON-Schema
 * via the `definition` "ListViewPagination".
 */
export interface ListViewPagination {
  /**
   * Why the annotation selector is invalid, in which case it is not applied, or an empty string.
   */
  annotationError?: string;
  /**
   * The annotation selector's requirements that every resource matches, e.g. acme.com/crm-id=A-1.
   */
  annotations?: string[];
  /**
   * The number of resources that match the search, on every page.
   */
  count: number;
  /**
   * The named filter that narrows the list, e.g. pending, or an empty string for none.
   */
  filter?: string;
  /**
   * The named filters that the list offers.
   */
  filters?: string[];
  /**
   * The number of pages.
   */
  numPages: number;
  /**
   * The column that sorts the list, e.g. -createdAt, or an empty string for the default order.
   */
  ordering?: string;
  /**
   * The page's number, from 1.
   */
  page: number;
  /**
   * The most resources that a page has.
   */
  pageSize: number;
  /**
   * The search, or an empty string.
   */
  search?: string;
  /**
   * The columns that the list may be sorted by.
   */
  sortFields?: string[];
  /**
   * The tags that every resource of the list has, e.g. production.
   */
  tags?: string[];
}
