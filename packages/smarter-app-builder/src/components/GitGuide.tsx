/**
 * The guide to git and GitHub, in a tab of the editor: what they are, why an app is a git repository, and how to set one
 * up, step by step. It opens by itself for a person who hasn't made an app before, or not for a long time.
 */
import { gettext, interpolate } from "@smarter/common";

import { repositoryName } from "../lib/apps";
import { GIT_VIDEO_URL } from "../lib/const";

interface GuideStep {
  title: string;
  text: string;
  /** Where the step is done, if it is on the web. */
  link?: { label: string; url: string };
}

function guideSteps(appName: string): GuideStep[] {
  return [
    {
      title: gettext("Create a GitHub account"),
      text: gettext(
        "A free account is enough. If your organization uses GitHub already, ask for access to it instead.",
      ),
      link: { label: gettext("Sign up at github.com"), url: "https://github.com/signup" },
    },
    {
      title: gettext("Install git on your computer"),
      text: gettext("Accept the installer's suggestions. On a Mac, git may be there already."),
      link: { label: gettext("Download git"), url: "https://git-scm.com/downloads" },
    },
    {
      title: gettext("Create an empty repository for this app"),
      text: interpolate(
        gettext(
          "Name it, for example, %(name)s, and choose Private unless you want everyone to read it. Leave the README, .gitignore and license options off, because your app brings its own files.",
        ),
        { name: repositoryName(appName) },
      ),
      link: { label: gettext("New repository"), url: "https://github.com/new" },
    },
    {
      title: gettext("Tell App Builder where it is"),
      text: gettext(
        "Paste the repository's address into the chat, and App Builder notes it with your decisions. Ask it about anything here that isn't clear.",
      ),
    },
  ];
}

export function GitGuide({ appName }: { appName: string }) {
  return (
    <article className="smarter-app-builder-guide">
      <h2>{gettext("Git and GitHub")}</h2>
      <p>
        {gettext(
          "Your app is a folder of files, and the folder is a git repository. Git remembers every version of every file, so you can always see what changed, when and why, and go back. GitHub keeps a copy of the repository online, where it is safe, and where colleagues can work on it with you.",
        )}
      </p>
      <p>
        {gettext(
          "This is how professional software is kept, and setting it up is part of making an app. You do it once, in about fifteen minutes.",
        )}
      </p>
      {GIT_VIDEO_URL && (
        <a className="smarter-app-builder-guide-video" href={GIT_VIDEO_URL} target="_blank" rel="noopener noreferrer">
          <i className="bi bi-play-circle-fill" aria-hidden="true" /> {gettext("Watch the video")}
        </a>
      )}
      <ol>
        {guideSteps(appName).map(({ title, text, link }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
            {link && (
              <a href={link.url} target="_blank" rel="noopener noreferrer">
                {link.label} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
              </a>
            )}
          </li>
        ))}
      </ol>
    </article>
  );
}
