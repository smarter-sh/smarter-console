/**
 * The signed-in user of the page that embeds the chat.
 *
 * The page's getUserToken() returns a short-lived JSON Web Token, which the page's own backend, or its identity
 * provider, issues. The chat sends it with each request, and the platform verifies it. Nothing here does: the chat
 * reads the user's id from it only to notice that another user has signed in, or that the user has signed out.
 *
 * A token is never saved, nor logged.
 */
import type { UserTokenGetter } from "../types";

/** The request header of the user's token. See smarter.apps.frontoffice.llmclient.end_users on the platform. */
export const USER_TOKEN_HEADER = "X-Smarter-User-Token";

/** The errorClass of the platform's answer to a token that is missing, has expired or isn't valid. */
export const UNAUTHORIZED_ERROR_CLASS = "PromptChatApiUnauthorizedError";

/**
 * The page's user is no longer the one whose chat session it is. Nothing was sent: the thread on the page is the
 * other user's, and must not become a part of this one's session.
 */
export class UserChangedError extends Error {
  constructor() {
    super("The page's user has changed.");
    this.name = "UserChangedError";
  }
}

/** The user's token, or null if nobody is signed in. With refresh, the page must get a new one. */
export async function userToken(getter: UserTokenGetter | null | undefined, refresh = false): Promise<string | null> {
  if (!getter) return null;
  const token = await getter({ refresh });
  return token || null;
}

/** The JSON object in a token's base64url encoded part. */
function decodePart(part: string): Record<string, unknown> {
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

/** The id of a token's user, its sub claim, or null for no token. A token that can't be read stands for itself. */
export function tokenUser(token: string | null): string | null {
  if (!token) return null;
  try {
    // a token is three parts, with dots between them: its header, its claims and its signature.
    const { sub } = decodePart(token.split(".")[1]);
    return typeof sub === "string" ? sub : token;
  } catch {
    return token;
  }
}
