import type { Meta, StoryObj } from "@storybook/react-vite";

import { MarkdownPage } from "@/components/MarkdownPage";
import "@/styles.css";
import "@smarter.sh/ui-chat/dist/ui-chat.css";

const design = `# Clinic front desk

The assistant answers visitors' questions about vaccines, and keeps their bookings.

\`\`\`mermaid
flowchart LR
  visitor(["Visitor"]) --> desk["Front desk assistant<br/>(LLMClient)"]
  desk --> prices["Price list<br/>(Plugin)"]
  desk --> bookings[("Bookings<br/>(Database)")]
  desk --> dosage["No dosage advice<br/>(Guardrail)"]
\`\`\`

The table of its bookings:

\`\`\`sql
CREATE TABLE visits (id INT PRIMARY KEY, name VARCHAR(80) NOT NULL);
\`\`\`
`;

const meta = {
  title: "App Builder/MarkdownPage",
  component: MarkdownPage,
  decorators: [
    (Story) => (
      <div className="smarter-app-builder" style={{ background: "#1f1f1f", color: "#cccccc", padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MarkdownPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A design document, whose mermaid code block is a drawing. */
export const Design: Story = { args: { text: design } };
