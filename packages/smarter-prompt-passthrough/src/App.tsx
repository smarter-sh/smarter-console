/**
 * LLM API Prompt Passthrough
 * Sends a provider's native API request through a Smarter Proxy, and shows the provider's raw response.
 *
 */
import Hero from "./components/Hero";
import Prompt from "./components/Prompt";
import type { SessionContext } from "@smarter/common";

export interface AppProps {
  /** The session, whose ApiUrl is the passthrough api, to which the page appends the Proxy's name and path. */
  sessionContext: SessionContext;
  defaultTemplateId: number;
  /** The url of the Proxy list api, whose Proxies the user may use. */
  proxiesApiUrl: string;
  logStreamUrl?: string;
}

function App({ sessionContext, defaultTemplateId, proxiesApiUrl, logStreamUrl = "" }: AppProps) {
  return (
    <>
      <section className="mt-5 container" id="prompt-passthrough">
        <Hero />
        <Prompt
          sessionContext={sessionContext}
          defaultTemplateId={defaultTemplateId}
          proxiesApiUrl={proxiesApiUrl}
          logStreamUrl={logStreamUrl}
        />
      </section>
    </>
  );
}

export default App;
