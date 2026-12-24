/**
 * Which LLM answers in the chat, beside its title, e.g. "openai (admin) gpt-6-luna", and a dialog about changing it.
 *
 * The LLM is App Builder's, so it is the same one for everybody. A person who may change App Builder's LLMClient is
 * walked through it. Anybody else, e.g. a student, is told whom to ask.
 */
import { CopyButton, gettext, interpolate, Modal } from "@smarter/common";
import { useState } from "react";
import { createPortal } from "react-dom";

import type { AppProjectDetail } from "../contract.gen";
import { PROVIDERS_URL } from "../lib/const";

type Llm = AppProjectDetail["chat"]["llm"];

function PageLink({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {label} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
    </a>
  );
}

/** Whom to ask, for a person who may not change it. */
function Ask({ contactName, contactEmail, contactUrl }: Llm) {
  return (
    <>
      <p>
        {gettext(
          "The administrator of this Smarter chooses it for everybody who uses App Builder, so you can't change it yourself. If you think that another one would suit your work better, ask them:",
        )}
      </p>
      <address className="mb-0">
        {contactName && <strong>{contactName}</strong>}
        {contactEmail && (
          <div>
            <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          </div>
        )}
        {contactUrl && (
          <div>
            <PageLink url={contactUrl} label={contactUrl} />
          </div>
        )}
      </address>
    </>
  );
}

/** How to change it, for a person who may. */
function Change({ provider, model, manifestUrl }: Llm) {
  const settings = `SMARTER_APP_APPBUILDER_PROVIDER=${provider}\nSMARTER_APP_APPBUILDER_MODEL=${model}`;
  return (
    <>
      <p>
        {gettext(
          "You may change it. The change is for everybody who uses App Builder here, not only for you. A more capable model asks better questions and writes better designs, and each person's messages then cost more. It must be a model that can call tools, because App Builder does all of its work with them.",
        )}
      </p>
      <h6>{gettext("Change it now")}</h6>
      <ol>
        <li>
          {gettext(
            "Choose a provider in the list, and note its name exactly as it is written there. Click it to see the name of its default model. The provider's own website lists its other models.",
          )}{" "}
          <PageLink url={PROVIDERS_URL} label={gettext("The providers")} />
        </li>
        <li>
          {gettext("Open App Builder's own manifest, the text that describes it.")}{" "}
          <PageLink url={manifestUrl} label={gettext("App Builder's manifest")} />
        </li>
        <li>
          {gettext(
            "Find these two lines, and replace what comes after each colon. Both are in the section named prompt, with App Builder's long instructions between them. Leave the other provider line, in the section named media, as it is: it is for the microphone. A model belongs to one provider, so if you change the provider, change the model too:",
          )}
          <pre className="smarter-app-builder-output mt-2">{`defaultModel: ${model}\nprovider: ${provider}`}</pre>
        </li>
        <li>{gettext("Click Save, at the top of the editor. If it refuses, it says why, and nothing has changed.")}</li>
        <li>
          {gettext(
            "Come back here. The new names appear in the title in a few seconds, and your next message goes to the new model.",
          )}
        </li>
      </ol>
      <h6>{gettext("Make it last")}</h6>
      <p>
        {gettext(
          "Each time Smarter is updated, it sets App Builder up again from the platform's settings, which undoes the change above. To keep it, ask whoever installs Smarter to set these two, with your new values: in the env section of the Helm chart's values, or in the .env file on a developer's computer.",
        )}
      </p>
      <div className="smarter-app-builder-shell mb-0">
        <code>{settings}</code>
        <CopyButton
          text={settings}
          label={gettext("Copy the settings")}
          className="btn btn-sm btn-secondary"
          iconClassName={null}
        />
      </div>
    </>
  );
}

export function ModelButton({ llm }: { llm: Llm }) {
  const [isOpen, setIsOpen] = useState(false);
  const { provider, providerOwner, model, manifestUrl } = llm;
  const owner = providerOwner && `(${providerOwner})`;
  const name = [provider, owner, model].filter(Boolean).join(" ");
  return (
    <>
      <button
        type="button"
        className="smarter-app-builder-model"
        title={gettext("The LLM provider, its owner, and the model that answers you. Click to see how to change them.")}
        onClick={() => setIsOpen(true)}
      >
        {name} <i className="bi bi-gear" aria-hidden="true" />
      </button>
      {/* in the document's body: inside the chat's title, the console's header would cover the dialog's top, and its
          text would not wrap. */}
      {isOpen &&
        createPortal(
          <div className="smarter-app-builder-model-dialog" data-bs-theme="dark">
            <Modal show title={gettext("The model that answers you")} onClose={() => setIsOpen(false)} size="lg">
              <p>
                {interpolate(gettext("App Builder uses the model %(model)s of the provider %(provider)s."), {
                  model,
                  provider,
                })}{" "}
                {providerOwner &&
                  interpolate(gettext("The provider is set up on this Smarter by its owner, %(owner)s."), {
                    owner: providerOwner,
                  })}
              </p>
              {manifestUrl ? <Change {...llm} /> : <Ask {...llm} />}
            </Modal>
          </div>,
          document.body,
        )}
    </>
  );
}
