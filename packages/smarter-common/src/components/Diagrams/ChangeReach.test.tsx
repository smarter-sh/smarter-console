import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { server } from "@test/server";

import { changeReach, diagramErrorHandlers, diagramHandlers, makeReached } from "../../mocks/diagrams";
import { sessionContext } from "../../mocks/example";
import { ChangeReachDiagram } from "./ChangeReach";
import type { ChangeReach } from "./contract.gen";

const LOCATOR = "example-r1";

function renderReach(reach: ChangeReach = changeReach, onOpen?: () => void) {
  server.use(...diagramHandlers({ reach }));
  return render(<ChangeReachDiagram sessionContext={sessionContext} recordLocator={LOCATOR} onOpen={onOpen} />);
}

describe("ChangeReachDiagram", () => {
  it("shows every step that a change reaches, and who would notice", async () => {
    const { container } = renderReach();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "A change to openai_api_key reaches 8 resources. 2 of them are live, so people would notice at once. They are in 2 accounts.",
    );
    const direct = within(screen.getByRole("list", { name: "Uses it directly" }));
    expect(direct.getByText("openai")).toBeInTheDocument();
    const second = within(screen.getByRole("list", { name: "One step further" }));
    const cards = second.getAllByRole("listitem").map((card) => card.textContent);
    expect(cards).toEqual([
      "LLMClientLivestackademy",
      "LLMClientNot deployedpartner_chatIn the account Partner",
      ["Proxy", "Turned off", "One that you can't see", "In another account"].join(""),
      "SqlPlugincourses",
      "2 more",
    ]);
    const third = within(screen.getByRole("list", { name: "2 steps further" }));
    expect(third.getByText("course_advisor")).toBeInTheDocument();
    // one line from each resource that is drawn: 1, then 4, and 1 of the last one's two.
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container -- the lines are decoration.
    expect(container.querySelectorAll(".smarter-reach-lines path")).toHaveLength(6);
  });

  it("opens the detail of a resource that the user may read", async () => {
    const onOpen = vi.fn();
    renderReach(changeReach, onOpen);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "stackademy" }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ recordLocator: "llmclient-stackademy" }));
    expect(screen.queryByRole("button", { name: "One that you can't see" })).not.toBeInTheDocument();
  });

  it("says that nobody would notice yet, and that there are more than it counted", async () => {
    const reach: ChangeReach = {
      ...changeReach,
      kind: "LLMClient",
      isLive: true,
      levels: [{ resources: [makeReached("Orchestrator", "team", [LOCATOR])], more: 0 }],
      total: 1,
      accounts: 1,
      live: 0,
      isPartial: true,
    };
    renderReach(reach);
    expect(await screen.findByRole("status")).toHaveTextContent(
      "A change to openai_api_key reaches 1 resource. None of them is live, so nobody would notice yet. There are more than these, which weren't counted.",
    );
    expect(screen.getByText("Live")).toBeInTheDocument();
  });

  it("is nothing when nothing uses the resource", async () => {
    const { container } = renderReach({ ...changeReach, levels: [], total: 0, accounts: 0, live: 0 });
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("is nothing when it can't be loaded, because the list below it is enough", async () => {
    server.use(...diagramErrorHandlers);
    const { container } = render(<ChangeReachDiagram sessionContext={sessionContext} recordLocator={LOCATOR} />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
