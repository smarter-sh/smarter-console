/**
 * What the Class progress reports show, as one string, or null for the signed-in user's own class, so that the
 * console's Reports page can keep it in its query string (?kind=progress&id=<choice>), and a view can be linked to:
 *
 * - "class-3": the class of the account whose id is 3;
 * - "class-3-all": that class, with the accounts under it;
 * - "class-3-student-7": the student whose profile id is 7, opened from that class, to which Back returns.
 */

/** A class: an account, or the signed-in user's own for null, and whether the accounts under it are included. */
export interface ClassChoice {
  accountId: number | null;
  includeChildren: boolean;
}

/** A view of the reports: a class, and one of its students, or null for the class itself. */
export interface ProgressView extends ClassChoice {
  userProfileId: number | null;
}

const CHOICE = /^class-(\d+)(-all)?(?:-student-(\d+))?$/;

/** The choice that shows a class. */
export function classChoice({ accountId, includeChildren }: ClassChoice): string | null {
  if (accountId === null) return null;
  return `class-${accountId}${includeChildren ? "-all" : ""}`;
}

/** The choice that shows a student of a class. */
export function studentChoice(shown: { accountId: number; includeChildren: boolean }, userProfileId: number): string {
  return `${classChoice(shown)}-student-${userProfileId}`;
}

/** The view of a choice. The user's own class, for one that isn't known, e.g. of a mistyped link. */
export function parseProgressChoice(choice: string | null): ProgressView {
  const match = choice === null ? null : CHOICE.exec(choice);
  if (!match) return { accountId: null, includeChildren: false, userProfileId: null };
  return {
    accountId: Number(match[1]),
    includeChildren: match[2] !== undefined,
    userProfileId: match[3] === undefined ? null : Number(match[3]),
  };
}
