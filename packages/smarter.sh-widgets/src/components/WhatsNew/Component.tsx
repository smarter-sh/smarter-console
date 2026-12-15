/**
 * WhatsNew dashboard widget.
 *
 * This component renders a card that highlights notable features added in
 * recent Smarter releases, with each entry linking to its documentation page
 * on docs.smarter.sh.
 *
 * :returns: A JSX fragment containing the new features widget.
 * :rtype: JSX.Element
 *
 * :example:
 *
 *     <WhatsNew />
 */
import "./styles.css";
import { gettext } from "@smarter/common";

interface Feature {
  name: string;
  version: string;
  description: string;
  docsPath: string;
}

const DOCS_BASE_URL = "https://docs.smarter.sh";

const FEATURES: Feature[] = [
  {
    name: gettext("Guardrail Diagrams"),
    version: "1.7",
    description: gettext("See the guardrails that check a prompt, in order, and try them on a text of your own"),
    docsPath: "smarter-resources/smarter-guardrail.html#modes-and-failure",
  },
  {
    name: gettext("Accounts and Users"),
    version: "1.6",
    description: gettext("Add accounts and users in the web console, one at a time or from a spreadsheet"),
    docsPath: "smarter-platform/system-administration/accounts-and-access/account-management.html",
  },
  {
    name: gettext("Usage Reports"),
    version: "1.5",
    description: gettext("See what every LLMClient, API key, tool and provider costs, and who used it"),
    docsPath: "smarter-platform/system-administration/costs-and-auditing/usage-reports.html",
  },
  {
    name: gettext("Proxy Guardrails"),
    version: "1.3",
    description: gettext("Screen the prompts and answers of any LLM provider's API with guardrails"),
    docsPath: "smarter-resources/smarter-proxy.html#guardrails",
  },
  {
    name: gettext("Scoped API Keys"),
    version: "1.1",
    description: gettext("Give a team an API key for one resource, with its own usage and budget"),
    docsPath: "smarter-resources/smarter-authtoken.html",
  },
  {
    name: gettext("Smarter Proxy"),
    version: "1.1",
    description: gettext("One checkpoint between your AI applications and every LLM provider, on your own domain"),
    docsPath: "smarter-resources/smarter-proxy.html",
  },
  {
    name: gettext("Apply From GitHub"),
    version: "0.48",
    description: gettext("Apply a whole repository of manifests, with an owners.yaml that says who owns what"),
    docsPath: "smarter-platform/system-administration/tools/smarter-web-console.html#apply-manifest",
  },
  {
    name: gettext("Vector Search"),
    version: "0.47",
    description: gettext("Let an LLMClient search its own documents, as a tool, for answers grounded in them"),
    docsPath: "smarter-resources/smarter-vectorsearch.html",
  },
  {
    name: gettext("Orchestrations"),
    version: "0.46",
    description: gettext("Run several LLMClients as one workflow, in sequence or in parallel"),
    docsPath: "smarter-resources/smarter-orchestrator.html",
  },
  {
    name: gettext("Organizations and Sharing"),
    version: "0.46",
    description: gettext("Nest accounts, e.g. a school's classes, share resources down them, and name account admins"),
    docsPath: "smarter-resources/account/resources/account.html#organizations-and-sharing",
  },
];

function WhatsNew() {
  return (
    <>
      {/* begin::What's New widget */}
      <section id="whats-new" aria-label={gettext("What's New")} className="card border-transparent h-xl-100">
        {/* begin::Header */}
        <div className="card-header border-0 pt-5">
          <h3 className="card-title align-items-start flex-column">
            <span className="card-label fw-bold text-gray-900">{gettext("What's New")}</span>
            <span className="text-muted mt-1 fw-semibold fs-7">{gettext("Recently added Smarter features")}</span>
          </h3>
        </div>
        {/* end::Header */}
        {/* begin::Body */}
        <div className="card-body pt-3">
          <ul className="whats-new-list list-unstyled row g-4 mb-0">
            {FEATURES.map((feature) => (
              <li key={feature.name} className="col-md-6 d-flex align-items-start">
                <span className="badge badge-light-primary fw-bold me-3 mt-1">{feature.version}</span>
                <div>
                  <a
                    href={`${DOCS_BASE_URL}/${feature.docsPath}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-900 text-hover-primary fw-bold fs-6"
                  >
                    {feature.name}
                  </a>
                  <div className="text-gray-600 fs-7">{feature.description}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
        {/* end::Body */}
      </section>
      {/* end::What's New widget */}
    </>
  );
}

export default WhatsNew;
