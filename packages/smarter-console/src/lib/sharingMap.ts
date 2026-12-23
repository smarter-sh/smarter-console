/**
 * The api of the diagram of what an account's sharing settings result in. See smarter.apps.core.account.api.web.sharing_map.
 */
import type { NewAccount, SharingMap } from "@/contract.gen";
import { ACCOUNT_API } from "@/lib/account";
import { ACCOUNT_NUMBER } from "@/lib/administeredAccounts";
import { getJson } from "@/lib/api";

export const SHARING_MAP_API_URL = `${ACCOUNT_API}/sharing-map/`;

/** Whether an account's parent is one, or none, rather than part of a name that the user is typing. */
export function isSharingMapReady({ parent }: NewAccount): boolean {
  const number = parent.trim();
  return number === "" || ACCOUNT_NUMBER.test(number);
}

/**
 * The query of what an account's sharing settings result in, which needn't be saved.
 *
 * @param account - The account, as the form has it.
 * @param accountNumber - The number of the account, or empty for a new one, whose number may be typed already.
 */
export function sharingMapQuery({ parent, shareScope, useSharedResources }: NewAccount, accountNumber: string) {
  const params = new URLSearchParams({
    account: accountNumber,
    parent: parent.trim(),
    shareScope,
    useSharedResources: String(useSharedResources),
  });
  return {
    queryKey: [SHARING_MAP_API_URL, params.toString()],
    queryFn: ({ signal }: { signal: AbortSignal }) => getJson<SharingMap>(`${SHARING_MAP_API_URL}?${params}`, signal),
    // other accounts' settings change it too.
    staleTime: 0,
  };
}
