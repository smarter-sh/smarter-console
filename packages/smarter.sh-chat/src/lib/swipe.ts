/**
 * Swipes: dragging one of the LLM's messages to the right with a finger or a pen likes it, and to the left dislikes it.
 *
 * A mouse's drag selects the message's text, to copy it, so a page whose main pointer is a mouse displays the like and
 * dislike buttons instead. See hasFinePointer().
 */

/** How far, in pixels, a message must be dragged to count as a swipe. */
export const SWIPE_DISTANCE_PX = 80;

/** How far a finger moves before its direction is clear: sideways is a swipe, and up or down scrolls the thread. */
const DIRECTION_PX = 10;

/** How far a message moves at most, so that a short one stays in view while it is dragged to the left. */
const MAX_OFFSET_PX = 50;

/** How far a message moves when a finger has moved x: half as far, up to MAX_OFFSET_PX. */
function messageOffset(x: number): number {
  const offset = x / 2;
  return Math.max(-MAX_OFFSET_PX, Math.min(MAX_OFFSET_PX, offset));
}

export type SwipeDirection = "left" | "right";

/** Whether the device's main pointer is a mouse or a touchpad, rather than a finger. */
export function hasFinePointer(): boolean {
  if (typeof window.matchMedia !== "function") return true;
  return window.matchMedia("(pointer: fine)").matches;
}

/** Whether a drag that starts at an element is the element's own: a control, a player, or wide code that scrolls. */
function ownsDrag(target: EventTarget | null, container: HTMLElement): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("button, audio, video, input")) return true;
  let element: Element | null = target;
  while (element && element !== container) {
    const overflow = getComputedStyle(element).overflowX;
    const scrolls = overflow === "auto" || overflow === "scroll";
    if (scrolls && element.scrollWidth > element.clientWidth) return true;
    element = element.parentElement;
  }
  return false;
}

/**
 * Calls onSwipe when an element is swiped sideways. The element moves with the finger, and has the class
 * smarter-chat-swipe-right or smarter-chat-swipe-left once it has been dragged far enough to count.
 *
 * Returns a function that stops listening.
 */
export function listenForSwipes(element: HTMLElement, onSwipe: (direction: SwipeDirection) => void): () => void {
  let start: { id: number; x: number; y: number } | null = null;
  let isSideways = false;

  const reset = () => {
    start = null;
    isSideways = false;
    element.style.transform = "";
    element.classList.remove("smarter-chat-swipe-right", "smarter-chat-swipe-left");
  };
  const handleDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    if (ownsDrag(event.target, element)) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const handleMove = (event: PointerEvent) => {
    if (event.pointerId !== start?.id) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (!isSideways) {
      if (Math.abs(y) > DIRECTION_PX && Math.abs(y) >= Math.abs(x)) reset();
      if (Math.abs(x) <= DIRECTION_PX || Math.abs(x) <= Math.abs(y)) return;
      isSideways = true;
    }
    element.style.transform = `translateX(${messageOffset(x)}px)`;
    element.classList.toggle("smarter-chat-swipe-right", x >= SWIPE_DISTANCE_PX);
    element.classList.toggle("smarter-chat-swipe-left", x <= -SWIPE_DISTANCE_PX);
  };
  const handleUp = (event: PointerEvent) => {
    if (event.pointerId !== start?.id) return;
    const x = event.clientX - start.x;
    const isSwipe = isSideways && Math.abs(x) >= SWIPE_DISTANCE_PX;
    reset();
    if (isSwipe) onSwipe(x > 0 ? "right" : "left");
  };

  element.classList.add("smarter-chat-swipeable");
  element.addEventListener("pointerdown", handleDown);
  // the finger may leave the message while it drags it.
  window.addEventListener("pointermove", handleMove);
  window.addEventListener("pointerup", handleUp);
  window.addEventListener("pointercancel", reset);
  return () => {
    reset();
    element.classList.remove("smarter-chat-swipeable");
    element.removeEventListener("pointerdown", handleDown);
    window.removeEventListener("pointermove", handleMove);
    window.removeEventListener("pointerup", handleUp);
    window.removeEventListener("pointercancel", reset);
  };
}
