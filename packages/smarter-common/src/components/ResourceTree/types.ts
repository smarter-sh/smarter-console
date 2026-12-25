/**
 * What the platform has of a resource: nothing yet (planned), an earlier version of its manifest (modified), what the
 * manifest says (applied), one whose manifest is gone (leftover), or none, though something names it (missing). What
 * Smarter makes for a resource, e.g. a DNS record, is pending, ready, failed or deleted.
 */
export type ResourceStatus =
  "planned" | "modified" | "applied" | "leftover" | "missing" | "pending" | "ready" | "failed" | "deleted";

/**
 * A resource in an LLMClient's tree: the resource, and, recursively, every resource that it uses. It is the shape of
 * the backend's smarter.lib.manifest.models.SAMDependencyTreeNode, from which @smarter/llmclient-architecture
 * generates its SAMDependencyTreeNode type, so that a tree of that type is a ResourceTreeNode too.
 */
export interface ResourceTreeNode {
  /** The SAM kind of the resource, e.g. LLMClient, or Extension. */
  kind: string;
  /** The kind's icon, a Keen Icons name without its ki- prefix, e.g. lock-2. */
  icon: string;
  /** The resource's name, or null if the user may not read it. */
  name: string | null;
  /** Who owns it, e.g. Ada Lovelace (ada), or null. A public page leaves owners out. */
  owner: string | null;
  /** Its record locator, e.g. llmclient-rMTAwMDAxMwx, or null for a resource that has none. */
  recordLocator: string | null;
  /** Its page in the web console, where its manifest can be edited, or null. A public page leaves urls out. */
  url: string | null;
  /**
   * The api of its detail: its manifest, what it uses and what uses it, which a resource's detail dialog shows when
   * its card is chosen. Null, or absent, if the user may not read it, or on a public page.
   */
  detailUrl?: string | null;
  /** Whether the user may read it. A resource that they may not read shows its kind and record locator only. */
  readable: boolean;
  /** What the platform has of it, for a tree of what an app declares, or null, or absent. */
  status?: ResourceStatus | null;
  /** How much storage holds, and may hold, in bytes, or null, or absent, for anything else. */
  usedBytes?: number | null;
  limitBytes?: number | null;
  /** The resources that it uses. */
  children: ResourceTreeNode[];
}
