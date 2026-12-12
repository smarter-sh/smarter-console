import { describe, expect, it } from "vitest";

import { classChoice, parseProgressChoice, studentChoice } from "./progressChoice";

describe("a progress choice", () => {
  it("is read back as it was written", () => {
    for (const includeChildren of [false, true]) {
      const shown = { accountId: 3, includeChildren };
      expect(parseProgressChoice(classChoice(shown))).toEqual({ ...shown, userProfileId: null });
      expect(parseProgressChoice(studentChoice(shown, 7))).toEqual({ ...shown, userProfileId: 7 });
    }
    expect(studentChoice({ accountId: 3, includeChildren: true }, 7)).toBe("class-3-all-student-7");
  });

  it("is the user's own class by default, and for one that isn't known", () => {
    const own = { accountId: null, includeChildren: false, userProfileId: null };
    expect(classChoice(own)).toBeNull();
    for (const choice of [null, "7", "class-", "class-3-student-x"]) expect(parseProgressChoice(choice)).toEqual(own);
  });
});
