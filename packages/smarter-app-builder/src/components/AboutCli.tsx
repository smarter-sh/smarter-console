/**
 * What the smarter command is, for a person who is asked to install software and has good reason to be careful: what it is
 * for, what it connects to, what it sends, what it can do on their computer, and how to remove it.
 *
 * Each statement here is one that smarter-cli keeps (its doc/adr/023-app-connect.md). Change them together.
 */
import { gettext, interpolate } from "@smarter/common";

import { API_KEYS_URL, CLI_SOURCE_URL } from "../lib/const";
import { INSTALL_COMMANDS, type System } from "../lib/install";

/** The three places that a connected app is in, and what goes between them. */
function Route({ host }: { host: string }) {
  return (
    <div
      className="smarter-app-builder-route"
      role="img"
      aria-label={interpolate(
        gettext(
          "The smarter command works in one folder on your computer, and calls %(host)s over an encrypted connection.",
        ),
        { host },
      )}
    >
      <span>
        <i className="bi bi-folder" aria-hidden="true" />
        <b>{gettext("Your app's folder")}</b>
        <small>{gettext("this one, and no other")}</small>
      </span>
      <i className="bi bi-arrow-left-right" aria-hidden="true" />
      <span>
        <i className="bi bi-terminal" aria-hidden="true" />
        <b>{gettext("The smarter command")}</b>
        <small>{gettext("while its window is open")}</small>
      </span>
      <i className="bi bi-arrow-right" aria-hidden="true" />
      <span>
        <i className="bi bi-shield-lock" aria-hidden="true" />
        <b>{host}</b>
        <small>{gettext("encrypted, and always called from your side")}</small>
      </span>
    </div>
  );
}

export function AboutCli({ system }: { system: System }) {
  const { host } = window.location;
  return (
    <section className="smarter-app-builder-about">
      <h3>{gettext("What you are about to install, and why")}</h3>
      <p>
        {gettext(
          "It is reasonable to be careful with software that somebody asks you to install, so here is what this program does. It is called the Smarter command-line interface, or CLI for short: a small program without windows or buttons, which you use by typing its name, smarter, in a terminal.",
        )}
      </p>
      <p>
        {gettext(
          "Most services of this kind have one. Amazon Web Services is the best known example: you can manage everything on its web pages, and you can also install its AWS CLI, which lets your own computer work with your AWS account. Microsoft Azure, Google Cloud and GitHub each have one too. The Smarter CLI does the same for Smarter.",
        )}
      </p>
      <p>
        {gettext(
          "It is useful well beyond App Builder. What you manage on the pages of the web console, you can also manage with the CLI: create, change, deploy and delete assistants and everything that they are made of, talk with them, and read their logs. This is how power users work with Smarter, because a command is quicker than a page, and can be repeated or made part of a script. You don't need to learn any of that now.",
        )}
      </p>
      <Route host={host} />
      <h4>{gettext("Why App Builder needs it")}</h4>
      <p>
        {gettext(
          "This page can't open the files on your computer, and that is a good thing: your browser keeps every web page away from them. To work in a folder with you, App Builder needs a helper on your side of that wall, one that you start, that you can watch, and that you can stop. The CLI is that helper.",
        )}
      </p>
      <p>
        {gettext(
          "You can also do without it. App Builder designs, writes and applies your app without a folder, and your app is kept here. You need the folder only to have the files on your computer, and for Commit, Push and Pull.",
        )}
      </p>
      <h4>{gettext("What it connects to")}</h4>
      <ul>
        <li>
          {interpolate(
            gettext(
              "One address: %(host)s, the Smarter that you are using now. It reports to nobody else, and sends no statistics about you. When you click Push or Pull, git, a separate program, connects to GitHub.",
            ),
            { host },
          )}
        </li>
        <li>
          {gettext(
            "It always makes the call itself, over the same encrypted kind of connection as your bank's website. It opens no way into your computer, so nobody can connect to it from outside, and your firewall stays as it is.",
          )}
        </li>
        <li>
          {gettext(
            "It proves who you are with an API key, which it keeps in a file in your own user folder. You can cancel the key here at any time.",
          )}
        </li>
      </ul>
      <h4>{gettext("What it sends")}</h4>
      <ul>
        <li>
          {gettext(
            "The text files in your app's folder, and their names, so that App Builder sees what you see. It also sends the state of git there, the folder's name and your computer's name, and the results of the commands that you allow.",
          )}
        </li>
        <li>
          {gettext(
            "Smarter keeps those files with your app, as it does now. What App Builder reads of them also goes to the AI service that answers you, just as your messages in the chat do.",
          )}
        </li>
        <li>
          {gettext(
            "By itself, it never reads or sends a file outside of that folder. Inside it, it leaves out .env files and files whose names end in .private.yaml, which are where passwords belong, and whatever you tell git to ignore. Don't put anything else in the folder that you wouldn't show App Builder.",
          )}
        </li>
      </ul>
      <h4>{gettext("What it can do on your computer")}</h4>
      <ul>
        <li>
          {gettext(
            "By itself, it creates and changes files in your app's folder only. A file that you changed in the meantime isn't overwritten: App Builder asks you what to do.",
          )}
        </li>
        <li>
          {gettext(
            "It can run commands there. A short list of everyday ones, such as git status, runs without asking. App Builder shows you any other one in the chat first, and it runs only if you agree. Some, such as those that act as your computer's administrator, never run.",
          )}
        </li>
        <li>
          {gettext(
            "You decide which is which: the rules are a file in your folder, .claude/settings.local.json, and App Builder can't change it.",
          )}
        </li>
        <li>
          <strong>
            {gettext(
              "A command that you agree to can do whatever you can do on your computer, so read it first. If it isn't clear, say no, and ask App Builder what it is for.",
            )}
          </strong>
        </li>
        <li>
          {gettext(
            "Your answers reach it through this website, so connect your computer only to a Smarter that is run by people you trust.",
          )}
        </li>
      </ul>
      <h4>{gettext("How to stop it, and how to remove it")}</h4>
      <ul>
        <li>
          {gettext(
            "It works only while its window is open, and lists there each file that it changes and each command that it runs. Close the window, and it stops. It doesn't start by itself, with your computer or otherwise.",
          )}
        </li>
        <li>
          {gettext("To remove it from your computer, run this:")} <code>{INSTALL_COMMANDS[system].uninstall}</code>
        </li>
        <li>
          {gettext("To cancel its key, even from another computer:")}{" "}
          <a href={API_KEYS_URL} target="_blank" rel="noopener noreferrer">
            {gettext("Your API keys")} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
          </a>
        </li>
      </ul>
      <p>
        {gettext(
          "You don't have to take our word for any of this. The CLI is free and open source, so anyone can read exactly what it does, and your IT department is welcome to.",
        )}{" "}
        <a href={CLI_SOURCE_URL} target="_blank" rel="noopener noreferrer">
          {gettext("Read its source code")} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
        </a>
      </p>
    </section>
  );
}
