/**
 * The page that connects the app to a folder on the person's own computer, step by step, for somebody who has never
 * opened a terminal: open one, install the smarter command, save an API key in it, check it, and connect the folder.
 * Each step has one command to copy, and says what the person sees when it worked.
 *
 * It is a tab of the editor rather than a dialog, so that it stays open while they work in the other window, with
 * App Builder beside it to ask. The page reads the project again every few seconds, so it notices the folder by itself.
 */
import { CopyButton, CreateApiKeyButton, gettext, interpolate, type SessionContext } from "@smarter/common";
import { useState, type ReactNode } from "react";

import type { AppFolder } from "../contract.gen";
import { CLI_URL } from "../lib/const";
import { AboutCli } from "./AboutCli";
import { API_KEY_PLACEHOLDER, currentSystem, HELP_COMMAND, INSTALL_COMMANDS, type System } from "../lib/install";

export interface FolderGuideProps {
  sessionContext: SessionContext;
  folder: AppFolder;
}

/** A command to run, with a button that copies it. */
function Command({ text, label }: { text: string; label: string }) {
  return (
    <div className="smarter-app-builder-shell">
      <code>{text}</code>
      <CopyButton text={text} label={label} className="btn btn-sm btn-secondary" iconClassName={null} />
    </div>
  );
}

/** What the person sees when a step worked. */
function Expected({ children }: { children: ReactNode }) {
  return (
    <p className="smarter-app-builder-expected">
      <i className="bi bi-check2-circle" aria-hidden="true" /> <span>{children}</span>
    </p>
  );
}

function OpenTerminal({ system }: { system: System }) {
  if (system === "windows") {
    return (
      <li>
        <h3>{gettext("Open PowerShell as an administrator")}</h3>
        <p>
          {gettext(
            "PowerShell is a window in which you type commands, and every Windows computer has it. Press the Windows key and type PowerShell. Right-click Windows PowerShell in the list, choose Run as administrator, and answer Yes.",
          )}
        </p>
        <p>
          {gettext(
            "To run a command from this page, click its Copy button, click in the PowerShell window, press Ctrl and V together, and then press Enter. Run one at a time.",
          )}
        </p>
        <Expected>
          {gettext(
            "The window shows a line that ends in >. That line means that it is waiting for you. When it comes back after a command, the command is done.",
          )}
        </Expected>
      </li>
    );
  }
  return (
    <li>
      <h3>{gettext("Open Terminal")}</h3>
      <p>
        {gettext(
          "Terminal is a window in which you type commands, and every Mac has it. Press Command and the space bar together, type Terminal, and press Return.",
        )}
      </p>
      <p>
        {gettext(
          "To run a command from this page, click its Copy button, click in the Terminal window, press Command and V together, and then press Return. Run one at a time.",
        )}
      </p>
      <Expected>
        {gettext(
          "The window shows a line that ends in %. That line means that it is waiting for you. When it comes back after a command, the command is done.",
        )}
      </Expected>
    </li>
  );
}

function InstallManager({ system }: { system: System }) {
  const { manager, checkManager, installManager } = INSTALL_COMMANDS[system];
  return (
    <li>
      <h3>{interpolate(gettext("Install %(manager)s"), { manager })}</h3>
      <p>
        {interpolate(
          gettext(
            "%(manager)s is a free program that installs other programs. You may have it already. To find out, run this. If the answer is a number, go on to step 3:",
          ),
          { manager },
        )}
      </p>
      <Command text={checkManager} label={gettext("Copy the command that looks for it")} />
      <p>{gettext("If the answer is an error, install it with this:")}</p>
      <Command text={installManager} label={gettext("Copy the command that installs it")} />
      {system === "macos" ? (
        <>
          <p>
            {gettext(
              "It asks for the password that you sign in to your Mac with. Nothing appears while you type it, which is normal: type it, and press Return. When it asks you to press Return to continue, do. It can take several minutes.",
            )}
          </p>
          <Expected>
            {gettext(
              "It says Installation successful! If it then lists Next steps, copy the commands under them into the window and run them too. Then close Terminal, and open it again.",
            )}
          </Expected>
        </>
      ) : (
        <Expected>
          {gettext(
            "After a minute or two, the line that ends in > is back. Close PowerShell, and open it as an administrator again.",
          )}
        </Expected>
      )}
    </li>
  );
}

function InstallSmarter({ system }: { system: System }) {
  return (
    <li>
      <h3>{gettext("Install the smarter command")}</h3>
      <p>
        {gettext(
          "This installs the Smarter CLI that is described above. It works with git, the program that keeps every version of your files, and you get that along with it.",
        )}
      </p>
      <Command
        text={INSTALL_COMMANDS[system].install}
        label={gettext("Copy the command that installs the smarter command")}
      />
      {system === "windows" && (
        <p>
          <strong>
            {gettext(
              "Now close PowerShell, and open it again the ordinary way: press the Windows key, type PowerShell, and press Enter.",
            )}
          </strong>{" "}
          {gettext(
            "The remaining steps don't need an administrator, and an administrator's window would put your folder among Windows' own files.",
          )}
        </p>
      )}
      <p>{gettext("Then check that it is there:")}</p>
      <Command text={HELP_COMMAND} label={gettext("Copy the command that checks the installation")} />
      <Expected>{gettext("It answers with a list of commands. One of them is app.")}</Expected>
    </li>
  );
}

function SaveKey({ sessionContext, folder }: FolderGuideProps) {
  return (
    <li>
      <h3>{gettext("Save your API key")}</h3>
      <p>
        {gettext(
          "An API key is a long password that lets the smarter command work as you. Click the button, name the key after this computer, e.g. My laptop, and click OK. Your new key appears, and below it a command with the key already in it. Copy that whole command, and run it.",
        )}
      </p>
      <CreateApiKeyButton
        sessionContext={sessionContext}
        quickStart={(token) => folder.configureCommand.replace(API_KEY_PLACEHOLDER, token)}
      />
      <Expected>{gettext("It repeats each value that it saves, and shows ******** in place of the key.")}</Expected>
      <p>
        {gettext(
          "Smarter shows a key only once. Treat it like a password: don't share it, and never paste it into the chat. If you lose it, make a new one here.",
        )}
      </p>
      <details>
        <summary>{gettext("I have an API key already, e.g. from an email")}</summary>
        <p>
          {interpolate(gettext("Run this command, with your own key in place of %(placeholder)s:"), {
            placeholder: API_KEY_PLACEHOLDER,
          })}
        </p>
        <Command text={folder.configureCommand} label={gettext("Copy the command that saves your API key")} />
      </details>
    </li>
  );
}

function CheckKey({ folder }: { folder: AppFolder }) {
  return (
    <li>
      <h3>{gettext("Check that Smarter knows you")}</h3>
      <Command text={folder.checkCommand} label={gettext("Copy the command that checks your API key")} />
      <Expected>{gettext("It answers with your own name and account.")}</Expected>
    </li>
  );
}

/** Where a new terminal window puts the folder. */
function folderPlace(system: System): string {
  if (system === "windows") {
    return gettext(
      "It makes the folder for you, inside your own user folder. To see it, open File Explorer, type %USERPROFILE% in the address bar, and press Enter.",
    );
  }
  return gettext(
    "It makes the folder for you, inside your home folder. To see it, open Finder, and choose Home in the Go menu.",
  );
}

function ConnectCommand({ system, folder }: { system: System; folder: AppFolder }) {
  return (
    <>
      <Command text={folder.connectCommand} label={gettext("Copy the command that connects the folder")} />
      <p>{folderPlace(system)}</p>
      <Expected>
        {gettext(
          "It says Connected, and this page changes by itself. Leave the window open for as long as you work: the folder is connected until you close it.",
        )}
      </Expected>
    </>
  );
}

function Problems({ system }: { system: System }) {
  const { update } = INSTALL_COMMANDS[system];
  return (
    <section className="smarter-app-builder-problems">
      <h3>{gettext("If something goes wrong")}</h3>
      <dl>
        <dt>
          {system === "windows"
            ? gettext("It says that smarter, git or choco is not recognized")
            : gettext("It says command not found")}
        </dt>
        <dd>
          {gettext(
            "A window knows only the programs that were there when it opened. Close it, open a new one, and try again. If that doesn't help, repeat the step that installs the program.",
          )}
        </dd>
        <dt>{gettext('It says unknown command "app"')}</dt>
        <dd>
          {system === "windows"
            ? gettext(
                "Your smarter command is an older one. Update it, in a PowerShell window opened as an administrator:",
              )
            : gettext("Your smarter command is an older one. Update it:")}
          <Command text={update} label={gettext("Copy the command that updates the smarter command")} />
        </dd>
        <dt>{gettext("It says that your API key is invalid, or that you aren't authorized")}</dt>
        <dd>
          {gettext(
            "Part of the key was probably left out. Make a new key in step 4, and copy the whole command with its Copy button.",
          )}
        </dd>
        <dt>{gettext("Your computer doesn't let you install programs")}</dt>
        <dd>
          {interpolate(
            gettext(
              "It may be managed by your employer or school. Ask the people who look after it to install git and the smarter command, and send them this page: %(url)s",
            ),
            { url: CLI_URL },
          )}
        </dd>
        <dt>{gettext("Anything else")}</dt>
        <dd>
          {gettext(
            "Tell App Builder in the chat which step you are at, and paste what the window says, without your API key. It helps you from there. Your app is safe here meanwhile.",
          )}
        </dd>
      </dl>
    </section>
  );
}

const SYSTEM_NAMES: Record<System, string> = { macos: "macOS", windows: "Windows" };

function Steps({ sessionContext, folder, system }: FolderGuideProps & { system: System }) {
  return (
    <ol>
      <OpenTerminal system={system} />
      <InstallManager system={system} />
      <InstallSmarter system={system} />
      <SaveKey sessionContext={sessionContext} folder={folder} />
      <CheckKey folder={folder} />
      <li>
        <h3>{gettext("Connect the folder")}</h3>
        <p>
          {gettext("This is the command that you come back to. Run it each time you want to work with your folder:")}
        </p>
        <ConnectCommand system={system} folder={folder} />
      </li>
    </ol>
  );
}

function Instructions({ sessionContext, folder }: FolderGuideProps) {
  const [system, setSystem] = useState<System>(currentSystem);
  // a folder was connected before, so its computer is set up already.
  const isBack = folder.name !== "";
  const steps = <Steps sessionContext={sessionContext} folder={folder} system={system} />;
  return (
    <>
      <h2>{gettext("Connect a folder")}</h2>
      <p>
        {gettext(
          "Your app is kept here, and it can live in a folder on your own computer too. App Builder then works in that folder with you: you can open the files in any program, and Commit, Push and Pull work.",
        )}
      </p>
      <div className="smarter-app-builder-systems" role="group" aria-label={gettext("Your computer")}>
        {(Object.keys(SYSTEM_NAMES) as System[]).map((each) => (
          <button key={each} type="button" aria-pressed={each === system} onClick={() => setSystem(each)}>
            <i className={`bi ${each === "windows" ? "bi-windows" : "bi-apple"}`} aria-hidden="true" />{" "}
            {SYSTEM_NAMES[each]}
          </button>
        ))}
        <a href={CLI_URL} target="_blank" rel="noopener noreferrer">
          {gettext("Linux, and other ways to install")} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
        </a>
      </div>
      {isBack ? (
        <>
          <h3>{interpolate(gettext("Connect %(name)s again"), { name: folder.name })}</h3>
          <p>
            {system === "windows"
              ? gettext(
                  "Press the Windows key, type PowerShell, and press Enter. Then run this in the window that opens:",
                )
              : gettext(
                  "Press Command and the space bar together, type Terminal, and press Return. Then run this in the window that opens:",
                )}
          </p>
          <ConnectCommand system={system} folder={folder} />
          <details>
            <summary>{gettext("What the smarter command does, and what it connects to")}</summary>
            <AboutCli system={system} />
          </details>
          <details>
            <summary>{gettext("Set up another computer")}</summary>
            {steps}
          </details>
        </>
      ) : (
        <>
          <AboutCli system={system} />
          <h3>{gettext("How to set it up")}</h3>
          <p>
            {gettext(
              "There are six steps, and you need no experience with any of this. The first five are needed only once on each computer, and take about fifteen minutes. After that, connecting your folder is one command.",
            )}
          </p>
          {steps}
        </>
      )}
      <p className="smarter-app-builder-waiting" role="status">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />{" "}
        {gettext("Waiting for your folder. This page notices when it is connected.")}
      </p>
      <Problems system={system} />
    </>
  );
}

function Connected({ folder }: { folder: AppFolder }) {
  const place = folder.computer
    ? interpolate(gettext("Your app is in the folder %(name)s on %(computer)s."), {
        name: folder.name,
        computer: folder.computer,
      })
    : interpolate(gettext("Your app is in the folder %(name)s."), { name: folder.name });
  return (
    <>
      <h2>{gettext("Your folder is connected")}</h2>
      <p role="status">
        <i className="bi bi-check-circle-fill text-success" aria-hidden="true" /> {place}
      </p>
      <p>
        {gettext(
          "What App Builder writes appears there at once, and what you change there reaches App Builder. It asks you in the chat before it runs a command that you haven't allowed.",
        )}
      </p>
      <p>
        {gettext(
          "To disconnect it, press Ctrl and C together in the window in which the command runs, or close that window. Your files stay. To connect it again, open a new window and run the same command:",
        )}
      </p>
      <Command text={folder.connectCommand} label={gettext("Copy the command that connects the folder")} />
    </>
  );
}

export function FolderGuide({ sessionContext, folder }: FolderGuideProps) {
  return (
    <article className="smarter-app-builder-guide">
      {folder.isConnected ? (
        <Connected folder={folder} />
      ) : (
        <Instructions sessionContext={sessionContext} folder={folder} />
      )}
    </article>
  );
}
