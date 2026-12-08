import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { PROXIES_API_URL, proxies, sessionContext } from "@/mocks/fixtures";
import { server } from "@test/server";

import fetchProxies from "./Proxies";

describe("fetchProxies", () => {
  it("returns the Proxies, and drops entries that are not Proxies", async () => {
    let query = "";
    server.use(
      http.get(PROXIES_API_URL, ({ request }) => {
        query = new URL(request.url).search;
        return HttpResponse.json({ objects: [...proxies, { name: "x" }, null] });
      }),
    );
    const names = (await fetchProxies(sessionContext, PROXIES_API_URL)).map((proxy) => proxy.name);
    expect(names).toEqual(proxies.map((proxy) => proxy.name));
    expect(query).toBe("?page_size=100&ordering=name");
  });

  it("finds none in a document without a list", async () => {
    server.use(http.get(PROXIES_API_URL, () => HttpResponse.json({})));
    expect(await fetchProxies(sessionContext, PROXIES_API_URL)).toEqual([]);
  });

  it("throws when the api fails", async () => {
    server.use(http.get(PROXIES_API_URL, () => new HttpResponse(null, { status: 500 })));
    await expect(fetchProxies(sessionContext, PROXIES_API_URL)).rejects.toThrow("Failed to fetch proxies: 500");
  });
});
