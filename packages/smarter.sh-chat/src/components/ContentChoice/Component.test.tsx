import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ContentChoice from "@/components/ContentChoice/Component";
import { formatPrice, isOrder } from "@/lib/orders";
import {
  CHECK_MESSAGE_ID,
  ORDER_MESSAGE_ID,
  PAIR_MESSAGE_ID,
  RATING_MESSAGE_ID,
  TOPICS_MESSAGE_ID,
  WELCOME_STEP_MESSAGE_ID,
  checkStep,
  loopStep,
  orderStep,
  pairQuestion,
  ratingStep,
  topicsQuestion,
  welcomeStep,
} from "@/mocks/fixtures";

const buttons = { buttons: true, swipe: false };

/** Swipes an element with a finger. jsdom has no PointerEvent. */
function swipe(element: Element, x: number) {
  for (const [target, type, clientX] of [
    [element, "pointerdown", 0],
    [window, "pointermove", x],
    [window, "pointerup", x],
  ] as const) {
    const event = new MouseEvent(type, { bubbles: true, clientX });
    Object.assign(event, { pointerId: 1, pointerType: "touch", isPrimary: true });
    target.dispatchEvent(event);
  }
}

describe("a pair", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["I prefer Short", [1]],
    ["I prefer the other one to Short", [2]],
    ["I prefer Detailed", [2]],
    ["I prefer the other one to Detailed", [1]],
    ["Both", [1, 2]],
    ["Neither", []],
  ])("%s picks %j", async (name, picks) => {
    const onAnswer = vi.fn();
    render(<ContentChoice choice={pairQuestion} feedback={buttons} onAnswer={onAnswer} />);
    await userEvent.click(screen.getByRole("button", { name }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ smarter_message_id: PAIR_MESSAGE_ID, picks, other: "" });
  });

  it("answers that the person has no opinion either way", async () => {
    const onAnswer = vi.fn();
    render(<ContentChoice choice={pairQuestion} feedback={buttons} onAnswer={onAnswer} />);
    await userEvent.click(screen.getByRole("button", { name: "No opinion" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({
      smarter_message_id: PAIR_MESSAGE_ID,
      picks: [],
      other: "",
      no_opinion: true,
    });
  });

  it("offers no opinion only where the question allows it, and shows it once answered", () => {
    const { rerender } = render(
      <ContentChoice choice={{ ...pairQuestion, allow_no_opinion: false }} feedback={buttons} onAnswer={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: "No opinion" })).not.toBeInTheDocument();
    const answer = { smarter_message_id: PAIR_MESSAGE_ID, picks: [], other: "", no_opinion: true };
    rerender(
      <ContentChoice choice={{ ...pairQuestion, status: "answered", answer }} feedback={buttons} onAnswer={vi.fn()} />,
    );
    expect(screen.getByText("No opinion either way")).toBeInTheDocument();
    expect(screen.queryByText("Your choice")).not.toBeInTheDocument();
  });

  it("displays each option's markdown, and html as text", () => {
    const options = [{ title: "A", content: "**bold**<img src=x onerror=alert(1)>" }, pairQuestion.options[1]];
    render(<ContentChoice choice={{ ...pairQuestion, options }} feedback={buttons} onAnswer={vi.fn()} />);
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByRole("group", { name: "A" })).toHaveTextContent("<img src=x onerror=alert(1)>");
  });

  it("is picked with swipes on a phone", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const onAnswer = vi.fn();
    render(<ContentChoice choice={pairQuestion} feedback={{ buttons: false, swipe: true }} onAnswer={onAnswer} />);
    expect(screen.queryByRole("button", { name: "I prefer Short" })).not.toBeInTheDocument();
    expect(screen.getByText("Swipe the one you prefer to the right.")).toBeInTheDocument();
    swipe(screen.getByRole("group", { name: "Detailed" }), 100);
    expect(onAnswer).toHaveBeenLastCalledWith(expect.objectContaining({ picks: [2] }));
    swipe(screen.getByRole("group", { name: "Detailed" }), -100);
    expect(onAnswer).toHaveBeenLastCalledWith(expect.objectContaining({ picks: [1] }));
  });

  it("marks the person's choice once it is answered, and takes no other answer", () => {
    const answer = { smarter_message_id: PAIR_MESSAGE_ID, picks: [2], other: "" };
    const choice = { ...pairQuestion, status: "answered" as const, answer };
    const onAnswer = vi.fn();
    render(<ContentChoice choice={choice} feedback={{ buttons: true, swipe: true }} onAnswer={onAnswer} />);
    expect(screen.getByRole("group", { name: "Detailed" })).toHaveTextContent("Your choice");
    expect(screen.getByRole("group", { name: "Short" })).not.toHaveTextContent("Your choice");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    swipe(screen.getByRole("group", { name: "Short" }), 100);
    expect(onAnswer).not.toHaveBeenCalled();
  });
});

describe("a multiple choice question", () => {
  it("takes as many picks as it allows, one of them the person's own answer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(<ContentChoice choice={topicsQuestion} onAnswer={onAnswer} />);
    expect(screen.getByText("Pick up to 2.")).toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "Answer" });
    expect(submit).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Databases" }));
    expect(submit).toBeEnabled();
    await user.click(screen.getByRole("checkbox", { name: "Other" }));
    // it has no text yet.
    expect(submit).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Programming" })).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Your own answer" }), " Robots ");
    await user.click(submit);
    const answer = { smarter_message_id: TOPICS_MESSAGE_ID, picks: [2], other: "Robots" };
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(answer);
  });

  it("unpicks an option", async () => {
    const user = userEvent.setup();
    render(<ContentChoice choice={topicsQuestion} onAnswer={vi.fn()} />);
    await user.click(screen.getByRole("checkbox", { name: "Databases" }));
    await user.click(screen.getByRole("checkbox", { name: "Databases" }));
    expect(screen.getByRole("button", { name: "Answer" })).toBeDisabled();
  });

  it("with one pick, replaces it", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(<ContentChoice choice={{ ...topicsQuestion, max_picks: 1 }} onAnswer={onAnswer} />);
    expect(screen.getByText("Pick one.")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Other" }));
    await user.click(screen.getByRole("radio", { name: "Programming" }));
    await user.click(screen.getByRole("radio", { name: "Statistics" }));
    await user.click(screen.getByRole("button", { name: "Answer" }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ picks: [3], other: "" }));
  });

  it.each([
    [2, 2, "Pick 2."],
    [2, 3, "Pick from 2 to 3."],
  ])("says that it takes %i to %i picks", (least, most, hint) => {
    render(<ContentChoice choice={{ ...topicsQuestion, min_picks: least, max_picks: most }} onAnswer={vi.fn()} />);
    expect(screen.getByText(hint)).toBeInTheDocument();
  });

  it("displays the answer, or that there is none", () => {
    const answer = { smarter_message_id: TOPICS_MESSAGE_ID, picks: [1], other: "Robots" };
    const { unmount } = render(
      <ContentChoice choice={{ ...topicsQuestion, status: "answered", answer }} onAnswer={vi.fn()} />,
    );
    expect(screen.getByRole("checkbox", { name: "Programming" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Programming" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Your own answer" })).toHaveValue("Robots");
    expect(screen.queryByRole("button", { name: "Answer" })).not.toBeInTheDocument();
    unmount();
    render(<ContentChoice choice={{ ...topicsQuestion, status: "skipped" }} onAnswer={vi.fn()} />);
    expect(screen.getByText("You didn't answer this question.")).toBeInTheDocument();
  });
});

describe("the steps of an Interview", () => {
  it("rates with one of the numbers of the scale", async () => {
    const onAnswer = vi.fn();
    render(<ContentChoice choice={ratingStep} onAnswer={onAnswer} />);
    expect(screen.getAllByRole("button")).toHaveLength(5);
    await userEvent.click(screen.getByRole("button", { name: "4 of 5" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ smarter_message_id: RATING_MESSAGE_ID, picks: [4], other: "" });
  });

  it("marks the rating that the person gave", () => {
    const answer = { smarter_message_id: RATING_MESSAGE_ID, picks: [2], other: "" };
    render(<ContentChoice choice={{ ...ratingStep, status: "answered", answer }} onAnswer={vi.fn()} />);
    expect(screen.getByRole("button", { name: "2 of 5" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "3 of 5" })).toBeDisabled();
  });

  it("asks for a text answer in the message box, until it is answered", () => {
    const { rerender } = render(<ContentChoice choice={loopStep} onAnswer={vi.fn()} />);
    expect(screen.getByText("Write your answer in the message box.")).toBeInTheDocument();
    rerender(<ContentChoice choice={{ ...loopStep, status: "answered" }} onAnswer={vi.fn()} />);
    expect(screen.queryByText("Write your answer in the message box.")).not.toBeInTheDocument();
  });

  it("continues after content that asks nothing", async () => {
    const onAnswer = vi.fn();
    const { rerender } = render(<ContentChoice choice={welcomeStep} onAnswer={onAnswer} />);
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({
      smarter_message_id: WELCOME_STEP_MESSAGE_ID,
      picks: [],
      other: "",
    });
    rerender(<ContentChoice choice={{ ...welcomeStep, status: "answered" }} onAnswer={onAnswer} />);
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  });

  it("doesn't repeat a question that its message says, which still names the group", () => {
    render(<ContentChoice choice={ratingStep} onAnswer={vi.fn()} hideQuestion />);
    expect(screen.queryByText(ratingStep.question)).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: ratingStep.question })).toBeInTheDocument();
  });
});

describe("an order", () => {
  it("orders each item as often as its stepper says, and shows the total", async () => {
    const onAnswer = vi.fn();
    render(<ContentChoice choice={orderStep} hideQuestion onAnswer={onAnswer} />);
    const total = (text: string) => expect(screen.getByText(/^Total:/)).toHaveTextContent(text);
    total("0.00");
    await userEvent.click(screen.getByRole("button", { name: "One more Margherita" }));
    await userEvent.click(screen.getByRole("button", { name: "One more Margherita" }));
    await userEvent.click(screen.getByRole("button", { name: "One more Garlic bread" }));
    total("29.00");
    expect(screen.getByRole("button", { name: "One more Garlic bread" })).toBeDisabled();
    expect(screen.getByRole("status", { name: "How many Margherita" })).toHaveTextContent("2");
    await userEvent.click(screen.getByRole("button", { name: "One less Garlic bread" }));
    await userEvent.click(screen.getByRole("button", { name: "One more Pepperoni" }));
    await userEvent.click(screen.getByRole("button", { name: "Answer" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({
      smarter_message_id: ORDER_MESSAGE_ID,
      picks: [1, 1, 2],
      other: "",
    });
  });

  it("stops at the most items that the question takes", async () => {
    const choice = { ...orderStep, max_picks: 1 };
    render(<ContentChoice choice={choice} onAnswer={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "One more Pepperoni" }));
    expect(screen.getByRole("button", { name: "One more Margherita" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "One less Margherita" })).toBeDisabled();
  });

  it("shows an answered order's quantities, without its steppers", () => {
    const answer = { smarter_message_id: ORDER_MESSAGE_ID, picks: [2, 2, 3], other: "" };
    render(<ContentChoice choice={{ ...orderStep, status: "answered", answer }} onAnswer={vi.fn()} />);
    expect(screen.getByRole("status", { name: "How many Pepperoni" })).toHaveTextContent("2");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText(/^Total:/)).toHaveTextContent("32.00");
  });

  it("is an order when an option has a price or a quantity", () => {
    expect(isOrder(orderStep)).toBe(true);
    expect(isOrder(topicsQuestion)).toBe(false);
    const quantities = [
      { title: "A", content: "", max_quantity: 2 },
      { title: "B", content: "" },
    ];
    expect(isOrder({ ...topicsQuestion, options: quantities })).toBe(true);
  });

  it("formats a price in its currency, or as a number", () => {
    expect(formatPrice(12.5, "EUR")).toContain("12.50");
    expect(formatPrice(12.5, null)).toBe("12.50");
    expect(formatPrice(3, "NOTACURRENCY")).toBe("3.00 NOTACURRENCY");
  });
});

describe("a check", () => {
  it("picks one result, and sends a pass without a note", async () => {
    const onAnswer = vi.fn();
    render(<ContentChoice choice={checkStep} hideQuestion onAnswer={onAnswer} />);
    expect(screen.getByRole("button", { name: "Answer" })).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: "Fail" }));
    await userEvent.click(screen.getByRole("radio", { name: "Pass" }));
    expect(screen.getByRole("radio", { name: "Fail" })).not.toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Answer" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ smarter_message_id: CHECK_MESSAGE_ID, picks: [1], other: "" });
  });

  it("asks a failure to say what is wrong, in its note", async () => {
    const onAnswer = vi.fn();
    render(<ContentChoice choice={checkStep} hideQuestion onAnswer={onAnswer} />);
    await userEvent.click(screen.getByRole("radio", { name: "Fail" }));
    expect(screen.getByText("Please say what is wrong.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Note" })).toBeInvalid();
    expect(screen.getByRole("button", { name: "Answer" })).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), " Boxes block the door. ");
    await userEvent.click(screen.getByRole("button", { name: "Answer" }));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({
      smarter_message_id: CHECK_MESSAGE_ID,
      picks: [2],
      other: "Boxes block the door.",
    });
  });

  it("shows an answered check's result and note, and takes no other answer", () => {
    const answer = { smarter_message_id: CHECK_MESSAGE_ID, picks: [2], other: "Boxes block the door." };
    render(<ContentChoice choice={{ ...checkStep, status: "answered", answer }} onAnswer={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "Fail" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Pass" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("Boxes block the door.");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("leaves out the empty note of an answered check", () => {
    const answer = { smarter_message_id: CHECK_MESSAGE_ID, picks: [3], other: "" };
    render(<ContentChoice choice={{ ...checkStep, status: "answered", answer }} onAnswer={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "Doesn't apply" })).toBeChecked();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
