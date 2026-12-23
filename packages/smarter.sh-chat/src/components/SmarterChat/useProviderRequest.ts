/** The download of the conversation, as Smarter sent it to the LLM provider for the latest prompt. */
import { providerRequestFilename, saveJson } from "@/lib/media";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import type { Thread } from "@/components/SmarterChat/useThread";

export function useProviderRequest(configuration: Configuration, thread: Thread) {
  const { config, debug } = configuration;
  const { providerRequest } = thread;

  /**
   * Saves the conversation as the JSON request that Smarter sent to the LLM provider. The workbench's prompts return
   * it, so there is none before the session's first prompt in this page.
   */
  function downloadProviderRequest() {
    if (!providerRequest) return;
    saveJson(providerRequest, providerRequestFilename(config?.llmclient.name));
    debug("provider request downloaded", providerRequest);
  }

  return { hasProviderRequest: providerRequest !== null, downloadProviderRequest };
}
