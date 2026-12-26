/**
 * App Builder's team at work, above the message box: the plan's steps, who does each, and how far it is. The person can go
 * on talking to App Builder meanwhile, and can stop the team. Once it has finished, the plan stays until they close it.
 */
import { gettext, interpolate, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { durationText } from "@smarter.sh/ui-chat";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import type { AppEvent, AppTeamRun, AppTeamStep } from "../contract.gen";
import { cancelTeam, PROJECTS_QUERY_KEY } from "../lib/api";
import { TEAM_CLOSED_STORAGE_KEY } from "../lib/const";
import { useLive, type Live } from "../lib/live";

interface TeamPanelProps {
  sessionContext: SessionContext;
  projectId: string;
  team: AppTeamRun | null;
  /** Whether App Builder writes its report in the conversation now. */
  isReporting: boolean;
}

/** Whether the team is still at work, or waits for the person. */
function isAtWork({ status }: AppTeamRun): boolean {
  return status === "pending" || status === "running" || status === "waiting";
}

/** Who does a step, in the person's language. */
function memberName(member: string): string {
  const names: Record<string, string> = {
    planner: gettext("Planner"),
    writer: gettext("Writer"),
    researcher: gettext("Researcher"),
    reviewer: gettext("Reviewer"),
  };
  return names[member] ?? member;
}

/** What became of a step, which its dot's color says too. */
function stepState(status: AppTeamStep["status"]): string {
  const states: Record<AppTeamStep["status"], string> = {
    planned: gettext("Not started"),
    running: gettext("In progress"),
    succeeded: gettext("Done"),
    failed: gettext("Failed"),
    cancelled: gettext("Cancelled"),
  };
  return states[status];
}

/** What one of the team does now, in a sentence, or empty if they have finished their step. */
function activityText(team: AppTeamRun, live: Live["activity"]): string {
  const isWorking = team.steps.some(({ member, status }) => status === "running" && member === live?.member);
  if (!live?.activity || !live.member || !isWorking) return "";
  // Translators: %(member)s is who does it, e.g. Writer.
  const texts: Record<NonNullable<AppEvent["activity"]>, string> = {
    reading: gettext("%(member)s is reading the app's files"),
    researching: gettext("%(member)s is looking something up"),
    writing: gettext("%(member)s is writing a part of the app"),
    designing: gettext("%(member)s is updating the design"),
    checking: gettext("%(member)s is checking the app's databases"),
    working: gettext("%(member)s is using a tool"),
  };
  return interpolate(texts[live.activity], { member: memberName(live.member) });
}

/** How far the team is, in a sentence. */
function summary(team: AppTeamRun): string {
  const done = team.steps.filter(({ status }) => status === "succeeded").length;
  const counts = { done, total: team.steps.length };
  if (team.status === "waiting") return gettext("The team needs an answer from you");
  if (team.status === "succeeded") return gettext("The team has finished");
  if (team.status === "cancelled") return gettext("You stopped the team");
  if (!isAtWork(team)) return gettext("The team could not finish");
  if (team.steps.length === 0) return gettext("The team is planning the work");
  if (!team.steps.some(({ status }) => status === "running")) {
    return interpolate(gettext("The planner is reading the results: %(done)s of %(total)s steps done"), counts);
  }
  return interpolate(gettext("The team is at work: %(done)s of %(total)s steps done"), counts);
}

export function TeamPanel({ sessionContext, projectId, team, isReporting }: TeamPanelProps) {
  const queryClient = useSmarterQueryClient();
  const live = useLive();
  const [closedId, setClosedId] = useState(() => localStorage.getItem(TEAM_CLOSED_STORAGE_KEY));
  const stopping = useMutation(
    {
      mutationFn: () => cancelTeam(sessionContext, projectId),
      // also after a failure, e.g. because the team finished a moment earlier.
      onSettled: () => queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY, "project", projectId] }),
    },
    queryClient,
  );
  if (!team || closedId === String(team.id)) return null;
  const atWork = isAtWork(team);
  const activity = atWork ? activityText(team, live.activity) : "";
  const close = () => {
    localStorage.setItem(TEAM_CLOSED_STORAGE_KEY, String(team.id));
    setClosedId(String(team.id));
  };
  return (
    <aside className="smarter-app-builder-team" aria-label={gettext("App Builder's team")}>
      <div className="smarter-app-builder-team-header">
        <strong role="status">{summary(team)}</strong>
        {atWork ? (
          <button
            type="button"
            className="smarter-app-builder-team-stop"
            disabled={stopping.isPending}
            onClick={() => stopping.mutate()}
          >
            {gettext("Stop the team")}
          </button>
        ) : (
          <button type="button" className="btn-close" aria-label={gettext("Close the plan")} onClick={close} />
        )}
      </div>
      {team.error && <p className="mb-1">{team.error}</p>}
      {stopping.error && (
        <p className="mb-1" role="alert">
          {stopping.error.message}
        </p>
      )}
      {team.steps.length > 0 && (
        <ol>
          {team.steps.map(({ key, title, member, status, seconds }) => (
            <li key={key} data-status={status}>
              <span className="smarter-app-builder-team-dot" role="img" aria-label={stepState(status)} />
              <span>{title}</span>
              <small>
                {memberName(member)}
                {seconds !== null && ` · ${durationText(seconds)}`}
              </small>
            </li>
          ))}
        </ol>
      )}
      {activity && <p className="smarter-app-builder-team-activity">{activity}</p>}
      {isReporting && <p className="mb-0">{gettext("App Builder is writing to you about it…")}</p>}
    </aside>
  );
}
