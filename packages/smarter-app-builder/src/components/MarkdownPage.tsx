/** A markdown document, as a page to read. */
import { convertMarkdownToHTML } from "@smarter.sh/ui-chat";
import { useMemo } from "react";

export function MarkdownPage({ text }: { text: string }) {
  // convertMarkdownToHTML() sanitizes its html.
  const html = useMemo(() => convertMarkdownToHTML(text), [text]);
  return <article className="smarter-app-builder-markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}
