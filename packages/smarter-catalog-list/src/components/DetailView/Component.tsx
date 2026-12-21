/**
 * DetailView React Component
 *
 * The Details tab of a Catalog's detail, which the list opens when one of its rows is chosen (see TabbedListView and
 * ResourceDetail in @smarter/common): the Catalog's description and actions, what it sells, its items and their
 * prices, its modifier groups, and the metadata that every resource has.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context for the actions.
 * - object (Catalog): The Catalog.
 * - onRequery (function): Reloads the list, after an action changes it.
 * - filtering (Filtering): Narrows the list by a tag or annotation that is clicked.
 */
import {
  DetailField,
  DetailOverview,
  DetailSection,
  gettext,
  interpolate,
  ResourceMetadataSection,
} from "@smarter/common";

import type { CatalogDetailViewProps, CatalogItem, CatalogModifierGroup } from "../../lib/Types";
import { priceLabel } from "../../lib/const";
import { Toolbar } from "../Toolbar";

/** An item's line in the Items section: its price, and, when it has them, its category and the choices it offers. */
function itemSummary(item: CatalogItem, currency: string, categoryNames: Map<string, string>): string {
  const parts = [priceLabel(item.price, currency)];
  if (item.category) {
    const categoryName = categoryNames.get(item.category) ?? item.category;
    parts.push(categoryName);
  }
  if (item.modifierGroups && item.modifierGroups.length > 0) {
    parts.push(interpolate(gettext("choices: %(groups)s"), { groups: item.modifierGroups.join(", ") }));
  }
  if (item.available === false) {
    parts.push(gettext("not available"));
  }
  return parts.join(" · ");
}

/** A modifier group's line: how many options a customer picks, and each option with its price. */
function groupSummary(group: CatalogModifierGroup, currency: string): string {
  const min = group.min ?? 0;
  const max = group.max ?? 1;
  const picks = interpolate(gettext("pick %(min)s to %(max)s"), { min: String(min), max: String(max) });
  const options: string[] = [];
  for (const option of group.options) {
    let label = `${option.name} ${priceLabel(option.price, currency)}`;
    if (option.available === false) {
      label = interpolate(gettext("%(option)s (not available)"), { option: label });
    }
    options.push(label);
  }
  let pricing = gettext("adds to the price");
  if (group.pricing === "replace") {
    pricing = gettext("sets the price");
  }
  return `${picks}, ${pricing}: ${options.join(", ")}`;
}

function DetailView({ sessionContext, object: catalog, onRequery, filtering }: CatalogDetailViewProps) {
  const categoryNames = new Map<string, string>();
  for (const category of catalog.categories) {
    categoryNames.set(category.id, category.name);
  }
  return (
    <>
      <DetailOverview description={catalog.description}>
        <span className="badge badge-light-primary fw-semibold">{catalog.currency}</span>
        <Toolbar sessionContext={sessionContext} catalog={catalog} onRequery={onRequery} />
      </DetailOverview>

      <DetailSection title={gettext("What it sells")} icon="shop">
        <DetailField
          label={gettext("Currency")}
          value={catalog.currency}
          type="code"
          help={gettext("The ISO 4217 code of the currency of every price in the Catalog.")}
        />
        <DetailField label={gettext("Items")} value={catalog.itemCount} type="number" />
        <DetailField label={gettext("Categories")} value={catalog.categories.length} type="number" />
        <DetailField label={gettext("Modifier groups")} value={catalog.modifierGroups.length} type="number" />
      </DetailSection>

      <DetailSection title={gettext("Items")} icon="row-vertical">
        {catalog.items.map((item) => (
          <DetailField
            key={item.id}
            label={item.name}
            value={itemSummary(item, catalog.currency, categoryNames)}
            wide
          />
        ))}
      </DetailSection>

      {catalog.modifierGroups.length > 0 && (
        <DetailSection title={gettext("Modifier groups")} icon="setting-3">
          {catalog.modifierGroups.map((group) => (
            <DetailField key={group.id} label={group.name} value={groupSummary(group, catalog.currency)} wide />
          ))}
        </DetailSection>
      )}

      <ResourceMetadataSection resource={catalog} filtering={filtering}>
        <DetailField label={gettext("RFC 1034 compliant name")} value={catalog.rfc1034CompliantName} type="code" />
      </ResourceMetadataSection>
    </>
  );
}

export default DetailView;
