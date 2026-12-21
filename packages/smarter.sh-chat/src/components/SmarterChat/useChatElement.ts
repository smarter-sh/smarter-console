/**
 * What the chat does to its own element, because messages are html strings, and the chat UI kit renders its input:
 * the clicks on the messages' buttons, images that don't load, diagrams, and the input's accessibility.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { copyCodeBlock, toggleCodeBlock } from "@/lib/code";
import { gettext } from "@/lib/i18n";
import { downloadMedia, toggleSvgCode } from "@/lib/media";
import { renderMermaidDiagrams, toggleMermaidDiagram } from "@/lib/mermaid";
import { replaceBrokenImage, sizeUnsizedImage } from "@/lib/messages";
import type { Thread } from "@/components/SmarterChat/useThread";

export function useChatElement(activeLanguage: string, { messages, choices, showMetadata }: Thread) {
  const chatAppRef = useRef<HTMLDivElement>(null);
  // the urls of the styles' logo and avatars that failed to load, which are then not displayed.
  const [brokenImages, setBrokenImages] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    // @chatscope's message input is a contenteditable div, without a role or a name.
    const editor = chatAppRef.current?.querySelector(".cs-message-input__content-editor");
    editor?.setAttribute("role", "textbox");
    editor?.setAttribute("aria-multiline", "true");
    editor?.setAttribute("aria-label", gettext("Message"));
    // a message in a right-to-left language, e.g. Arabic or Hebrew, is typed right to left.
    editor?.setAttribute("dir", "auto");
  }, [activeLanguage]);

  useEffect(() => {
    // messages are html strings, so their code blocks' copy and expand buttons, their diagrams' and svg
    // images' code buttons, and their media's download buttons, are handled here. See lib/code.ts,
    // lib/mermaid.ts and lib/media.ts.
    const chatApp = chatAppRef.current;
    const handleClick = (event: MouseEvent) =>
      copyCodeBlock(event.target) ||
      toggleCodeBlock(event.target) ||
      toggleMermaidDiagram(event.target) ||
      toggleSvgCode(event.target) ||
      downloadMedia(event.target);
    chatApp?.addEventListener("click", handleClick);
    return () => chatApp?.removeEventListener("click", handleClick);
  }, []);

  useEffect(() => {
    // a logo or avatar whose image fails to load is hidden, rather than displayed as a broken image,
    // and a message's image is replaced with its description. Errors don't bubble, so they're
    // listened to as they are captured.
    const chatApp = chatAppRef.current;
    const handleError = (event: Event) => {
      if (replaceBrokenImage(event.target)) return;
      const image = event.target;
      if (!(image instanceof HTMLImageElement) || !image.closest(".cs-avatar")) return;
      const src = image.getAttribute("src") ?? "";
      setBrokenImages((previous) => (previous.has(src) ? previous : new Set(previous).add(src)));
    };
    // a message's image without a size of its own, e.g. an svg with only a viewBox, is given one.
    const handleLoad = (event: Event) => sizeUnsizedImage(event.target);
    chatApp?.addEventListener("error", handleError, true);
    chatApp?.addEventListener("load", handleLoad, true);
    return () => {
      chatApp?.removeEventListener("error", handleError, true);
      chatApp?.removeEventListener("load", handleLoad, true);
    };
  }, []);

  useLayoutEffect(() => {
    // mermaid code blocks are displayed as diagrams once they are in the page. A diagram that was
    // displayed before is cached, and replaces its code before the browser paints. See lib/mermaid.ts.
    void renderMermaidDiagrams(chatAppRef.current);
  }, [messages, choices, showMetadata]);

  return { chatAppRef, brokenImages };
}
