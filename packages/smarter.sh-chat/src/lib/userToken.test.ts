import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { CONFIG_URL, PROMPT_URL, API_URL, config, promptResponse } from "@/mocks/fixtures";
import { unauthorizedResponse, userTokenFor } from "@/mocks/userToken";
import type { ChatCookies, ClientContext, UserTokenGetter } from "@/types";
import { server } from "@test/server";

import { fetchConfig, fetchPrompt } from "./api";
import { cookieMetaFactory } from "./cookie";
import { USER_TOKEN_HEADER, UserChangedError, tokenUser, userToken } from "./userToken";

const cookies: ChatCookies = {
  csrfCookie: cookieMetaFactory("csrftoken", null, "localhost"),
  sessionCookie: cookieMetaFactory("session_key", 60_000, "localhost"),
  debugCookie: cookieMetaFactory("debug", 60_000, "localhost"),
  visitorCookie: cookieMetaFactory("smarter_visitor", 60_000, "localhost", null, "/"),
};

function contextFor(getUserToken: UserTokenGetter | null): ClientContext {
  return { smarterClient: "test", smarterClientVersion: "1.0.0", getUserToken };
}

/** Answers the configuration api, refusing the given tokens, and returns the tokens that it receives. */
function recordTokens(refused: string[] = []): (string | null)[] {
  const tokens: (string | null)[] = [];
  server.use(
    http.post(CONFIG_URL, ({ request }) => {
      const token = request.headers.get(USER_TOKEN_HEADER);
      tokens.push(token);
      return token && refused.includes(token) ? unauthorizedResponse() : HttpResponse.json({ data: config });
    }),
  );
  return tokens;
}

describe("tokenUser", () => {
  it("is the token's sub claim", () => {
    expect(tokenUser(userTokenFor("ada"))).toBe("ada");
    expect(tokenUser(userTokenFor("Žofie ÿ?>"))).toBe("Žofie ÿ?>");
  });

  it("is null without a token, and the token itself if it can't be read", () => {
    expect(tokenUser(null)).toBeNull();
    expect(tokenUser("not-a-token")).toBe("not-a-token");
    expect(tokenUser("a.%%%.c")).toBe("a.%%%.c");
    expect(tokenUser(`a.${btoa("{}")}.c`)).toBe(`a.${btoa("{}")}.c`);
  });
});

describe("userToken", () => {
  it("is null without a getter, and for a user who isn't signed in", async () => {
    expect(await userToken(null)).toBeNull();
    expect(await userToken(() => null)).toBeNull();
    expect(await userToken(() => "")).toBeNull();
    expect(await userToken(async () => "token")).toBe("token");
  });
});

describe("requests as a signed-in user", () => {
  it("send the user's token", async () => {
    const tokens = recordTokens();
    const { user } = await fetchConfig(
      API_URL,
      cookies,
      contextFor(() => userTokenFor("ada")),
    );
    expect(user).toBe("ada");
    expect(tokens).toEqual([userTokenFor("ada")]);
  });

  it("send no token for a visitor who isn't signed in", async () => {
    const tokens = recordTokens();
    expect((await fetchConfig(API_URL, cookies, contextFor(null))).user).toBeNull();
    expect(
      (
        await fetchConfig(
          API_URL,
          cookies,
          contextFor(() => null),
        )
      ).user,
    ).toBeNull();
    expect(tokens).toEqual([null, null]);
  });

  it("ask the page for a new token, once, when the platform refuses the first", async () => {
    const oldToken = userTokenFor("ada", "old");
    const newToken = userTokenFor("ada", "new");
    const getUserToken = vi.fn(({ refresh }: { refresh: boolean }) => (refresh ? newToken : oldToken));
    const tokens = recordTokens([oldToken]);
    await fetchConfig(API_URL, cookies, contextFor(getUserToken));
    expect(tokens).toEqual([oldToken, newToken]);

    const refused = recordTokens([oldToken, newToken]);
    await expect(fetchConfig(API_URL, cookies, contextFor(getUserToken))).rejects.toThrow("Please sign in to chat.");
    expect(refused).toEqual([oldToken, newToken]);
  });

  it("don't ask for a new token when it's the LLM provider that answers 401, or the answer isn't JSON", async () => {
    const getUserToken = vi.fn(() => userTokenFor("ada"));
    const bodies = [JSON.stringify({ error: { errorClass: "PromptChatApiLLMProviderError" } }), "<html>"];
    for (const body of bodies) {
      getUserToken.mockClear();
      server.use(http.post(CONFIG_URL, () => new HttpResponse(body, { status: 401 })));
      await expect(fetchConfig(API_URL, cookies, contextFor(getUserToken))).rejects.toThrow();
      expect(getUserToken).toHaveBeenCalledTimes(1);
    }
  });

  it("aren't sent when the chat session is another user's", async () => {
    const requests = vi.fn(() => HttpResponse.json(promptResponse()));
    server.use(http.post(PROMPT_URL, requests));
    const prompt = (getter: UserTokenGetter | null, user: string | null) =>
      fetchPrompt(config, [], cookies, contextFor(getter), undefined, undefined, user);
    await expect(prompt(() => userTokenFor("bob"), "ada")).rejects.toBeInstanceOf(UserChangedError);
    await expect(prompt(() => null, "ada")).rejects.toBeInstanceOf(UserChangedError);
    await expect(prompt(() => userTokenFor("ada"), null)).rejects.toBeInstanceOf(UserChangedError);
    expect(requests).not.toHaveBeenCalled();
    await prompt(() => userTokenFor("ada"), "ada");
    expect(requests).toHaveBeenCalledTimes(1);
  });
});
