/**
 * Type definitions of the Catalog list: a Catalog, as the Catalog list api returns it, and the props of the list's
 * components.
 */
import type { SessionContext, Sorting, Annotations, Tags, UserProfile, Filtering } from "@smarter/common";

/** A section of a Catalog's menu, which its items name. */
export type CatalogCategory = {
  id: string;
  name: string;
  description?: string;
};

/** One option of a modifier group: a size, a topping. Its price is a decimal string, e.g. "1.25". */
export type CatalogModifierOption = {
  id: string;
  name: string;
  price?: string;
  available?: boolean;
};

/** A choice that items offer: how many options a customer picks, and whether their price adds or replaces. */
export type CatalogModifierGroup = {
  id: string;
  name: string;
  description?: string;
  min?: number;
  max?: number;
  pricing?: "add" | "replace";
  options: CatalogModifierOption[];
};

/** Something that a Catalog sells. Its price is a decimal string, e.g. "12.00". */
export type CatalogItem = {
  id: string;
  name: string;
  category?: string;
  description?: string;
  price: string;
  available?: boolean;
  tags?: string[];
  modifierGroups?: string[];
  removable?: string[];
  maxQuantity?: number;
};

export type Catalog = {
  id: number;
  hashedId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  userProfile: UserProfile;
  description: string;
  version: string;
  tags: Tags;
  annotations: Annotations;
  manifestUrl: string;
  /** The url of the Catalog's detail: its manifest, what it uses, and what uses it. See ResourceDetail. */
  detailUrl: string | null;
  canDelete: boolean; // false if you may not delete it
  ready: boolean;
  rfc1034CompliantName: string | null;

  /** The ISO 4217 code of the Catalog's one currency, e.g. "USD". */
  currency: string;
  itemCount: number;
  categories: CatalogCategory[];
  modifierGroups: CatalogModifierGroup[];
  items: CatalogItem[];
};

export interface CatalogDetailViewProps {
  sessionContext: SessionContext;
  object: Catalog;
  onRequery: () => void;
  filtering?: Filtering;
}

export interface CatalogListViewProps {
  isLoading: boolean;
  ghostRows: number;
  sessionContext: SessionContext;
  objects: Catalog[];
  onRequery: () => void;
  sorting?: Sorting;
}
