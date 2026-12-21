/** Fakes for the tests and stories of a page with signed-in users. */
import { HttpResponse } from "msw";

import { UNAUTHORIZED_ERROR_CLASS } from "@/lib/userToken";

/** A JSON Web Token's part: base64url encoded JSON. */
function encodePart(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** An unsigned token of a user, which only the fake platform of the tests accepts. */
export function userTokenFor(userId: string, signature = "signature"): string {
  return [encodePart({ alg: "HS256", typ: "JWT" }), encodePart({ sub: userId }), signature].join(".");
}

/** The platform's answer to a token that is missing or isn't valid. */
export function unauthorizedResponse() {
  const description = "Please sign in to chat.";
  return HttpResponse.json(
    { error: { errorClass: UNAUTHORIZED_ERROR_CLASS, description, status: "401" } },
    { status: 401 },
  );
}
