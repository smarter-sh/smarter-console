import type { Meta, StoryObj } from "@storybook/react-vite";

import { makeModelCostDetail, makeModelCosts, sessionContext } from "@/mocks/fixtures";
import { modelCostDetailHandlers, modelCostsErrorHandlers, modelCostsHandlers } from "@/mocks/handlers";

import { ModelCostReports } from ".";

/** The Model costs reports: what each model cost, and one model's price and who used it. */
const meta = {
  title: "Provider List/Model costs",
  component: ModelCostReports,
  args: { sessionContext },
  parameters: { msw: { handlers: [...modelCostsHandlers(), ...modelCostDetailHandlers()] } },
} satisfies Meta<typeof ModelCostReports>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A superuser's view, with calls that had no price. */
export const Default: Story = {};

/** No calls in the range. */
export const Empty: Story = {
  parameters: {
    msw: {
      handlers: modelCostsHandlers(
        makeModelCosts({
          scope: "own",
          models: [],
          periods: [],
          pricesUrl: null,
          totals: {
            requests: 0,
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            cost: 0,
            unpricedRequests: 0,
          },
        }),
      ),
    },
  },
};

/** One model, a dated release with its base model's price. */
export const Model: Story = {
  args: { choice: "1-gpt-5-mini-2026-08-07", onChoose: () => undefined },
};

/** One model without a price. */
export const UnpricedModel: Story = {
  args: { choice: "2-meta-llama/llama-4", onChoose: () => undefined },
  parameters: {
    msw: { handlers: modelCostDetailHandlers(makeModelCostDetail({ model: "meta-llama/llama-4", price: null })) },
  },
};

/** The api refuses the range. */
export const Refused: Story = {
  parameters: { msw: { handlers: modelCostsErrorHandlers } },
};
