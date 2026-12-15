/** How Latest Runtime Activity shows when a message was posted, and the outcome of the workflow that posted it. */

/** When the message was posted, e.g. Dec 15, 2026, 2:15 PM, in the browser's time zone. */
export function formatPostedAt(postedAt: string): string {
  const parsed = new Date(postedAt);
  return Number.isNaN(parsed.getTime())
    ? postedAt
    : parsed.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** The outcome of a workflow's result, by the emoji it starts with, which the backend kept from Slack's codes. */
export type MessageStatus = "passed" | "failed" | "warning" | "other";

const STATUS_EMOJI: [string, MessageStatus][] = [
  ["✅", "passed"],
  ["✔️", "passed"],
  ["🟢", "passed"],
  ["❌", "failed"],
  ["🔴", "failed"],
  ["⚠️", "warning"],
  ["🚨", "warning"],
  ["🟡", "warning"],
];

/**
 * The outcome of the workflow that posted a message, e.g. "passed" for "✅ Deployed v1.2.3".
 *
 * @param text - The message's text.
 * @returns Its outcome, or "other" for a message that doesn't start with one of the outcomes' emoji.
 */
export function messageStatus(text: string): MessageStatus {
  const start = text.trimStart();
  for (const [emoji, status] of STATUS_EMOJI) {
    if (start.startsWith(emoji)) return status;
  }
  return "other";
}
