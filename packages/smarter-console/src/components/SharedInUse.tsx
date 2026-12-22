/**
 * SharedInUse React Component
 *
 * What an account, and those under it, would lose when it can no longer use resources that other accounts share: the
 * Account page shows it before the change is saved. What stops working comes first, then what goes on. See
 * smarter.apps.core.account.utils.shared_in_use.
 *
 * Props:
 * - accountNumber (string): The account's number.
 *
 * Usage:
 * {stopsSharing && <SharedInUse accountNumber={accountNumber} />}
 */
import { gettext, interpolate, ngettext } from "@smarter/common";
import { useQuery } from "@tanstack/react-query";

import { FormError } from "@/components/FormFields";
import type { SharedResourceInUse } from "@/contract.gen";
import { accountErrors } from "@/lib/account";
import { sharedInUseQuery } from "@/lib/editor";

/** A shared resource, and what uses it, in words. */
function describe({ kind, name, usedBy, otherUses }: SharedResourceInUse): string {
  // Translators: kind is a kind of resource, e.g. Guardrail.
  const resource = name ? `${kind} ${name}` : interpolate(gettext("A %(kind)s that you can't see"), { kind });
  const users = [...usedBy];
  if (otherUses > 0) {
    const others = ngettext(
      "%(count)s resource that you can't see",
      "%(count)s resources that you can't see",
      otherUses,
    );
    users.push(interpolate(others, { count: otherUses }));
  }
  // Translators: e.g. "Guardrail pii, used by LLMClient helper, LLMClient tutor".
  return interpolate(gettext("%(resource)s, used by %(users)s"), { resource, users: users.join(", ") });
}

function ResourceList({ heading, resources }: { heading: string; resources: SharedResourceInUse[] }) {
  if (resources.length === 0) return null;
  return (
    <>
      <p className="fw-bold mt-3 mb-1">{heading}</p>
      <ul className="mb-0">
        {resources.map((resource, index) => (
          <li key={index}>{describe(resource)}</li>
        ))}
      </ul>
    </>
  );
}

export function SharedInUse({ accountNumber }: { accountNumber: string }) {
  // always asked again: what uses a resource changes elsewhere.
  const { data, error } = useQuery({ ...sharedInUseQuery(accountNumber), staleTime: 0 });
  if (error) return <FormError message={accountErrors(error).detail} />;
  return (
    <div role="status" className="bg-light-warning rounded text-gray-800 p-4 mb-5">
      <p className="mb-0">
        {gettext(
          "After you save, this account and those under it can't use anything that other accounts share, except the Smarter account.",
        )}
      </p>
      {!data && <p className="mt-3 mb-0">{gettext("Looking for the shared resources that they use now...")}</p>}
      {data?.resources.length === 0 && <p className="mt-3 mb-0">{gettext("They don't use any now.")}</p>}
      {data && (
        <>
          <ResourceList
            heading={gettext("These stop working at once:")}
            resources={data.resources.filter(({ stops }) => stops)}
          />
          <ResourceList
            heading={gettext(
              "These keep working, because they are already set up. They can't be added to anything else:",
            )}
            resources={data.resources.filter(({ stops }) => !stops)}
          />
        </>
      )}
    </div>
  );
}
