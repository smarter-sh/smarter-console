import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CONFIG_URL, TRANSCRIPTION_URL, apiErrorResponse, config, props } from "@/mocks/fixtures";
import { chatHandlers } from "@/mocks/handlers";
import { server } from "@test/server";
import SmarterChat from "@/components/SmarterChat/Component";
import {
  MAX_RECORDING_SECONDS,
  RECORDING_BITS_PER_SECOND,
  base64Of,
  recordingFormat,
} from "@/components/SmarterChat/useMicrophone";

vi.mock("mermaid", async () => ({ default: (await import("@/mocks/mermaid")).fakeMermaid }));

const WELCOME = "Welcome to Stackademy! How can I help you today?";

/** A browser's MediaRecorder, which records the bytes "abc" in the formats that supported() accepts. */
class FakeRecorder {
  static supported: (mimeType: string) => boolean = (mimeType) => mimeType === "audio/webm";
  static isTypeSupported(mimeType: string) {
    return FakeRecorder.supported(mimeType);
  }
  static last: FakeRecorder | null = null;
  state: "inactive" | "recording" = "inactive";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(
    public stream: MediaStream,
    public options: MediaRecorderOptions,
  ) {
    FakeRecorder.last = this;
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["abc"]) });
    this.onstop?.();
  }
}

const track = { stop: vi.fn() };
const getUserMedia = vi.fn(async () => ({ getTracks: () => [track] }) as unknown as MediaStream);

/** The configuration of an LLMClient with a microphone. */
function microphoneConfig() {
  return { ...config, llmclient: { ...config.llmclient, app_microphone: true } };
}

describe("the microphone", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    document.cookie = "csrftoken=the-csrf-token; path=/";
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
    FakeRecorder.supported = (mimeType: string) => mimeType === "audio/webm";
    track.stop.mockClear();
    getUserMedia.mockClear();
    // the first handler that matches answers, so the microphone's configuration comes before the chat's.
    server.use(
      http.post(CONFIG_URL, () => HttpResponse.json({ data: microphoneConfig() })),
      ...chatHandlers,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("records the person, and puts the recording's text in the message box", async () => {
    let body: unknown;
    server.use(
      http.post(TRANSCRIPTION_URL, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: { smarter_transcription: { text: "what is <b>python</b>?" } } });
      }),
    );
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await user.click(screen.getByRole("button", { name: "Say your message" }));
    const stop = await screen.findByRole("button", { name: "Stop recording" });
    expect(stop).toHaveAttribute("aria-pressed", "true");
    expect(FakeRecorder.last?.options).toEqual({
      mimeType: "audio/webm",
      audioBitsPerSecond: RECORDING_BITS_PER_SECOND,
    });
    await user.click(stop);
    const box = screen.getByRole("textbox", { name: "Message" });
    // the text is put in the box as text, never as html.
    await waitFor(() => expect(box).toHaveTextContent("what is <b>python</b>?"));
    expect(body).toEqual({
      session_key: expect.any(String),
      smarter_transcription: { format: "webm", data: btoa("abc") },
    });
    expect(track.stop).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Say your message" })).toHaveAttribute("aria-pressed", "false");
  });

  it("stops by itself after the longest recording", async () => {
    server.use(
      http.post(TRANSCRIPTION_URL, () => HttpResponse.json({ data: { smarter_transcription: { text: "hi" } } })),
    );
    const timeout = vi.spyOn(window, "setTimeout");
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await user.click(screen.getByRole("button", { name: "Say your message" }));
    await screen.findByRole("button", { name: "Stop recording" });
    const call = timeout.mock.calls.find(([, delay]) => delay === MAX_RECORDING_SECONDS * 1000);
    expect(call).toBeDefined();
    (call![0] as () => void)();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Message" })).toHaveTextContent("hi"));
  });

  it("adds an error to the thread when the transcription fails", async () => {
    server.use(http.post(TRANSCRIPTION_URL, () => HttpResponse.json(apiErrorResponse(), { status: 502 })));
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await user.click(screen.getByRole("button", { name: "Say your message" }));
    await user.click(await screen.findByRole("button", { name: "Stop recording" }));
    await waitFor(() => expect(console.error).toHaveBeenCalledWith(expect.any(String), expect.anything()));
    expect(screen.getByRole("textbox", { name: "Message" })).toHaveTextContent("");
  });

  it("adds an error when the person refuses the microphone", async () => {
    getUserMedia.mockRejectedValueOnce(new Error("NotAllowedError"));
    const user = userEvent.setup();
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    await user.click(screen.getByRole("button", { name: "Say your message" }));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Stop recording" })).not.toBeInTheDocument();
  });

  it("is hidden without the LLMClient's microphone, or the browser's", async () => {
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: config })));
    const { unmount } = render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    expect(screen.queryByRole("button", { name: "Say your message" })).not.toBeInTheDocument();
    unmount();
    server.use(http.post(CONFIG_URL, () => HttpResponse.json({ data: microphoneConfig() })));
    FakeRecorder.supported = () => false;
    render(<SmarterChat {...props} />);
    await screen.findByText(WELCOME);
    expect(screen.queryByRole("button", { name: "Say your message" })).not.toBeInTheDocument();
  });
});

describe("recordingFormat", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is the first format that the browser records in, or null", () => {
    vi.stubGlobal("MediaRecorder", { isTypeSupported: (mimeType: string) => mimeType === "audio/mp4" });
    expect(recordingFormat()).toEqual({ mimeType: "audio/mp4", format: "mp4" });
    vi.stubGlobal("MediaRecorder", undefined);
    expect(recordingFormat()).toBeNull();
  });
});

describe("base64Of", () => {
  it("encodes a recording larger than one piece", async () => {
    const bytes = new Uint8Array(0x8000 * 2 + 5).map((_, index) => index % 256);
    const encoded = await base64Of(new Blob([bytes]));
    const decoded = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    expect(decoded).toEqual(bytes);
  });
});
