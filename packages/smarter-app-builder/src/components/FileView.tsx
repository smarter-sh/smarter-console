/** One of the app's files, in the editor: a markdown file as a page, and any other as code, with its colors. */
import {
  CodeBlock,
  gettext,
  highlightJson,
  highlightSql,
  highlightYaml,
  interpolate,
  plainLines,
  SkeletonText,
  useSmarterQueryClient,
  type SessionContext,
} from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchFile, PROJECTS_QUERY_KEY } from "../lib/api";
import { MarkdownPage } from "./MarkdownPage";

/** A file's text: a markdown file as a page, and any other as code. */
function FileText({ path, content }: { path: string; content: string }) {
  const lines = useMemo(() => {
    if (/\.ya?ml$/.test(path)) return highlightYaml(content);
    if (path.endsWith(".json")) return highlightJson(content);
    if (path.endsWith(".sql")) return highlightSql(content);
    return plainLines(content);
  }, [path, content]);
  if (path.endsWith(".md")) return <MarkdownPage text={content} />;
  return <CodeBlock lines={lines} label={path} className="smarter-app-builder-code" />;
}

export interface FileViewProps {
  sessionContext: SessionContext;
  projectId: string;
  /** When App Builder last changed something, after which the file is read again. */
  updatedAt: string;
  path: string;
  /** Why a manifest couldn't be applied, or empty. */
  applyError: string;
}

export function FileView({ sessionContext, projectId, updatedAt, path, applyError }: FileViewProps) {
  const queryClient = useSmarterQueryClient();
  const query = useQuery(
    {
      queryKey: [PROJECTS_QUERY_KEY, "file", projectId, path, updatedAt],
      queryFn: ({ signal }) => fetchFile(sessionContext, projectId, path, signal),
      // the text stays on screen while the file is read again.
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
  return (
    <>
      {applyError && (
        <div className="alert alert-danger" role="alert">
          {interpolate(gettext("It could not be applied: %(error)s"), { error: applyError })}
        </div>
      )}
      {query.error && (
        <div className="alert alert-danger" role="alert">
          {query.error.message}
        </div>
      )}
      {query.isPending && <SkeletonText />}
      {query.data && <FileText path={path} content={query.data.content} />}
    </>
  );
}
