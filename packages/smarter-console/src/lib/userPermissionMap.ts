/**
 * The api of the diagram of what a user's permission settings result in. See
 * smarter.apps.core.account.api.web.user_permission_map.
 */
import type { ExistingUser, UserDetail, UserPermissionMap } from "@/contract.gen";
import { ACCOUNT_API } from "@/lib/account";
import { getJson } from "@/lib/api";

export const USER_PERMISSION_MAP_API_URL = `${ACCOUNT_API}/user-permission-map/`;

/** The settings that the diagram follows. */
export type PermissionSettings = Pick<ExistingUser, "role" | "isActive" | "isAccountAdmin" | "isTest">;

/** Whether the form's permission settings differ from what is saved. */
export function isPermissionPreview(values: PermissionSettings, saved: PermissionSettings): boolean {
  return (
    values.role !== saved.role ||
    values.isActive !== saved.isActive ||
    values.isAccountAdmin !== saved.isAccountAdmin ||
    values.isTest !== saved.isTest
  );
}

/**
 * The query of what a user's permission settings result in, which needn't be saved.
 *
 * @param detail - The user, as the page shows them.
 * @param values - Their settings, as the form has them.
 */
export function userPermissionMapQuery(
  detail: UserDetail,
  { role, isActive, isAccountAdmin, isTest }: PermissionSettings,
) {
  const params = new URLSearchParams({
    user: String(detail.id),
    account: detail.account?.accountNumber ?? "",
    role,
    isActive: String(isActive),
    isAccountAdmin: String(isAccountAdmin),
    isTest: String(isTest),
  });
  return {
    queryKey: [USER_PERMISSION_MAP_API_URL, params.toString()],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<UserPermissionMap>(`${USER_PERMISSION_MAP_API_URL}?${params}`, signal),
    // the user's other accounts, and those around them, change it too.
    staleTime: 0,
  };
}
