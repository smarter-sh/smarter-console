import { describe, expect, it } from "vitest";

import { AWAITING_CHOICE, deletedName, EVENTS_CHOICE, guardrailChoice, guardrailFilter, parseChoice } from "./choices";

describe("a choice", () => {
  it("is a view", () => {
    expect(parseChoice(null)).toEqual({ kind: "summary" });
    expect(parseChoice("12")).toEqual({ kind: "detail", guardrailId: 12 });
    expect(parseChoice(EVENTS_CHOICE)).toEqual({ kind: "events", guardrail: null, isAwaiting: false });
    expect(parseChoice(AWAITING_CHOICE)).toEqual({ kind: "events", guardrail: null, isAwaiting: true });
  });

  it("is the summary when it isn't known", () => {
    for (const choice of ["", "nonsense", "-1", "1.5", "deleted:"]) {
      expect(parseChoice(choice)).toEqual({ kind: "summary" });
    }
  });

  it("names a guardrail: its id, or a deleted one's name, whatever the name", () => {
    expect(guardrailChoice({ guardrailId: 12, name: "mask_pii" })).toBe("12");
    const choice = guardrailChoice({ guardrailId: null, name: "events" });
    expect(parseChoice(choice)).toEqual({ kind: "events", guardrail: choice, isAwaiting: false });
    expect(deletedName(choice)).toBe("events");
    expect(deletedName("12")).toBeNull();
  });

  it("is the events api's filter", () => {
    expect(guardrailFilter(null)).toEqual({});
    expect(guardrailFilter("12")).toEqual({ guardrail: 12 });
    expect(guardrailFilter("deleted:old_guardrail")).toEqual({ deletedGuardrail: "old_guardrail" });
  });
});
