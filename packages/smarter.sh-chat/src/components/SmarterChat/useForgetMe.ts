/**
 * The "Forget me" button's work: asking the LLMClient to delete the visitor's profile, and replacing their id. See
 * lib/visitor.ts.
 */
import { useEffect, useState } from "react";

import { loggerPrefix } from "@/const";
import { sendForgetMe } from "@/lib/api";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";

/** How long the button says that the visitor was forgotten, in milliseconds. */
export const FORGOTTEN_NOTICE_DURATION = 4000;

export function useForgetMe(
  { apiUrl, config, cookies, context, sessionUser, profileConsent, renewVisitorId }: Configuration,
  addError: (error: unknown) => void,
) {
  const [forgetting, setForgetting] = useState(false);
  const [forgotten, setForgotten] = useState(false);

  // the notice that the visitor was forgotten goes away after a moment, and the button is ready again.
  useEffect(() => {
    if (!forgotten) return;
    const timer = window.setTimeout(() => setForgotten(false), FORGOTTEN_NOTICE_DURATION);
    return () => window.clearTimeout(timer);
  }, [forgotten]);

  // the LLMClient keeps profiles, and the page says that this visitor agreed to one.
  const keepsProfiles = !!config?.llmclient?.feedback?.profile;
  const canForget = profileConsent && keepsProfiles;

  /** Deletes the visitor's profile, then gives them a new id. A failure is added to the thread. */
  async function forget() {
    if (!config || !canForget || forgetting) return;
    setForgetting(true);
    try {
      await sendForgetMe(apiUrl, cookies, context, config, sessionUser());
      renewVisitorId();
      setForgotten(true);
    } catch (error) {
      console.error(`${loggerPrefix} Forgetting the visitor failed:`, error);
      addError(error);
    } finally {
      setForgetting(false);
    }
  }

  return { canForget, forgetting, forgotten, forget };
}

export type ForgetMe = ReturnType<typeof useForgetMe>;
