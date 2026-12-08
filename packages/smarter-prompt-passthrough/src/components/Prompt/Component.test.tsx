import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FakeEventSource, installFakes } from "@smarter/serverlogs/fakes";
import {
  API_URL,
  LOG_STREAM_URL,
  PROXIES_API_URL,
  bulkLogs,
  completion,
  makeProxy,
  sessionContext,
} from "@/mocks/fixtures";
import { passthroughErrorHandlers, proxiesHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import Prompt from "@/components/Prompt/Component";

vi.mock("@monaco-editor/react", async () => await import("@/mocks/MonacoEditor"));

/** The passthrough api's requests, by any Proxy and path. */
const PASSTHROUGH = `${API_URL}:proxy/*`;

function setup(logStreamUrl = "") {
  render(
    <Prompt
      sessionContext={sessionContext}
      defaultTemplateId={1}
      proxiesApiUrl={PROXIES_API_URL}
      logStreamUrl={logStreamUrl}
    />,
  );
  return userEvent.setup();
}

/** Wait for the Proxies, and the request of the first one. */
async function loaded() {
  await screen.findByRole("option", { name: "anthropic" });
}

const requestText = () => (screen.getByLabelText("Request JSON") as HTMLTextAreaElement).value;
const requestJson = () => JSON.parse(requestText());
const pathInput = () => screen.getByRole("combobox", { name: "Path" });

/** Replace the path with another, as the user types or picks it. */
function changePath(path: string) {
  fireEvent.change(pathInput(), { target: { value: path } });
}

describe("Prompt", () => {
  it("selects the first Proxy with a template, its first path, and the template in that api's shape", async () => {
    server.use(...proxiesHandlers);
    setup();
    await loaded();

    expect(screen.getByRole("combobox", { name: "Proxy" })).toHaveValue("anthropic");
    expect(pathInput()).toHaveValue("v1/messages");
    expect(screen.getByLabelText("Endpoint")).toHaveValue("https://api.anthropic.com/v1/messages");
    expect(screen.getByText("POST")).toBeInTheDocument();
    expect(requestJson()).toMatchObject({
      model: "claude-haiku-4-5",
      max_tokens: 1024,
      messages: [
        { role: "user", content: "Hello world" },
        { role: "assistant", content: "Hello! How can I help?" },
        { role: "user", content: "What's the weather in San Francisco?" },
      ],
    });
  });

  it("lists an inactive Proxy, which can't be chosen", async () => {
    server.use(...proxiesHandlers);
    setup();
    await loaded();
    expect(screen.getByRole("option", { name: "retired" })).toBeDisabled();
  });

  it("writes the request for each Proxy's api, and its path's", async () => {
    server.use(...proxiesHandlers);
    const user = setup();
    await loaded();

    await user.selectOptions(screen.getByRole("combobox", { name: "Proxy" }), "openai");
    expect(pathInput()).toHaveValue("chat/completions");
    expect(requestJson()).toMatchObject({ model: "gpt-4o-mini", messages: expect.any(Array) });

    await user.selectOptions(screen.getByRole("combobox", { name: "Proxy" }), "googleai");
    expect(pathInput()).toHaveValue("v1beta/models/gemini-2.5-flash:generateContent");
    expect(requestJson().contents[0]).toEqual({ role: "user", parts: [{ text: "Hello world" }] });
  });

  it("changes the body with the template, in the path's api's shape", async () => {
    server.use(...proxiesHandlers);
    const user = setup();
    await loaded();

    const template = screen.getByRole("combobox", { name: "Prompt template" });
    await user.selectOptions(template, "Message Roles");
    expect(requestJson()).toMatchObject({ model: "claude-haiku-4-5", system: "You are a helpful assistant." });
  });

  it("keeps the user's edits within one api, and writes another api's request for its path", async () => {
    server.use(...proxiesHandlers);
    setup();
    await loaded();

    fireEvent.change(screen.getByLabelText("Request JSON"), { target: { value: '{"edited": true}' } });
    changePath("/v1/messages/");
    expect(requestText()).toBe('{"edited": true}');

    changePath("v1/models");
    expect(requestText()).toBe("");
    expect(screen.getByText("GET")).toBeInTheDocument();
  });

  it("sends the request through the selected Proxy, and shows the response", async () => {
    let sent: { url: string; method: string; body: unknown } | undefined;
    server.use(
      ...proxiesHandlers,
      http.all(PASSTHROUGH, async ({ request }) => {
        sent = { url: request.url, method: request.method, body: await request.json() };
        return HttpResponse.json(completion);
      }),
    );
    const user = setup();
    await loaded();

    await user.click(screen.getByRole("button", { name: "SEND" }));

    expect(await screen.findByRole("tab", { name: "Response", selected: true })).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "Reply" })).toHaveTextContent("Hello! How can I help?");
    expect(screen.getByText(/^200/)).toHaveClass("badge-light-success");
    expect(screen.getByLabelText("Response JSON")).toHaveValue(JSON.stringify(completion, null, 2));
    expect(sent?.method).toBe("POST");
    expect(new URL(sent!.url).pathname).toBe(`${API_URL}anthropic/v1/messages`);
    expect(sent?.body).toMatchObject({ model: "claude-haiku-4-5" });
  });

  it("sends a request without a body as a GET", async () => {
    let sent: { url: string; method: string } | undefined;
    server.use(
      ...proxiesHandlers,
      http.all(PASSTHROUGH, ({ request }) => {
        sent = { url: request.url, method: request.method };
        return HttpResponse.json({ data: [] });
      }),
    );
    const user = setup();
    await loaded();

    changePath("v1/models");
    await user.click(screen.getByRole("button", { name: "SEND" }));

    await screen.findByText(/^200/);
    expect(sent?.method).toBe("GET");
    expect(new URL(sent!.url).pathname).toBe(`${API_URL}anthropic/v1/models`);
  });

  it("shows the spinner on the response tab while the request is on its way", async () => {
    let respond: () => void = () => {};
    server.use(
      ...proxiesHandlers,
      http.all(PASSTHROUGH, async () => {
        await new Promise<void>((resolve) => (respond = resolve));
        return HttpResponse.json(completion);
      }),
    );
    const user = setup();
    await loaded();

    await user.click(screen.getByRole("button", { name: "SEND" }));

    expect(screen.getByRole("tab", { name: "Response", selected: true })).toBeInTheDocument();
    expect(await screen.findByText("Waiting for the provider's response…")).toBeInTheDocument();
    respond();
    expect(await screen.findByRole("region", { name: "Reply" })).toBeInTheDocument();
  });

  it("shows that the request is on its way on the request tab too, and doesn't send it again", async () => {
    let requests = 0;
    let respond: () => void = () => {};
    server.use(
      ...proxiesHandlers,
      http.all(PASSTHROUGH, async () => {
        requests += 1;
        await new Promise<void>((resolve) => (respond = resolve));
        return HttpResponse.json(completion);
      }),
    );
    const user = setup();
    await loaded();

    await user.click(screen.getByRole("button", { name: "SEND" }));
    await user.click(screen.getByRole("tab", { name: "Request" }));
    expect(screen.getByRole("button", { name: "SENDING..." })).toBeDisabled();
    await vi.waitFor(() => expect(requests).toBe(1));
    respond();
    expect(await screen.findByRole("button", { name: "SEND" })).toBeEnabled();
    expect(requests).toBe(1);
  });

  it("shows a response that isn't JSON as it is", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    server.use(
      ...proxiesHandlers,
      http.all(PASSTHROUGH, () => new HttpResponse("<h1>Bad Gateway</h1>", { status: 502 })),
    );
    const user = setup();
    await loaded();

    await user.click(screen.getByRole("button", { name: "SEND" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The response isn't JSON.");
    expect(screen.getByLabelText("Response JSON")).toHaveValue("<h1>Bad Gateway</h1>");
  });

  it("shows a request that got no response as a network error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(
      ...proxiesHandlers,
      http.all(PASSTHROUGH, () => HttpResponse.error()),
    );
    const user = setup();
    await loaded();

    await user.click(screen.getByRole("button", { name: "SEND" }));

    expect(await screen.findByText("Network error")).toHaveClass("badge-light-danger");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("shows the Proxy's error", async () => {
    server.use(...passthroughErrorHandlers);
    const user = setup();
    await loaded();

    await user.click(screen.getByRole("button", { name: "SEND" }));

    expect(await screen.findByText(/^403/)).toHaveClass("badge-light-danger");
    expect(screen.getByRole("alert")).toHaveTextContent("The path files is not allowed.");
  });

  it("sends the request as the user edits it, and returns to the request", async () => {
    let sent: unknown;
    server.use(
      ...proxiesHandlers,
      http.all(PASSTHROUGH, async ({ request }) => {
        sent = await request.text();
        return HttpResponse.json(completion);
      }),
    );
    const user = setup();
    await loaded();

    fireEvent.change(screen.getByLabelText("Request JSON"), { target: { value: '{"edited": true}' } });
    await user.click(screen.getByRole("button", { name: "SEND" }));
    await screen.findByRole("tab", { name: "Response", selected: true });
    expect(sent).toBe('{"edited": true}');

    await user.click(screen.getByRole("tab", { name: "Request" }));
    expect(screen.getByRole("tab", { name: "Request", selected: true })).toBeInTheDocument();
    expect(screen.getByLabelText("Request JSON")).toHaveValue('{"edited": true}');
  });

  it("leaves the request empty, and can't send, when there are no Proxies", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    server.use(http.get(PROXIES_API_URL, () => HttpResponse.json({ objects: [] })));
    setup();
    await vi.waitFor(() => expect(warn).toHaveBeenCalledWith(expect.anything(), "No Proxies found from API"));
    expect(screen.getByRole("option", { name: "No proxies available" })).toBeInTheDocument();
    expect(screen.getByLabelText("Request JSON")).toHaveValue("");
    expect(screen.getByRole("button", { name: "SEND" })).toBeDisabled();
  });

  it("selects a Proxy without a template's path, with an empty request", async () => {
    const proxy = makeProxy("embedder", { allowedPaths: ["embeddings"] });
    server.use(http.get(PROXIES_API_URL, () => HttpResponse.json({ objects: [proxy] })));
    setup();
    await screen.findByRole("option", { name: "embedder" });
    expect(pathInput()).toHaveValue("embeddings");
    expect(screen.getByLabelText("Request JSON")).toHaveValue("");
  });

  it("stops loading the Proxies, quietly, when it closes", async () => {
    const error = vi.spyOn(console, "error");
    let requested = false;
    server.use(
      http.get(PROXIES_API_URL, () => {
        requested = true;
        return new Promise<Response>(() => {});
      }),
    );
    const { unmount } = render(
      <Prompt sessionContext={sessionContext} defaultTemplateId={1} proxiesApiUrl={PROXIES_API_URL} />,
    );
    await vi.waitFor(() => expect(requested).toBe(true));
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(error).not.toHaveBeenCalledWith(expect.anything(), "Error fetching the Proxies:", expect.anything());
  });

  it("logs a failure to load the Proxies", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.get(PROXIES_API_URL, () => HttpResponse.error()));
    setup();
    await vi.waitFor(() =>
      expect(error).toHaveBeenCalledWith(expect.anything(), "Error fetching the Proxies:", expect.any(Error)),
    );
  });

  it("uses the first template without a default", async () => {
    server.use(...proxiesHandlers);
    render(
      <Prompt sessionContext={sessionContext} defaultTemplateId={undefined as never} proxiesApiUrl={PROXIES_API_URL} />,
    );
    await loaded();
    expect(requestJson()).toMatchObject({ model: "claude-haiku-4-5" });
  });

  describe("Server Logs", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("has no Server Logs tab while server logs are disabled", async () => {
      server.use(...proxiesHandlers);
      setup();
      await loaded();
      expect(screen.queryByRole("tab", { name: "Server Logs" })).not.toBeInTheDocument();
    });

    it("has a Server Logs tab, on the right, which waits for the first request", async () => {
      installFakes();
      server.use(...proxiesHandlers);
      const user = setup(LOG_STREAM_URL);
      await loaded();

      expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Request", "Response", "Server Logs"]);
      await user.click(screen.getByRole("tab", { name: "Server Logs" }));
      expect(screen.getByRole("tab", { name: "Server Logs", selected: true })).toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent("Send a request to see its server logs here.");
      expect(FakeEventSource.instances).toHaveLength(0);
    });

    it("streams the server logs of each request that it sends, which its own request id tags", async () => {
      installFakes();
      const requestIds: (string | null)[] = [];
      server.use(
        ...proxiesHandlers,
        http.all(PASSTHROUGH, ({ request }) => {
          requestIds.push(request.headers.get("X-Smarter-RequestId"));
          return HttpResponse.json(completion);
        }),
      );
      const user = setup(LOG_STREAM_URL);
      await loaded();

      await user.click(screen.getByRole("button", { name: "SEND" }));
      await screen.findByRole("region", { name: "Reply" });
      expect(requestIds[0]).toMatch(/^[0-9a-f]{32}$/);
      expect(requestIds[0]).not.toBe(sessionContext.smarterRequestId);
      const stream = FakeEventSource.latest();
      expect(stream.url).toBe(`${LOG_STREAM_URL}?request_id=${requestIds[0]}&level=DEBUG`);

      await user.click(screen.getByRole("tab", { name: "Server Logs" }));
      act(() => stream.open());
      act(() => stream.emit(bulkLogs, "bulk"));
      expect(screen.getByRole("log", { name: "Server logs" })).toHaveTextContent("passthrough request received");

      // the next request has its own id, and its own logs.
      await user.click(screen.getByRole("tab", { name: "Request" }));
      await user.click(screen.getByRole("button", { name: "SEND" }));
      await screen.findByRole("region", { name: "Reply" });
      expect(requestIds[1]).not.toBe(requestIds[0]);
      expect(stream.closed).toBe(true);
      expect(FakeEventSource.latest().url).toContain(`request_id=${requestIds[1]}`);
      await user.click(screen.getByRole("tab", { name: "Server Logs" }));
      expect(screen.getByRole("log", { name: "Server logs" })).toBeEmptyDOMElement();
    });
  });
});
