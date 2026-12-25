/** A markdown document, as a page to read. Its diagrams, code and buttons are the chat's. */
import { convertMarkdownToHTML, handleContentClick, renderMermaidDiagrams } from "@smarter.sh/ui-chat";
import { useEffect, useMemo, useRef } from "react";

export function MarkdownPage({ text }: { text: string }) {
  const page = useRef<HTMLDivElement>(null);
  // convertMarkdownToHTML() sanitizes its html.
  const html = useMemo(() => ({ __html: convertMarkdownToHTML(text) }), [text]);

  useEffect(() => {
    void renderMermaidDiagrams(page.current);
  }, [html]);

  useEffect(() => {
    const element = page.current;
    element?.addEventListener("click", handleContentClick);
    return () => element?.removeEventListener("click", handleContentClick);
  }, []);

  return (
    <article className="smarter-app-builder-markdown">
      {/* the chat's class for a message's html, which its styles of code and diagrams are for. */}
      <div ref={page} className="cs-message__html-content" dangerouslySetInnerHTML={html} />
    </article>
  );
}
