import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import MessageFeedback from "@/components/MessageFeedback/Component";

const settings = { buttons: true, swipe: false };

/** Swipes the message with a finger. jsdom has no PointerEvent. */
function swipe(message: Element, x: number) {
  for (const [target, type, clientX] of [
    [message, "pointerdown", 0],
    [window, "pointermove", x],
    [window, "pointerup", x],
  ] as const) {
    const event = new MouseEvent(type, { bubbles: true, clientX });
    Object.assign(event, { pointerId: 1, pointerType: "touch", isPrimary: true });
    target.dispatchEvent(event);
  }
}

describe("MessageFeedback", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("likes, dislikes, and withdraws with the pressed button", async () => {
    const onVote = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<MessageFeedback settings={settings} vote={null} onVote={onVote} />);
    await user.click(screen.getByRole("button", { name: "I like this" }));
    expect(onVote).toHaveBeenLastCalledWith("like");
    rerender(<MessageFeedback settings={settings} vote="like" onVote={onVote} />);
    expect(screen.getByRole("button", { name: "I like this" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "I don't like this" }));
    expect(onVote).toHaveBeenLastCalledWith("dislike");
    await user.click(screen.getByRole("button", { name: "I like this" }));
    expect(onVote).toHaveBeenLastCalledWith(null);
  });

  it("votes that it has no opinion either way, and withdraws the vote", async () => {
    const onVote = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<MessageFeedback settings={settings} vote={null} onVote={onVote} />);
    await user.click(screen.getByRole("button", { name: "No opinion either way" }));
    expect(onVote).toHaveBeenLastCalledWith("neutral");
    rerender(<MessageFeedback settings={settings} vote="neutral" onVote={onVote} />);
    expect(screen.getByRole("button", { name: "No opinion either way" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "I like this" })).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "No opinion either way" }));
    expect(onVote).toHaveBeenLastCalledWith(null);
  });

  it("on a phone with swipes alone, shows the buttons only once there is a vote", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const onVote = vi.fn();
    const message = (vote: "like" | null) => (
      <section className="cs-message" data-testid="message">
        <MessageFeedback settings={{ buttons: false, swipe: true }} vote={vote} onVote={onVote} />
      </section>
    );
    const { rerender } = render(message(null));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    swipe(screen.getByTestId("message"), 100);
    expect(onVote).toHaveBeenLastCalledWith("like");
    rerender(message("like"));
    expect(screen.getAllByRole("button")).toHaveLength(3);
    // a second swipe to the right changes nothing.
    swipe(screen.getByTestId("message"), 100);
    expect(onVote).toHaveBeenCalledTimes(1);
    swipe(screen.getByTestId("message"), -100);
    expect(onVote).toHaveBeenLastCalledWith("dislike");
  });

  it("with a mouse, swipes alone are buttons", () => {
    render(<MessageFeedback settings={{ buttons: false, swipe: true }} vote={null} onVote={() => {}} />);
    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("waits while a vote is saved, and says when it wasn't", () => {
    render(<MessageFeedback settings={settings} vote={null} onVote={() => {}} disabled failed />);
    expect(screen.getByRole("button", { name: "I like this" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Your feedback wasn't saved. Please try again.");
  });
});
