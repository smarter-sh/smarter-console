/**
 * ClassProgressReports React Component
 *
 * The Class progress reports: a class (./components/ClassProgress), and, once a student is chosen, their progress
 * (./components/StudentProgress). The console's Reports page renders it for its Class progress subject, and keeps the
 * choice in its query string, by passing choice and onChoose; on its own, it keeps the choice itself. The range is
 * kept here, so that a student opens with the class's, and the class returns with it.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - choice (string | null, optional): What is shown, as lib/progressChoice writes it; null for the user's own class.
 * - onChoose ((choice: string | null) => void, optional): Chooses what is shown.
 *
 * Usage:
 * <ClassProgressReports sessionContext={sessionContext} />
 */
import { type SessionContext } from "@smarter/common";
import { useState } from "react";

import { ClassProgress } from "./components/ClassProgress";
import { StudentProgress } from "./components/StudentProgress";
import type { ProgressQuery } from "./lib/api";
import { classChoice, parseProgressChoice } from "./lib/progressChoice";

export interface ClassProgressReportsProps {
  sessionContext: SessionContext;
  choice?: string | null;
  onChoose?: (choice: string | null) => void;
}

const FIRST_QUERY: ProgressQuery = { granularity: "day", start: null, end: null, includeAdministrators: false };

export function ClassProgressReports({ sessionContext, choice, onChoose }: ClassProgressReportsProps) {
  const [ownChoice, setOwnChoice] = useState<string | null>(null);
  const [query, setQuery] = useState<ProgressQuery>(FIRST_QUERY);
  const isControlled = onChoose !== undefined;
  const choose = isControlled ? onChoose : setOwnChoice;
  const view = parseProgressChoice(isControlled ? (choice ?? null) : ownChoice);
  if (view.userProfileId !== null) {
    return (
      <StudentProgress
        key={view.userProfileId}
        sessionContext={sessionContext}
        userProfileId={view.userProfileId}
        query={query}
        onChangeQuery={setQuery}
        onBack={() => choose(classChoice(view))}
      />
    );
  }
  return (
    <ClassProgress
      sessionContext={sessionContext}
      shown={view}
      query={query}
      onChangeQuery={setQuery}
      onChoose={choose}
    />
  );
}

export default ClassProgressReports;
