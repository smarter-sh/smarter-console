/**
 * The files that the person attaches to their next message.
 *
 * Each file is uploaded as soon as the person picks, pastes or drops it. A worker of the platform's prepares it for the
 * LLM: it shrinks an image, and extracts a document's text, or what is said in a recording. The chat asks the
 * attachment api until every file is ready, and the message is sent with the files' tokens.
 *
 * The LLMClient's manifest turns it on, with spec.config.media.attachments, which the configuration reports as
 * llmclient.app_attachments.
 */
import { useEffect, useRef, useState, type RefObject } from "react";

import { loggerPrefix } from "@/const";
import { fetchAttachments, removeAttachment, uploadAttachment } from "@/lib/api";
import { gettext } from "@/lib/i18n";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import type { Attachment } from "@/types";

/** How often the chat asks whether its files are ready, in milliseconds. */
export const ATTACHMENT_POLL_MS = 1000;

/** How long a file may take, in milliseconds: longer than the platform's worker takes at most. */
export const ATTACHMENT_TIMEOUT_MS = 6 * 60 * 1000;

/** How many files a message may have, as the platform allows. */
export const MAX_ATTACHMENTS = 10;

/** The images that every browser shows, so that the person sees theirs before it is uploaded. */
const SHOWN_IMAGES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

/** A file in the message box. */
export interface DraftAttachment {
  /** Its id in the message box, which it has before it is uploaded. */
  key: number;
  name: string;
  /** A url of the image that the browser has, for its thumbnail. */
  preview: string | null;
  /** When it was added, in milliseconds. */
  addedAt: number;
  /** The file as the platform knows it, once it is uploaded. */
  attachment: Attachment | null;
  /** Why it can't be sent. */
  error: string | null;
}

/** Whether the person must still wait for a file. */
export function isPending({ attachment, error }: DraftAttachment): boolean {
  return error === null && attachment?.status !== "ready";
}

/** The files of a paste or a drop, or none if it is text that also comes as a picture, e.g. cells of a spreadsheet. */
export function filesOf(data: DataTransfer | null): File[] {
  const files = Array.from(data?.files ?? []);
  const hasText = !!data?.getData("text/plain") && !!data.getData("text/html");
  return hasText ? [] : files;
}

export function useAttachments(
  { apiUrl, config, cookies, context, sessionUser }: Configuration,
  dropRef: RefObject<HTMLElement | null>,
) {
  const [items, setItems] = useState<DraftAttachment[]>([]);
  const [isDropping, setIsDropping] = useState(false);
  const keyRef = useRef(0);
  const available = !!config?.llmclient?.app_attachments;
  // the files belong to the session in which they were uploaded, so a new chat starts without them.
  const sessionKey = config?.session_key;
  const [itemsSession, setItemsSession] = useState(sessionKey);
  if (itemsSession !== sessionKey) {
    setItemsSession(sessionKey);
    setItems([]);
  }

  /** Changes one of the files, if it is still in the message box. */
  function update(key: number, change: Partial<DraftAttachment>) {
    setItems((previous) => previous.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  /** Uploads a file. */
  async function upload(key: number, file: File) {
    if (!config) return;
    try {
      const attachment = await uploadAttachment(apiUrl, cookies, context, config, file, sessionUser());
      update(key, { attachment, error: attachment.status === "failed" ? failureOf(attachment) : null });
    } catch (error) {
      console.error(`${loggerPrefix} Uploading a file failed:`, error);
      update(key, { error: error instanceof Error ? error.message : gettext("The file could not be uploaded.") });
    }
  }

  /** Adds files to the message box, and uploads them. */
  function add(files: File[]) {
    if (!available) return;
    const added = files.slice(0, Math.max(0, MAX_ATTACHMENTS - items.length)).map((file) => {
      keyRef.current += 1;
      const item: DraftAttachment = {
        key: keyRef.current,
        name: file.name,
        preview: SHOWN_IMAGES.includes(file.type) ? URL.createObjectURL(file) : null,
        addedAt: Date.now(),
        attachment: null,
        error: null,
      };
      return { item, file };
    });
    if (added.length === 0) return;
    setItems((previous) => [...previous, ...added.map(({ item }) => item)]);
    for (const { item, file } of added) void upload(item.key, file);
  }

  /** Takes a file out of the message box, and deletes it from the platform. */
  function remove(key: number) {
    const item = items.find((each) => each.key === key);
    if (!item) return;
    if (item.preview) URL.revokeObjectURL(item.preview);
    setItems((previous) => previous.filter((each) => each.key !== key));
    const token = item.attachment?.token;
    if (!config || !token) return;
    // the conversation deletes the file later, if this fails.
    removeAttachment(apiUrl, cookies, context, config, token, sessionUser()).catch((error) =>
      console.error(`${loggerPrefix} Deleting a file failed:`, error),
    );
  }

  /** Empties the message box, whose files are sent, and returns them. */
  function take(): Attachment[] {
    const files: Attachment[] = [];
    for (const { attachment, preview } of items) {
      if (preview) URL.revokeObjectURL(preview);
      if (attachment?.status === "ready") files.push(attachment);
    }
    setItems([]);
    return files;
  }

  // asks for the files that are being processed, until there are none.
  const waitingTokens = items
    .filter((item) => isPending(item) && item.attachment)
    .map((item) => item.attachment?.token)
    .join(" ");
  const pollRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    pollRef.current = async () => {
      if (!config) return;
      const tokens = waitingTokens.split(" ");
      let files: Attachment[] = [];
      try {
        files = await fetchAttachments(apiUrl, cookies, context, config, tokens, sessionUser());
      } catch (error) {
        // the next question may succeed, until the file has taken too long.
        console.error(`${loggerPrefix} Asking for the files failed:`, error);
      }
      setItems((previous) => previous.map((item) => withStatus(item, files)));
    };
  });
  useEffect(() => {
    if (!waitingTokens) return undefined;
    let stopped = false;
    let timer: number | undefined;
    const poll = async () => {
      await pollRef.current();
      if (!stopped) timer = window.setTimeout(() => void poll(), ATTACHMENT_POLL_MS);
    };
    timer = window.setTimeout(() => void poll(), ATTACHMENT_POLL_MS);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [waitingTokens]);

  // dropping files anywhere on the chat attaches them.
  const addRef = useRef(add);
  useEffect(() => {
    addRef.current = add;
  });
  useEffect(() => {
    const element = dropRef.current;
    if (!element || !available) return undefined;
    const hasFiles = (event: DragEvent) => !!event.dataTransfer?.types.includes("Files");
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      // a browser opens a file that is dropped on a page that doesn't say that it takes it.
      event.preventDefault();
      setIsDropping(true);
    };
    const onDragLeave = (event: DragEvent) => {
      // moving between the chat's own elements isn't leaving it.
      if (event.relatedTarget instanceof Node && element.contains(event.relatedTarget)) return;
      setIsDropping(false);
    };
    const onDrop = (event: DragEvent) => {
      setIsDropping(false);
      if (!hasFiles(event)) return;
      event.preventDefault();
      addRef.current(Array.from(event.dataTransfer?.files ?? []));
    };
    element.addEventListener("dragover", onDragOver);
    element.addEventListener("dragleave", onDragLeave);
    element.addEventListener("drop", onDrop);
    return () => {
      element.removeEventListener("dragover", onDragOver);
      element.removeEventListener("dragleave", onDragLeave);
      element.removeEventListener("drop", onDrop);
    };
  }, [available, dropRef]);

  const isBusy = items.some(isPending);
  const hasReady = items.some((item) => item.attachment?.status === "ready");
  return { available, items, isBusy, hasReady, isDropping, add, remove, take };
}

/** Why a file can't be read, in the platform's words. */
function failureOf(attachment: Attachment): string {
  return attachment.error ?? gettext("The file can't be read.");
}

/** A file in the message box, with what the platform now says of it. */
function withStatus(item: DraftAttachment, files: Attachment[]): DraftAttachment {
  if (!isPending(item) || !item.attachment) return item;
  const token = item.attachment.token;
  const attachment = files.find((file) => file.token === token);
  if (attachment && attachment.status !== "processing") {
    return { ...item, attachment, error: attachment.status === "failed" ? failureOf(attachment) : null };
  }
  if (Date.now() - item.addedAt > ATTACHMENT_TIMEOUT_MS) {
    return { ...item, error: gettext("The file took too long to read.") };
  }
  return item;
}

export type Attachments = ReturnType<typeof useAttachments>;
