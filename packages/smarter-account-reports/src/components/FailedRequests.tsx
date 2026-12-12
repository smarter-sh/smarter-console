/**
 * FailedRequests React Component
 *
 * The requests that the Errors report counts, one by one, the newest first, with the message that each caller was
 * given. It shows a page of them, and Load more fetches the next, with the cursor that the backend returns, so a range
 * of many thousands of errors never loads at once. A menu narrows them to one reason, e.g. the server's errors. What is
 * loaded is what is printed, and downloaded as CSV.
 *
 * Props:
 * - sessionContext (SessionContext): Authentication and API context.
 * - report (ErrorsReport): The report, whose range and kind of requests are listed.
 * - onSelectUser (function, optional): Opens the detail of the user who sent a request.
 *
 * Usage:
 * <FailedRequests sessionContext={sessionContext} report={report} />
 */
import { gettext, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { NO_PRINT_CLASS, ReportStatus, ReportTables } from "@smarter/common/reports";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { ErrorsReport } from "../contract.gen";
import { FAILED_REQUESTS_QUERY_KEY, fetchFailedRequests } from "../lib/api";
import { errorGroupChoices, failedRequestsTable, type ErrorGroup, type SelectUser } from "../lib/errors";
import { ChoiceMenu } from "./ChoiceMenu";

export interface FailedRequestsProps {
  sessionContext: SessionContext;
  report: ErrorsReport;
  onSelectUser?: SelectUser;
}

export function FailedRequests({ sessionContext, report, onSelectUser }: FailedRequestsProps) {
  const [choice, setChoice] = useState<ErrorGroup | "all">("all");
  const { kind, start, end } = report;
  const group = choice === "all" ? null : choice;
  const queryClient = useSmarterQueryClient();
  const query = useInfiniteQuery(
    {
      queryKey: [FAILED_REQUESTS_QUERY_KEY, kind, start, end, group],
      queryFn: ({ pageParam, signal }) =>
        fetchFailedRequests(sessionContext, { kind, group, start, end, before: pageParam }, signal),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
    queryClient,
  );
  const requests = query.data?.pages.flatMap((page) => page.requests);
  return (
    <>
      <ChoiceMenu label={gettext("Reason")} value={choice} options={errorGroupChoices()} onChange={setChoice} />
      <ReportStatus isPending={query.isPending} error={query.error} />
      {requests && (
        <ReportTables tables={[failedRequestsTable(requests, onSelectUser)]} resourceName="errors" report={report} />
      )}
      {query.hasNextPage && (
        <button
          type="button"
          className={`btn btn-sm btn-light border align-self-start ${NO_PRINT_CLASS}`}
          onClick={() => void query.fetchNextPage()}
          disabled={query.isFetchingNextPage}
        >
          {query.isFetchingNextPage ? gettext("Loading…") : gettext("Load more")}
        </button>
      )}
    </>
  );
}

export default FailedRequests;
