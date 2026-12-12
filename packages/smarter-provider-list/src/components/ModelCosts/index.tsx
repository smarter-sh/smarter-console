/**
 * ModelCostReports React Component
 *
 * The Model costs reports: what each model cost (./ModelCosts), and, once a model is chosen, its price and who used it
 * (./ModelCostDetail). The console's Reports page renders it for its Model costs subject, and keeps the choice in its
 * query string, by passing choice and onChoose; on its own, it keeps the choice itself. The range is kept here, so
 * that a model opens with the report's, and the report returns with it.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - choice (string | null, optional): The model that is shown, as ./choice writes it; null for every model.
 * - onChoose ((choice: string | null) => void, optional): Chooses a model, or null for every model.
 *
 * Usage:
 * <ModelCostReports sessionContext={sessionContext} />
 */
import type { SessionContext } from "@smarter/common";
import type { RangeQuery } from "@smarter/common/reports";
import { useState } from "react";

import { modelChoice, parseModelChoice } from "./choice";
import { ModelCostDetail } from "./ModelCostDetail";
import { ModelCosts } from "./ModelCosts";

export interface ModelCostReportsProps {
  sessionContext: SessionContext;
  choice?: string | null;
  onChoose?: (choice: string | null) => void;
}

const FIRST_QUERY: RangeQuery = { granularity: "day", start: null, end: null };

export function ModelCostReports({ sessionContext, choice, onChoose }: ModelCostReportsProps) {
  const [ownChoice, setOwnChoice] = useState<string | null>(null);
  const [query, setQuery] = useState<RangeQuery>(FIRST_QUERY);
  const isControlled = onChoose !== undefined;
  const choose = isControlled ? onChoose : setOwnChoice;
  const shown = isControlled ? (choice ?? null) : ownChoice;
  const model = parseModelChoice(shown);
  if (model) {
    return (
      <ModelCostDetail
        key={shown}
        sessionContext={sessionContext}
        model={model}
        query={query}
        onChangeQuery={setQuery}
        onBack={() => choose(null)}
      />
    );
  }
  return (
    <ModelCosts
      sessionContext={sessionContext}
      query={query}
      onChangeQuery={setQuery}
      onSelectModel={(selected) => choose(modelChoice(selected))}
    />
  );
}

export default ModelCostReports;
