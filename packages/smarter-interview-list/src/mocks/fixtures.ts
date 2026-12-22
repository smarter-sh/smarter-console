/**
 * Example data for this package's stories and tests: what the Django api returns.
 * See smarter.apps.frontoffice.interview.serializers.InterviewSerializer.
 */
import type { SessionContext, UserProfile } from "@smarter/common";

import type { Interview } from "../lib/Types";

export const API_URL = "/api/web/interview/listview/";

/** The base url of the clone, rename and delete apis. */
export const ACTIONS_URL = API_URL.replace(/listview\/$/, "");

export const sessionContext: SessionContext = {
  ApiUrl: API_URL,
  csrfCookieName: "csrftoken",
  djangoSessionCookieName: "sessionid",
  cookieDomain: "localhost",
  debugMode: false,
  smarterClient: "@smarter/interview-list",
  smarterClientVersion: "0.0.0",
  smarterRequestId: "storybook-request-id",
};

const USER_PROFILE: UserProfile = {
  user: { username: "admin", email: "admin@example.com" },
  account: { accountNumber: "3141-5926-5359" },
};

export function makeObject(id: number, overrides: Partial<Interview> = {}): Interview {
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
    manifestUrl: `/interview/interviews/hashed${id}/`,
    detailUrl: `/api/web/dashboard/resource/Interview/interview-r${id}/`,
    canDelete: true,
    ready: true,
    rfc1034CompliantName: `example-${id}`,
    mode: "survey",
    start: "",
    stepCount: 2,
    steps: [
      { name: "welcome", type: "content", prompt: "Welcome to the course survey." },
      { name: "topics", type: "multipleChoice", prompt: "Which topics interest you?" },
    ],
    quiz: null,
    order: null,
    poll: null,
    submit: null,
    ...overrides,
  };
}

/** The objects that the user owns. The last one cannot be deleted. */
export const ownedObjects: Interview[] = [
  makeObject(1, { name: "first_example", description: "The first example." }),
  makeObject(2, {
    name: "pizza_order",
    description: "Takes a pizza order, and sends it to the kitchen.",
    mode: "order",
    stepCount: 3,
    steps: [
      { name: "pizzas", type: "multipleChoice", prompt: "Which pizzas would you like?" },
      { name: "address", type: "field", prompt: "Where should we deliver it?" },
      { name: "end", type: "content", prompt: "Thank you." },
    ],
    order: { currency: "EUR" },
    submit: { tool: "place_order" },
  }),
  makeObject(3, { name: "in_use_example", description: "An example that cannot be deleted.", canDelete: false }),
];

/** The objects that are shared with the user. */
export const sharedObjects: Interview[] = [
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
