import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { server } from "@test/server";

import type { AppTeamRun } from "../contract.gen";
import { projectUrl } from "../lib/api";
import { sessionContext, team } from "../mocks/fixtures";
import { TeamPanel } from "./TeamPanel";

const PROJECT_ID = "rMTAwx";

beforeEach(() => localStorage.clear());

function panel(run: AppTeamRun | null, isReporting = false) {
  return <TeamPanel sessionContext={sessionContext} projectId={PROJECT_ID} team={run} isReporting={isReporting} />;
}

describe("TeamPanel", () => {
  it("shows the plan, and who does each step", () => {
    render(panel(team));
    expect(screen.getByRole("status")).toHaveTextContent("The team is at work: 1 of 4 steps done");
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps[0]).toHaveTextContent("Write the clinic's price list");
    expect(steps[0]).toHaveTextContent("Writer · 1m 35s");
    expect(screen.getByRole("img", { name: "Done" })).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "In progress" })).toHaveLength(2);
  });

  it.each<[Partial<AppTeamRun>, string]>([
    [{ steps: [] }, "The team is planning the work"],
    [{ steps: team.steps.slice(0, 1) }, "The planner is reading the results: 1 of 1 steps done"],
    [{ status: "waiting" }, "The team needs an answer from you"],
    [{ status: "succeeded" }, "The team has finished"],
    [{ status: "cancelled" }, "You stopped the team"],
    [{ status: "max_iterations_exceeded" }, "The team could not finish"],
  ])("says how far the team is: %o", (change, text) => {
    render(panel({ ...team, ...change }));
    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("stops the team, and says why if it can't", async () => {
    const user = userEvent.setup();
    const url = projectUrl(PROJECT_ID, "team/cancel/");
    let isStopped = false;
    server.use(
      http.post(url, () => {
        isStopped = true;
        return HttpResponse.json({ ...team, status: "cancelled" });
      }),
    );
    render(panel(team));
    const stop = screen.getByRole("button", { name: "Stop the team" });
    await user.click(stop);
    await waitFor(() => expect(isStopped).toBe(true));
    await waitFor(() => expect(stop).toBeEnabled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const refusal = { error: "The team isn't at work on this app." };
    server.use(http.post(url, () => HttpResponse.json(refusal, { status: 409 })));
    await user.click(stop);
    expect(await screen.findByRole("alert")).toHaveTextContent("The team isn't at work on this app.");
  });

  it("keeps a finished plan until the person closes it, and shows the next run", async () => {
    const user = userEvent.setup();
    const finished: AppTeamRun = { ...team, status: "failed", error: "The run failed." };
    const { rerender } = render(panel(finished, true));
    expect(screen.getByText("The run failed.")).toBeInTheDocument();
    expect(screen.getByText("App Builder is writing to you about it…")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close the plan" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    rerender(panel({ ...team, id: team.id + 1 }));
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("shows nothing for an app that the team never worked on", () => {
    const { container } = render(panel(null));
    expect(container).toBeEmptyDOMElement();
  });
});
