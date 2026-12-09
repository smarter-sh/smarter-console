/**
 * EntryDetail
 *
 * The detail of one journal entry of the Recent Activity, in a dialog: when it ran, who ran it, the command, the
 * kind of resource and the http status, and its request and response documents, as JSON. It is fetched from the
 * activity api, at /api/web/dashboard/activity/<key>/, which answers only for an entry of the activity that the user
 * may see. The journal redacted the documents' credentials and Secret values when it wrote them.
 */
import { CodeBlock, gettext, highlightJson, interpolateNodes, Modal, prettyJson, Skeleton } from "@smarter/common";
import type { SessionContext } from "@smarter/common";

import useDashboardApi from "../../hooks/useDashboardApi";

/** A journal entry, with its documents: smarter's SAMJournalApiEntry. */
export interface JournalEntry {
  key: string;
  createdAt: string | null;
  user: string | null;
  thing: string;
  command: string;
  statusCode: number;
  request: unknown;
  response: unknown;
}

interface EntryDetailProps {
  sessionContext: SessionContext;
  /** The activity api's url, under which each entry's detail is. */
  apiUrl: string;
  /** The key of the entry to show. */
  entryKey: string;
  onClose: () => void;
}

/** The url of an entry's detail, under the activity api's. */
function entryUrl(apiUrl: string, key: string): string {
  const base = apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`;
  return `${base}${encodeURIComponent(key)}/`;
}

function Document({ label, value }: { label: string; value: unknown }) {
  return (
    <section className="mb-5">
      <h6 className="text-gray-700 fw-bold mb-2">{label}</h6>
      <CodeBlock lines={highlightJson(prettyJson(value))} label={label} className="recent-activity-document" />
    </section>
  );
}

export default function EntryDetail({ sessionContext, apiUrl, entryKey, onClose }: EntryDetailProps) {
  const { data, error } = useDashboardApi<JournalEntry>(sessionContext, entryUrl(apiUrl, entryKey));
  let body;
  if (error) {
    body = (
      <div className="text-danger fs-7">
        {interpolateNodes(gettext("Failed to load the journal entry: %(error)s"), { error })}
      </div>
    );
  } else if (!data) {
    body = <Skeleton shape="block" height={12} />;
  } else {
    body = (
      <>
        <dl className="recent-activity-facts mb-5">
          <dt>{gettext("When")}</dt>
          <dd>{data.createdAt && new Date(data.createdAt).toLocaleString()}</dd>
          <dt>{gettext("User")}</dt>
          <dd>{data.user ?? gettext("anonymous")}</dd>
          <dt>{gettext("Command")}</dt>
          <dd>
            {data.command} {data.thing}
          </dd>
          <dt>{gettext("Status")}</dt>
          <dd>{data.statusCode}</dd>
          <dt>{gettext("Key")}</dt>
          <dd>
            <code>{data.key}</code>
          </dd>
        </dl>
        <Document label={gettext("Request")} value={data.request} />
        <Document label={gettext("Response")} value={data.response} />
      </>
    );
  }
  return (
    <Modal show title={gettext("Journal entry")} onClose={onClose} size="xl">
      {body}
    </Modal>
  );
}
