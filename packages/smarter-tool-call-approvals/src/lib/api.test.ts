import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { makeApproval, makePage, sessionContext } from "@/mocks/fixtures";
import { decideConflictHandlers, handlers, listErrorHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { decideApproval, decideUrl, fetchApprovals, LIST_URL } from "./api";

describe("the approvals api", () => {
  it("names its urls", () => {
    expect(LIST_URL).toBe("/api/web/llmtool/approvals/listview/");
    expect(decideUrl(7)).toBe("/api/web/llmtool/approvals/decide/7/");
  });

  it("fetches the list with a POST", async () => {
    server.use(...handlers());
    const page = await fetchApprovals(sessionContext);
    expect(page).toEqual(makePage());
  });

  it("throws the server's message when the list fails", async () => {
    server.use(...listErrorHandlers);
    await expect(fetchApprovals(sessionContext)).rejects.toThrow("Database unavailable");
  });

  it("sends a decision, with its note, as JSON", async () => {
    let body: unknown = null;
    server.use(
      http.post("/api/web/llmtool/approvals/decide/:approvalId/", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ approval: makeApproval() }, { status: 202 });
      }),
    );
    const answer = await decideApproval(sessionContext, 1, { decision: "deny", reason: "Not today." });
    expect(body).toEqual({ decision: "deny", reason: "Not today." });
    expect(answer.approval.id).toBe(1);
  });

  it("throws the server's message when it refuses a decision", async () => {
    server.use(...decideConflictHandlers);
    await expect(decideApproval(sessionContext, 1, { decision: "approve", reason: "" })).rejects.toThrow(
      "The request no longer waits.",
    );
  });
});
