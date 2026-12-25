/**
 * An LLMClient's architecture: an introduction to SAM resources and their manifests, then the tree of the
 * resources that the LLMClient is built from, as cards that open each resource's manifest in a new tab, then the
 * next steps for an LLMClient that has no Guardrail, no tools, no styles or no api key. The Prompt Engineer's Workbench renders
 * it in its Console's "Architecture" tab.
 */
import ArchitectureCanvas from "./components/ArchitectureCanvas";
import GettingStarted from "./components/GettingStarted";
import Introduction from "./components/Introduction";
import type { LLMClientArchitecture } from "./lib/types";
import "./styles.css";

export interface ArchitectureProps {
  /** The LLMClient's architecture, from its architecture view: its tree, whether it is styled, and links. */
  architecture: LLMClientArchitecture;
  /** Fetches the tree again, e.g. after a manifest was changed in another tab. Without it, there is no Reload button. */
  onReload?: () => void;
}

export default function App({ architecture, onReload }: ArchitectureProps) {
  const { tree, styled, links } = architecture;

  return (
    <div className="smarter-architecture">
      <Introduction />
      <ArchitectureCanvas tree={tree} onReload={onReload} />
      <GettingStarted tree={tree} styled={styled} links={links} />
    </div>
  );
}
