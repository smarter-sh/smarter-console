import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import {
  BLOCKED_MESSAGE,
  DIAGRAM_LOCATOR,
  diagramErrorHandlers,
  diagramHandlers,
  hiddenCheck,
  makeCheck,
  promptPath,
  proxyPath,
  uncheckedPath,
} from "../../mocks/diagrams";
import { sessionContext } from "../../mocks/example";
import { diagramUrl } from "./api";
import type { PromptPath, TriedCheck } from "./contract.gen";
import { PromptPathDiagram } from "./PromptPath";

async function renderPath(path: PromptPath = promptPath) {
  server.use(...diagramHandlers({ path }));
  const view = render(<PromptPathDiagram sessionContext={sessionContext} recordLocator={DIAGRAM_LOCATOR} />);
  await screen.findByRole("list", { name: "The message's way to the model" });
  return view;
}

/** The text of each step of one way, in order. */
function stepsOf(name: string): string[] {
  const list = screen.getByRole("list", { name });

  return Array.from(list.children).map((step) => step.textContent ?? "");
}
const messageSteps = () => stepsOf("The message's way to the model");
const replySteps = () => stepsOf("The reply's way back");

describe("PromptPathDiagram", () => {
  it("shows each guardrail in its order, what it does, and the model between them", async () => {
    await renderPath();
    const [writes, first, second] = messageSteps();
    expect(writes).toBe("Someone writes a message");
    expect(first).toContain("priority 10");
    expect(first).toContain("no_cards");
    expect(first).toContain("Stops the message");
    expect(first).toContain(`They see: “${BLOCKED_MESSAGE}”`);
    expect(first).toContain("Stops it too if the check itself fails");
    expect(second).toContain("Hides what it finds, and lets the rest through");
    expect(second).toContain("Checks the reply too");

    const [advice, emails, reads] = replySteps();
    expect(advice).toContain("Only records what it finds");
    expect(advice).toContain("It would stop it if it were enforced.");
    expect(advice).toContain("Asks an AI model, which costs a little each time");
    expect(emails).toContain("Checks the message too");
    expect(reads).toBe("They read the reply");

    expect(screen.getByText("gpt-5-mini")).toBeInTheDocument();
    expect(screen.getByText("openai")).toBeInTheDocument();
    expect(screen.getByText("weather")).toBeInTheDocument();
    expect(screen.getByText("1 that you can't see")).toBeInTheDocument();
    expect(screen.getByText("Turned off, so they check nothing: old_filter.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "no_cards" })).toHaveAttribute("href", "/guardrail/guardrails/no_cards/");
  });

  it("warns of a guardrail that would block, but that is in monitor mode", async () => {
    await renderPath();
    expect(screen.getByRole("status")).toHaveTextContent(
      "no_legal_advice is set to stop what it finds, but it is in monitor mode, so it only records it. It stops nothing until its mode is enforce.",
    );
  });

  it("says how many checks can stop something", async () => {
    await renderPath({ ...promptPath, output: [] });
    expect(screen.getByRole("status")).toHaveTextContent("1 check on this path can stop a message or a reply.");
  });

  it("says that everything gets through, when no guardrail stops anything", async () => {
    await renderPath({ ...promptPath, input: [makeCheck("hide_emails")], output: [] });
    expect(screen.getByRole("status")).toHaveTextContent("Every message and every reply gets through.");
  });

  it("says that nothing checks a prompt, without a text to try", async () => {
    await renderPath(uncheckedPath);
    expect(screen.getByRole("status")).toHaveTextContent("Nothing checks the message or the reply.");
    expect(screen.queryByRole("button", { name: "Try it" })).not.toBeInTheDocument();
  });

  it("says what every other action does, enforced or not", async () => {
    await renderPath({
      ...promptPath,
      input: [
        makeCheck("a", { action: "transform" }),
        makeCheck("b", { action: "flag" }),
        makeCheck("c", { action: "escalate" }),
        makeCheck("d", { action: "log" }),
      ],
      output: [
        makeCheck("e", { action: "block" }),
        makeCheck("f", { action: "redact", isMonitor: true }),
        makeCheck("g", { action: "transform", isMonitor: true }),
        makeCheck("h", { action: "flag", isMonitor: true }),
      ],
    });
    const message = messageSteps();
    expect(message[1]).toContain("Rewrites the text, and lets it through");
    expect(message[2]).toContain("Lets it through, flagged for review");
    expect(message[3]).toContain("Lets it through, and asks a person to review it");
    expect(message[4]).toContain("Lets it through, and records it");
    const reply = replySteps();
    expect(reply[0]).toContain("Stops the reply");
    expect(reply[1]).toContain("It would hide what it finds if it were enforced.");
    expect(reply[2]).toContain("It would rewrite the text if it were enforced.");
    expect(reply[3]).toContain("It would act if it were enforced.");
  });

  it("shows a Proxy's path, with a guardrail that the user can't see", async () => {
    await renderPath(proxyPath);
    const [sends, hidden] = messageSteps();
    expect(sends).toBe("An app sends a request");
    expect(hidden).toContain("A guardrail that you can't see");
    expect(hidden).toContain("You can't see what it does");
    expect(replySteps()).toEqual(["The app gets the reply"]);
    expect(screen.getByText("The model that the app names")).toBeInTheDocument();
  });

  it("says that a Proxy that is turned off refuses everything", async () => {
    await renderPath({ ...proxyPath, isOn: false });
    expect(screen.getByRole("status")).toHaveTextContent("This Proxy is turned off, so it refuses every request");
  });

  it("names neither a model nor a Provider that it doesn't know", async () => {
    await renderPath({ ...promptPath, model: { provider: null, model: null, tools: [], hiddenTools: 0 } });
    expect(screen.getByText("The Provider's model")).toBeInTheDocument();
    expect(screen.getByText("A Provider that you can't see")).toBeInTheDocument();
    expect(screen.queryByText("It can use")).not.toBeInTheDocument();
  });

  it("asks for nothing until it is shown, and says why it can't be", async () => {
    server.use(...diagramErrorHandlers);
    const props = { sessionContext, recordLocator: DIAGRAM_LOCATOR };
    const { rerender } = render(<PromptPathDiagram {...props} isShown={false} />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    rerender(<PromptPathDiagram {...props} isShown />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Not found.");
  });
});

describe("trying a text", () => {
  async function tryIt(text: string) {
    const user = userEvent.setup();
    await user.type(screen.getByRole("textbox", { name: "Try it with your own text" }), text);
    await user.click(screen.getByRole("button", { name: "Try it" }));
    return user;
  }

  it("shows which guardrail stopped it, and what it didn't reach", async () => {
    await renderPath();
    expect(screen.getByRole("button", { name: "Try it" })).toBeDisabled();
    await tryIt("My card is 4111");
    expect(await screen.findByText("no_cards stops the message. The sender sees:")).toBeInTheDocument();
    const [, first, second] = messageSteps();
    expect(first).toContain("Stopped it");
    expect(second).toContain("Not reached");
    expect(screen.getByText("no_cards says: A card number")).toBeInTheDocument();
    // the reply wasn't tried.
    expect(replySteps()[0]).not.toContain("Not reached");
  });

  it("shows what the model gets, after a guardrail changed the text", async () => {
    await renderPath();
    await tryIt("Write to ada@example.com");
    expect(await screen.findByText("The model gets:")).toBeInTheDocument();
    expect(screen.getByText("Write to [REDACTED]")).toBeInTheDocument();
    const [, first, second] = messageSteps();
    expect(first).toContain("Found nothing");
    expect(second).toContain("Hid what it found");
  });

  it("tries a reply, and forgets the result when the kind of text changes", async () => {
    const check = (outcome: TriedCheck["outcome"]): TriedCheck => ({ name: "x", outcome, text: null, reason: null });
    server.use(
      ...diagramHandlers({
        result: {
          stage: "output",
          isBlocked: true,
          text: "No.",
          checks: [check("monitored"), { ...check("failed_blocked"), name: null }],
        },
      }),
    );
    render(<PromptPathDiagram sessionContext={sessionContext} recordLocator={DIAGRAM_LOCATOR} />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("radio", { name: "A reply" }));
    expect(screen.getByText(/Those that ask an AI model cost a little/)).toBeInTheDocument();
    await tryIt("You should sue them.");
    expect(await screen.findByText("The reply is stopped. The reader sees this instead:")).toBeInTheDocument();
    expect(replySteps()[0]).toContain("Only recorded it");
    expect(replySteps()[1]).toContain("The check failed, and stopped it");

    await user.click(screen.getByRole("radio", { name: "A message" }));
    expect(screen.queryByText("No.")).not.toBeInTheDocument();
    expect(screen.getByText(/It isn't sent to a model, and nothing is saved/)).toBeInTheDocument();
  });

  it("says each other thing that a guardrail can do, and what the reader gets", async () => {
    const outcomes = ["logged", "flagged", "transformed", "escalated", "failed"] as const;
    const checks = outcomes.map((outcome) => ({ name: outcome, outcome, text: null, reason: null }));
    const output = outcomes.map((name) => makeCheck(name));
    server.use(
      ...diagramHandlers({
        path: { ...promptPath, input: [], output: [...output] },
        result: { stage: "output", isBlocked: false, text: "Fine.", checks },
      }),
    );
    render(<PromptPathDiagram sessionContext={sessionContext} recordLocator={DIAGRAM_LOCATOR} />);
    await screen.findByRole("button", { name: "Try it" });
    // only replies are checked, so there is nothing to choose.
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    await tryIt("Fine.");
    expect(await screen.findByText("The reader gets:")).toBeInTheDocument();
    const texts = ["Recorded it", "Flagged it", "Rewrote it", "Asked for a review", "let it through"];
    texts.forEach((text, index) => expect(replySteps()[index]).toContain(text));
  });

  it("says why a text couldn't be tried", async () => {
    await renderPath({ ...promptPath, input: [hiddenCheck] });
    server.use(
      http.post(diagramUrl(DIAGRAM_LOCATOR, "prompt-path"), () =>
        HttpResponse.json({ error: "Your budget is used up." }, { status: 402 }),
      ),
    );
    await tryIt("hello");
    expect(await screen.findByRole("alert")).toHaveTextContent("Your budget is used up.");
    await waitFor(() => expect(screen.getByRole("button", { name: "Try it" })).toBeEnabled());
    expect(
      within(screen.getByRole("group", { name: "What happens to a prompt" })).queryByText("Not reached"),
    ).not.toBeInTheDocument();
  });
});
