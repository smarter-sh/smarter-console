import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  DIAGRAM_LOCATOR,
  diagramErrorHandlers,
  diagramHandlers,
  makeCheck,
  promptPath,
  proxyPath,
  uncheckedPath,
} from "../../mocks/diagrams";
import { sessionContext } from "../../mocks/example";
import type { PromptPath } from "./contract.gen";
import { PromptPathDiagram } from "./PromptPath";

/**
 * What happens to a prompt: the guardrails before and after the model. Try a text with 4111 in it, which is blocked,
 * or any other, whose email address is hidden.
 */
const meta = {
  title: "Common/Diagrams/PromptPath",
  component: PromptPathDiagram,
  args: { sessionContext, recordLocator: DIAGRAM_LOCATOR },
  parameters: { msw: { handlers: diagramHandlers() } },
} satisfies Meta<typeof PromptPathDiagram>;

export default meta;
type Story = StoryObj<typeof meta>;

const withPath = (path: PromptPath): Partial<Story> => ({
  parameters: { msw: { handlers: diagramHandlers({ path }) } },
});

export const Default: Story = {};

/** More guardrails than fit in a row. */
export const Long: Story = withPath({
  ...promptPath,
  input: ["first", "second", "third", "fourth"].map((name, index) => makeCheck(name, { priority: index + 1 })),
});

export const Unchecked: Story = withPath(uncheckedPath);

/** A Proxy that is turned off, with a guardrail that the user may not read. */
export const ProxyThatIsOff: Story = withPath({ ...proxyPath, isOn: false });

export const LoadError: Story = { parameters: { msw: { handlers: diagramErrorHandlers } } };
