/**
 * A hint above the message box, for a person who is new to App Builder: they can speak, and show App Builder their files.
 * It stays until they close it, or have made an app, as the git guide does.
 */
import { gettext } from "@smarter/common";
import { useState } from "react";

import { CHAT_HINT_CLOSED_STORAGE_KEY } from "../lib/const";

export function ChatHint() {
  const [isClosed, setIsClosed] = useState(() => localStorage.getItem(CHAT_HINT_CLOSED_STORAGE_KEY) !== null);
  if (isClosed) return null;
  const close = () => {
    localStorage.setItem(CHAT_HINT_CLOSED_STORAGE_KEY, "true");
    setIsClosed(true);
  };
  return (
    <aside className="smarter-app-builder-hint" aria-label={gettext("Two quicker ways to explain")}>
      <ul>
        <li>
          <i className="bi bi-mic" aria-hidden="true" />{" "}
          {gettext(
            "Prefer to talk? Press the microphone, say what you have in mind, and read it over before you send it.",
          )}
        </li>
        <li>
          <i className="bi bi-plus-lg" aria-hidden="true" />{" "}
          {gettext(
            "Show App Builder what you work with. Press the plus, or drop files here: documents, spreadsheets, pictures, emails, recordings, code or database scripts.",
          )}
        </li>
      </ul>
      <button type="button" className="btn-close" aria-label={gettext("Close the hint")} onClick={close} />
    </aside>
  );
}
