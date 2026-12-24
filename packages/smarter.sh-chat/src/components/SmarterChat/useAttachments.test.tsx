/* eslint-disable testing-library/no-node-access -- the send button, a thumbnail and the chat that files are dropped on have no role or label. */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ATTACHMENTS_URL, CONFIG_URL, PROMPT_URL, config, promptResponse, props } from "@/mocks/fixtures";
import { chatHandlers } from "@/mocks/handlers";
import { server } from "@test/server";
import { SentAttachments } from "@/components/SmarterChat/AttachmentChips";
import SmarterChat from "@/components/SmarterChat/Component";
import { MAX_ATTACHMENTS, filesOf } from "@/components/SmarterChat/useAttachments";
import { sizeText } from "@/lib/messages";
import type { Attachment } from "@/types";

vi.mock("mermaid", async () => ({ default: (await import("@/mocks/mermaid")).fakeMermaid }));

const WELCOME = "Welcome to Stackademy! How can I help you today?";

/** The attachment api: what it was asked, and the files that it has, by their tokens. */
let files: Map<string, Attachment>;
let removed: string[];
let prompts: Record<string, unknown>[];

const image = () => new File(["png"], "logo.png", { type: "image/png" });
const table = () => new File(["id,name"], "people.csv", { type: "text/csv" });

/** What the worker makes of a file. */
let prepared: Partial<Attachment>;

/** The files that were uploaded, in order, which the attachment api hasn't answered yet. */
let uploads: File[];

/**
 * Records each uploaded file from the request that the chat makes. Node's fetch sends the form of jsdom, the simulated
 * browser, but from Node 24 a handler's request.formData() can't read it back.
 */
function recordUploads() {
  const send = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    if (init?.body instanceof FormData) uploads.push(init.body.get("file") as File);
    return send(input, init);
  });
}

const attachmentHandler = http.post(ATTACHMENTS_URL, async ({ request }) => {
  if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const file = uploads.shift();
    if (!file) return HttpResponse.json({ error: { description: "There is no file." } }, { status: 400 });
    const token = `token-${files.size + 1}`;
    const attachment: Attachment = { token, name: file.name, status: "processing", size: 7 };
    files.set(token, attachment);
    return HttpResponse.json({ data: { smarter_attachments: [attachment] } });
  }
  const body = (await request.json()) as { smarter_attachments?: string[]; smarter_remove_attachment?: string };
  if (body.smarter_remove_attachment) {
    removed.push(body.smarter_remove_attachment);
    return HttpResponse.json({ data: { smarter_attachments: [] } });
  }
  const asked = (body.smarter_attachments ?? []).map((token) => ({ ...files.get(token), ...prepared }));
  return HttpResponse.json({ data: { smarter_attachments: asked } });
});

/** Renders the chat of an LLMClient that takes files. */
async function openChat() {
  render(<SmarterChat {...props} />);
  await screen.findByText(WELCOME);
  return screen.getByLabelText("Attach a file");
}

const sendButton = () => document.querySelector(".cs-button--send") as HTMLButtonElement;

/** The paste or the drop of files, or of a text. */
function transfer(of: File[], text: Record<string, string> = {}) {
  return { files: of, types: of.length ? ["Files"] : [], getData: (type: string) => text[type] ?? "" };
}

describe("attachments", () => {
  beforeEach(() => {
    files = new Map();
    removed = [];
    prompts = [];
    uploads = [];
    recordUploads();
    prepared = { status: "ready", kind: "document", url: "https://example.com/chat-media/a.csv" };
    vi.spyOn(console, "error").mockImplementation(() => {});
    // jsdom has no object urls.
    URL.createObjectURL = vi.fn(() => "blob:logo");
    URL.revokeObjectURL = vi.fn();
    document.cookie = "csrftoken=the-csrf-token; path=/";
    server.use(
      http.post(CONFIG_URL, () =>
        HttpResponse.json({ data: { ...config, llmclient: { ...config.llmclient, app_attachments: true } } }),
      ),
      http.post(PROMPT_URL, async ({ request }) => {
        prompts.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json(promptResponse());
      }),
      attachmentHandler,
      ...chatHandlers,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uploads files at once, waits until they are ready, and sends them with the message", async () => {
    const fileInput = await openChat();
    fireEvent.change(fileInput, { target: { files: [image(), table()] } });
    const list = await screen.findByRole("list", { name: "Attached files" });
    expect(within(list).getByText("logo.png")).toBeInTheDocument();
    expect(list.querySelector("img")).toHaveAttribute("src", "blob:logo");
    expect(sendButton()).toBeDisabled();
    await waitFor(() => expect(sendButton()).toBeEnabled(), { timeout: 4000 });
    const box = screen.getByRole("textbox", { name: "Message" });
    box.textContent = "what is this?";
    fireEvent.input(box);
    await userEvent.click(sendButton());
    await waitFor(() => expect(prompts).toHaveLength(1));
    expect(prompts[0].smarter_attachments).toEqual(["token-1", "token-2"]);
    expect(prompts[0].messages).toMatchObject([{ role: "user", content: "what is this?" }]);
    expect(screen.queryByRole("list", { name: "Attached files" })).not.toBeInTheDocument();
    // the conversation shows the files with the message.
    expect(screen.getByText("people.csv").closest("a")).toHaveAttribute("href", prepared.url);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:logo");
  });

  it.each(["the send button", "the Enter key"])("sends files without a text, with %s", async (how) => {
    const fileInput = await openChat();
    fireEvent.change(fileInput, { target: { files: [table()] } });
    await waitFor(() => expect(sendButton()).toBeEnabled(), { timeout: 4000 });
    if (how === "the Enter key") {
      fireEvent.keyDown(screen.getByRole("textbox", { name: "Message" }), { key: "Enter" });
    } else {
      await userEvent.click(sendButton());
    }
    await waitFor(() => expect(prompts).toHaveLength(1));
    expect(prompts[0].smarter_attachments).toEqual(["token-1"]);
    expect(await screen.findByText("Please look at what I attached.")).toBeInTheDocument();
  });

  it("removes a file, and says why one can't be read", async () => {
    prepared = { status: "failed", error: "The PDF is protected with a password." };
    const fileInput = await openChat();
    fireEvent.change(fileInput, { target: { files: [table()] } });
    expect(await screen.findByText(/protected with a password/, {}, { timeout: 4000 })).toHaveAttribute(
      "role",
      "alert",
    );
    expect(sendButton()).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Remove people.csv" }));
    expect(screen.queryByText("people.csv")).not.toBeInTheDocument();
    await waitFor(() => expect(removed).toEqual(["token-1"]));
  });

  it("says why an upload was refused", async () => {
    server.use(
      http.post(ATTACHMENTS_URL, () =>
        HttpResponse.json(
          { error: { errorClass: "BadRequest", description: "The file is larger than 50 MB.", status: 400 } },
          { status: 400 },
        ),
      ),
    );
    const fileInput = await openChat();
    fireEvent.change(fileInput, { target: { files: [table()] } });
    expect(await screen.findByText(/larger than 50 MB/)).toBeInTheDocument();
  });

  it("attaches files that are pasted, and pastes a text as text", async () => {
    await openChat();
    const box = screen.getByRole("textbox", { name: "Message" });
    fireEvent.paste(box, { clipboardData: transfer([image()]) });
    expect(await screen.findByText("logo.png")).toBeInTheDocument();
    // cells of a spreadsheet come with a picture of them.
    fireEvent.paste(box, { clipboardData: transfer([image()], { "text/plain": "1\t2", "text/html": "<table>" }) });
    expect(screen.getAllByText("logo.png")).toHaveLength(1);
  });

  it("attaches files that are dropped on the chat, ten at most", async () => {
    await openChat();
    const chat = document.querySelector(".chat-app") as HTMLElement;
    const many = Array.from({ length: MAX_ATTACHMENTS + 2 }, table);
    // the chat takes files once it has listened for them, which on a busy computer is after it shows its first message.
    await waitFor(() => {
      // eslint-disable-next-line testing-library/no-wait-for-side-effects -- a drag repeats this event until the drop.
      fireEvent.dragOver(chat, { dataTransfer: transfer(many) });
      expect(chat).toHaveClass("smarter-chat-dropping");
    });
    fireEvent.dragLeave(chat);
    expect(chat).not.toHaveClass("smarter-chat-dropping");
    fireEvent.drop(chat, { dataTransfer: transfer(many) });
    expect(await screen.findAllByText("people.csv")).toHaveLength(MAX_ATTACHMENTS);
    // a text that is dragged is not a file.
    fireEvent.dragOver(chat, { dataTransfer: transfer([]) });
    fireEvent.drop(chat, { dataTransfer: transfer([]) });
    expect(chat).not.toHaveClass("smarter-chat-dropping");
  });

  it("shows a file's size, and its link if it has one", () => {
    expect(sizeText({ width: 640, height: 480, size: 9 })).toBe("640×480");
    expect(sizeText({ size: 1500 })).toBe("2 KB");
    expect(sizeText({ size: 3 * 1024 * 1024 })).toBe("3.0 MB");
    expect(sizeText({})).toBe("");
    render(
      <SentAttachments
        files={[
          { token: "a", name: "a.png", status: "ready", kind: "image", url: "https://example.com/a.png" },
          { token: "b", name: "b.txt", status: "ready", kind: "document" },
        ]}
      />,
    );
    expect(document.querySelector("img")).toHaveAttribute("src", "https://example.com/a.png");
    expect(screen.getByText("b.txt")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /b.txt/ })).not.toBeInTheDocument();
    expect(filesOf(null)).toEqual([]);
  });
});
