/** The clicks on the buttons that rendered markdown has, because it is an html string. */
import { copyCodeBlock, toggleCodeBlock } from "@/lib/code";
import { downloadMedia, toggleSvgCode } from "@/lib/media";
import { toggleMermaidDiagram } from "@/lib/mermaid";

/**
 * Does what the clicked button is for: a code block's copy and expand buttons, a diagram's and an svg image's code
 * button, and the download button of media. Clicks on anything else are ignored.
 */
export function handleContentClick(event: MouseEvent): void {
  const { target } = event;
  void (
    copyCodeBlock(target) ||
    toggleCodeBlock(target) ||
    toggleMermaidDiagram(target) ||
    toggleSvgCode(target) ||
    downloadMedia(target)
  );
}
