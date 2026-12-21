import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SWIPE_DISTANCE_PX, hasFinePointer, listenForSwipes } from "@/lib/swipe";

/** jsdom has no PointerEvent: a mouse event with the fields that a swipe reads. */
function pointer(target: EventTarget, type: string, x: number, y = 0, fields: Partial<PointerEvent> = {}) {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
  Object.assign(event, { pointerId: 1, pointerType: "touch", isPrimary: true, ...fields });
  target.dispatchEvent(event);
}

/** Drags an element from x = 0, in two moves. */
function drag(target: EventTarget, x: number, y = 0, fields: Partial<PointerEvent> = {}) {
  pointer(target, "pointerdown", 0, 0, fields);
  pointer(window, "pointermove", x / 2, y / 2, fields);
  pointer(window, "pointermove", x, y, fields);
  pointer(window, "pointerup", x, y, fields);
}

describe("listenForSwipes", () => {
  let message: HTMLElement;
  let stop: () => void;
  const onSwipe = vi.fn();

  beforeEach(() => {
    message = document.createElement("section");
    message.innerHTML = "<p>An answer.</p><button>Copy</button><pre><code>wide</code></pre>";
    document.body.append(message);
    stop = listenForSwipes(message, onSwipe);
  });

  afterEach(() => {
    stop();
    message.remove();
    onSwipe.mockReset();
    vi.unstubAllGlobals();
  });

  it("reports the direction of a drag that is long enough", () => {
    drag(message.querySelector("p")!, SWIPE_DISTANCE_PX);
    expect(onSwipe).toHaveBeenLastCalledWith("right");
    drag(message, -SWIPE_DISTANCE_PX, 0, { pointerType: "pen" });
    expect(onSwipe).toHaveBeenLastCalledWith("left");
    expect(onSwipe).toHaveBeenCalledTimes(2);
  });

  it("moves the message with the finger, and marks it once the drag counts", () => {
    pointer(message, "pointerdown", 0);
    pointer(window, "pointermove", 40);
    expect(message).toHaveStyle({ transform: "translateX(20px)" });
    expect(message).not.toHaveClass("smarter-chat-swipe-right");
    pointer(window, "pointermove", 90);
    expect(message).toHaveClass("smarter-chat-swipe-right");
    pointer(window, "pointermove", -90);
    expect(message).toHaveClass("smarter-chat-swipe-left");
    pointer(window, "pointermove", -300);
    expect(message).toHaveStyle({ transform: "translateX(-50px)" });
    pointer(window, "pointercancel", -300);
    expect(message).not.toHaveStyle({ transform: "translateX(-50px)" });
    expect(message).not.toHaveClass("smarter-chat-swipe-left");
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("ignores short drags, scrolling, and a mouse, which selects text", () => {
    drag(message, SWIPE_DISTANCE_PX - 1);
    drag(message, 100, 200);
    drag(message, 200, 0, { pointerType: "mouse" });
    drag(message, 200, 0, { isPrimary: false });
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("ignores another finger", () => {
    pointer(message, "pointerdown", 0);
    pointer(window, "pointermove", 200, 0, { pointerId: 2 });
    pointer(window, "pointerup", 200, 0, { pointerId: 2 });
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("leaves a message's buttons, and its code that scrolls sideways, alone", () => {
    drag(message.querySelector("button")!, 200);
    const pre = message.querySelector("pre")!;
    pre.style.overflowX = "auto";
    drag(message.querySelector("code")!, 200);
    expect(onSwipe).toHaveBeenCalledTimes(1);
    Object.defineProperty(pre, "scrollWidth", { value: 500 });
    drag(message.querySelector("code")!, 200);
    expect(onSwipe).toHaveBeenCalledTimes(1);
  });

  it("stops", () => {
    expect(message).toHaveClass("smarter-chat-swipeable");
    stop();
    expect(message).not.toHaveClass("smarter-chat-swipeable");
    drag(message, 200);
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("knows a mouse from a finger", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(hasFinePointer()).toBe(true);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    expect(hasFinePointer()).toBe(false);
  });
});
