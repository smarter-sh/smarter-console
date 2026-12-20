/** The download of the conversation, as Smarter sends it to the LLM provider. */
import { useState } from "react";

import { loggerPrefix } from "@/const";
import { fetchProviderRequest } from "@/lib/api";
import { providerRequestFilename, saveJson } from "@/lib/media";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import type { Thread } from "@/components/SmarterChat/useThread";

export function useProviderRequest(configuration: Configuration, addError: Thread["addError"]) {
  const { apiUrl, config, cookies, context, debug } = configuration;
  // while the provider request downloads, its button is disabled.
  const [isDownloading, setIsDownloading] = useState(false);

  /**
   * Downloads the conversation as the JSON request that Smarter sends to the LLM provider. A failure is displayed in
   * the thread, as a failed prompt is.
   */
  async function downloadProviderRequest() {
    setIsDownloading(true);
    try {
      const request = await fetchProviderRequest(apiUrl, cookies, context, config);
      saveJson(request, providerRequestFilename(config?.llmclient.name));
      debug("provider request downloaded", request);
    } catch (error) {
      console.error(`${loggerPrefix} Provider request failed:`, error);
      addError(error);
    } finally {
      setIsDownloading(false);
    }
  }

  return { isDownloading, downloadProviderRequest };
}
