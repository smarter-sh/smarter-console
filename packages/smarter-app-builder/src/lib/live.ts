/**
 * What happens to the open project, as it happens: the events that the backend streams (Server-Sent Events) from
 * /api/web/appbuilder/projects/<id>/events/. See smarter.apps.frontoffice.appbuilder.live.
 *
 * An event is a hint. It has ids and statuses only, so the page reads what changed through the api, which stays the truth.
 * While there is no stream, e.g. because a proxy blocks it, the page works as well by reading the project more often.
 */
import { createContext, useContext, useEffect, useState } from "react";
import type { QueryClient } from "@tanstack/react-query";

import type { AppEvent } from "../contract.gen";
import { projectUrl, PROJECTS_QUERY_KEY } from "./api";

/** How long the page waits for more events before it reads the project, so that several of them cause one request. */
export const GATHER_MILLISECONDS = 250;

/** How long a file that changed is lit up. It is as long as its animation in styles.css. */
export const HIGHLIGHT_MILLISECONDS = 1600;

/** How soon the page asks again for a stream that the server refused. */
export const REFUSED_RETRY_MILLISECONDS = 30000;

/** What became of applying a manifest, and when the page heard of it. */
export interface AppliedNow {
  isApplied: boolean;
  at: number;
}

export interface Live {
  /** Whether events arrive now, so that the page needn't read the project every few seconds. */
  isLive: boolean;
  /** The ids of the files that have just changed. */
  changedFiles: ReadonlySet<number>;
  /** What became of the manifests that were applied while the page was open, by their files' ids. */
  applied: ReadonlyMap<number, AppliedNow>;
  /** What one of the team did last, or null. */
  activity: Pick<AppEvent, "member" | "activity"> | null;
}

const QUIET: Live = { isLive: false, changedFiles: new Set(), applied: new Map(), activity: null };

export const LiveContext = createContext<Live>(QUIET);

/** What happens to the open project now. */
export function useLive(): Live {
  return useContext(LiveContext);
}

/** The queries that an event makes out of date, beside the project's own. */
function otherQuery(kind: AppEvent["kind"]): string | null {
  if (kind === "architecture" || kind === "manifest") return "architecture";
  return kind === "deboard" ? "deboard" : null;
}

/** Follows a project's events while the tab is visible, and has what they change read again. */
export function useProjectEvents(projectId: string, queryClient: QueryClient): Live {
  const [live, setLive] = useState<Live>(QUIET);

  useEffect(() => {
    // jsdom, and very old browsers.
    if (typeof EventSource === "undefined") return;
    let source: EventSource | null = null;
    let gathering: number | undefined;
    let retrying: number | undefined;
    const highlights = new Set<number>();
    const outdated = new Set<string>();

    const readAgain = (query: string) => {
      outdated.add(query);
      gathering ??= window.setTimeout(() => {
        gathering = undefined;
        for (const name of outdated) {
          void queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY, name, projectId] });
        }
        outdated.clear();
      }, GATHER_MILLISECONDS);
    };

    const highlight = (fileId: number) => {
      setLive((previous) => ({ ...previous, changedFiles: new Set(previous.changedFiles).add(fileId) }));
      const timer = window.setTimeout(() => {
        highlights.delete(timer);
        setLive((previous) => {
          const changedFiles = new Set(previous.changedFiles);
          changedFiles.delete(fileId);
          return { ...previous, changedFiles };
        });
      }, HIGHLIGHT_MILLISECONDS);
      highlights.add(timer);
    };

    const receive = ({ kind, status, fileId, member, activity }: AppEvent) => {
      if (kind === "activity") {
        setLive((previous) => ({ ...previous, activity: { member, activity } }));
        return;
      }
      if (fileId !== null) highlight(fileId);
      if (kind === "manifest" && fileId !== null) {
        const outcome = { isApplied: status === "succeeded", at: Date.now() };
        setLive((previous) => ({ ...previous, applied: new Map(previous.applied).set(fileId, outcome) }));
      }
      readAgain("project");
      const other = otherQuery(kind);
      if (other) readAgain(other);
    };

    const disconnect = () => {
      window.clearTimeout(retrying);
      source?.close();
      source = null;
      setLive((previous) => ({ ...previous, isLive: false }));
    };

    const connect = () => {
      disconnect();
      // a hidden tab gives its connection back.
      if (document.hidden) return;
      const opened = new EventSource(projectUrl(projectId, "events/"));
      source = opened;
      opened.addEventListener("ready", () => {
        setLive((previous) => ({ ...previous, isLive: true }));
        // what happened while there was no stream.
        readAgain("project");
      });
      opened.onmessage = (message: MessageEvent<string>) => receive(JSON.parse(message.data) as AppEvent);
      opened.onerror = () => {
        setLive((previous) => ({ ...previous, isLive: false }));
        // the browser connects again by itself after a stream that ended, but not after one that was refused.
        if (opened.readyState === EventSource.CLOSED) {
          window.clearTimeout(retrying);
          retrying = window.setTimeout(connect, REFUSED_RETRY_MILLISECONDS);
        }
      };
    };

    connect();
    document.addEventListener("visibilitychange", connect);
    return () => {
      document.removeEventListener("visibilitychange", connect);
      disconnect();
      window.clearTimeout(gathering);
      highlights.forEach((timer) => window.clearTimeout(timer));
      setLive(QUIET);
    };
  }, [projectId, queryClient]);

  return live;
}
