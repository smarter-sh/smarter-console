/**
 * Example data for this package's stories and tests: what the Django api returns.
 * See smarter.apps.frontoffice.catalog.serializers.CatalogSerializer.
 */
import type { SessionContext, UserProfile } from "@smarter/common";

import type { Catalog } from "../lib/Types";

export const API_URL = "/api/web/catalog/listview/";

/** The base url of the clone, rename and delete apis. */
export const ACTIONS_URL = API_URL.replace(/listview\/$/, "");

export const sessionContext: SessionContext = {
  ApiUrl: API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/catalog-list",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

const USER_PROFILE: UserProfile = {
  user: { username: "admin", email: "admin@example.com" },
  account: { accountNumber: "3141-5926-5359" },
};

export function makeObject(id: number, overrides: Partial<Catalog> = {}): Catalog {
  return {
    id,
    hashedId: `hashed${id}`,
    createdAt: "2026-06-01T12:00:00Z",
    updatedAt: "2026-06-15T12:00:00Z",
    name: `example_${id}`,
    description: `An example, number ${id}.`,
    version: "1.0.0",
    tags: ["example"],
    annotations: {},
    userProfile: USER_PROFILE,
    manifestUrl: `/catalog/catalogs/hashed${id}/`,
    detailUrl: `/api/web/dashboard/resource/Catalog/catalog-r${id}/`,
    canDelete: true,
    ready: true,
    rfc1034CompliantName: `example-${id}`,
    currency: "CAD",
    itemCount: 2,
    categories: [
      { id: "pizzas", name: "Pizzas" },
      { id: "drinks", name: "Drinks" },
    ],
    modifierGroups: [
      {
        id: "size",
        name: "Size",
        min: 1,
        max: 1,
        pricing: "replace",
        options: [
          { id: "medium", name: "Medium", price: "12.00" },
          { id: "large", name: "Large", price: "15.50" },
        ],
      },
      {
        id: "toppings",
        name: "Extra toppings",
        max: 3,
        options: [
          { id: "mushrooms", name: "Mushrooms", price: "1.25" },
          { id: "olives", name: "Olives", price: "1.00", available: false },
        ],
      },
    ],
    items: [
      {
        id: "margherita",
        name: "Margherita",
        category: "pizzas",
        description: "Tomato, mozzarella and basil.",
        price: "12.00",
        tags: ["vegetarian"],
        modifierGroups: ["size", "toppings"],
        removable: ["basil"],
      },
      { id: "cola", name: "Cola", category: "drinks", price: "2.00", maxQuantity: 6 },
    ],
    ...overrides,
  };
}

/** The objects that the user owns. The last one cannot be deleted. */
export const ownedObjects: Catalog[] = [
  makeObject(1, { name: "first_example", description: "The first example." }),
  makeObject(2, {
    name: "bookshop",
    description: "A bookshop's titles, with no choices to make.",
    currency: "EUR",
    itemCount: 1,
    categories: [],
    modifierGroups: [],
    items: [{ id: "atlas", name: "World Atlas", price: "39.90", available: false }],
  }),
  makeObject(3, { name: "in_use_example", description: "An example that cannot be deleted.", canDelete: false }),
];

/** The objects that are shared with the user. */
export const sharedObjects: Catalog[] = [
  makeObject(4, {
    name: "shared_example",
    description: "An example shared with the account.",
    userProfile: {
      user: { username: "staff", email: "staff@example.com" },
      account: { accountNumber: "3141-5926-5359" },
    },
    canDelete: false,
  }),
];
