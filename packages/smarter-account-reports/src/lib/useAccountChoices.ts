/**
 * The accounts whose company name contains what the user has typed, as a query, which asks for them FILTER_DELAY_MS
 * after the last keystroke, not on every one. The Account filter and the class picker suggest them.
 */
import { useDebounced, useSmarterQueryClient, type SessionContext } from "@smarter/common";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { ACCOUNT_CHOICES_QUERY_KEY, fetchAccountChoices } from "./api";

export function useAccountChoices(sessionContext: SessionContext, value: string) {
  const text = useDebounced(value.trim());
  const queryClient = useSmarterQueryClient();
  return useQuery(
    {
      queryKey: [ACCOUNT_CHOICES_QUERY_KEY, text],
      queryFn: ({ signal }) => fetchAccountChoices(sessionContext, text, signal),
      placeholderData: keepPreviousData,
    },
    queryClient,
  );
}
