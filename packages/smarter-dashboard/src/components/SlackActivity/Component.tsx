/**
 * SlackActivity dashboard widget: Latest Runtime Activity.
 *
 * This component renders the newest messages of The Smarter Project's Slack channel, e.g. #smarter,
 * where its workflows post their results. Each message links to the message in Slack, in a new
 * tab: a calendar tile of its date, its first line, as plain text, and when it was posted, beside
 * a dot of its outcome (passed, failed or a warning) when it starts with one of their emoji. The
 * card's footer invites the user to the Slack workspace. Every user sees the same messages. The
 * platform's worker reads them every five minutes, and the backend returns what it cached.
 *
 * The widget is a CommunityCard, a column of CommunityNews's row. It renders nothing while the
 * messages load, and when there are none, e.g. a platform without a Slack channel, so that such a
 * platform never shows a card that then disappears. If the request fails, it shows the error.
 *
 * :param sessionContext: Session context used for authenticated requests.
 * :type sessionContext: SessionContext
 * :param apiUrl: Endpoint used to request the messages.
 * :type apiUrl: str
 *
 * :returns: A JSX element containing the column and its card, or null.
 * :rtype: JSX.Element | null
 *
 * :example:
 *
 *     <SlackActivity sessionContext={sessionContext} apiUrl="/api/web/console/slack-activity/" />
 */
import { gettext, interpolate, interpolateNodes } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import useDashboardApi from "../../hooks/useDashboardApi";
import CommunityCard, { CommunityItem, CommunityList } from "../CommunityCard/Component";
import { dateTileParts } from "../CommunityCard/format";
import { formatPostedAt, messageStatus } from "./format";
import type { MessageStatus } from "./format";

/** A message of the Slack channel. See SlackActivityMessage in smarter.apps.backoffice.console.dashboard.community.models. */
export interface SlackActivityMessage {
  /** The message's first line, as plain text. */
  text: string;
  /** When it was posted, in ISO 8601, UTC. */
  postedAt: string;
  /** The message's permalink in Slack. */
  url: string;
}

/** The response of POST /api/web/console/slack-activity/. See SlackActivityResponse. */
export interface SlackActivityResponse {
  /** The newest first. */
  messages: SlackActivityMessage[];
  /** The channel's name, without its #, or empty. */
  channel: string;
  /** The invite link of the Slack workspace, or empty. */
  slackUrl: string;
}

interface SlackActivityProps {
  sessionContext: SessionContext;
  apiUrl: string;
}

/** What a screen reader says for each outcome's dot. */
function statusLabel(status: MessageStatus): string {
  if (status === "passed") return gettext("Passed");
  if (status === "failed") return gettext("Failed");
  return gettext("Warning");
}

function MessageItem({ message }: { message: SlackActivityMessage }) {
  const { month, day } = dateTileParts(message.postedAt);
  const status = messageStatus(message.text);
  return (
    <CommunityItem url={message.url} dateTime={message.postedAt} color="info" month={month} day={day}>
      <span className="community-item-title">{message.text}</span>
      <span className="community-item-meta">
        {status !== "other" && (
          <span
            className={`community-status community-status-${status}`}
            role="img"
            aria-label={statusLabel(status)}
          ></span>
        )}
        <time dateTime={message.postedAt}>{formatPostedAt(message.postedAt)}</time>
      </span>
    </CommunityItem>
  );
}

function SlackActivity({ sessionContext, apiUrl }: SlackActivityProps) {
  const { data, error } = useDashboardApi<SlackActivityResponse>(sessionContext, apiUrl);
  const messages = data?.messages ?? [];

  let body;
  if (error) {
    body = (
      <div className="text-danger fs-7">
        {interpolateNodes(gettext("Failed to load the latest activity: %(error)s"), { error })}
      </div>
    );
  } else if (messages.length === 0) {
    // loading, or a platform without a Slack channel: no card at all.
    return null;
  } else {
    body = (
      <CommunityList>
        {messages.map((message) => (
          <MessageItem key={message.url} message={message} />
        ))}
      </CommunityList>
    );
  }

  const subtitle = data?.channel
    ? interpolate(gettext("The newest posts in #%(channel)s on Slack"), { channel: data.channel })
    : gettext("The newest posts in the project's Slack channel");
  const footer = data?.slackUrl
    ? { label: gettext("Join the Slack workspace"), url: data.slackUrl, icon: "arrow-right" }
    : null;

  return (
    <CommunityCard
      id="latest-activity"
      title={gettext("Latest Runtime Activity")}
      subtitle={subtitle}
      icon="slack"
      color="info"
      footer={footer}
    >
      {body}
    </CommunityCard>
  );
}

export default SlackActivity;
