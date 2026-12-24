/** The pages of App Builder's introduction: what it is for, how it works, what it makes, where the app
 * is kept, and who decides. */
import { gettext } from "@smarter/common";

export interface TourPoint {
  /** A Bootstrap icon's class. */
  icon: string;
  title: string;
  text: string;
}

export interface TourPage {
  title: string;
  lead: string;
  /** How the points are laid out: numbered steps, or cards. */
  layout: "steps" | "cards";
  points: TourPoint[];
}

export function tourPages(): TourPage[] {
  return [
    {
      title: gettext("You know the work. App Builder knows how to build it."),
      lead: gettext(
        "App Builder is a chat with a solution architect. Describe the AI application that you need, as you would to a consultant, and the two of you design it together. You bring what no software can know: your field, your clients, and what a good answer sounds like. App Builder brings the engineering, and writes a complete application, ready for real use, without a line of programming from you.",
      ),
      layout: "cards",
      points: [],
    },
    {
      title: gettext("One conversation, from an idea to a working app"),
      lead: gettext(
        "It works the way a good first meeting with an architect does. The conversation never closes, so you can come back next month, say what should change, and carry on from there.",
      ),
      layout: "steps",
      points: [
        {
          icon: "bi-chat-dots",
          title: gettext("You talk"),
          text: gettext(
            "App Builder asks one question at a time: who will use the app, what they will ask, which information it needs, and what it must never do.",
          ),
        },
        {
          icon: "bi-file-earmark-text",
          title: gettext("It writes the design"),
          text: gettext(
            "Your requirements, your decisions and their reasons become a design document in plain language, which grows beside the chat as you speak.",
          ),
        },
        {
          icon: "bi-boxes",
          title: gettext("It builds the app"),
          text: gettext(
            "Once you agree with the design, App Builder writes every part of the application, and Smarter checks each one as it is saved.",
          ),
        },
        {
          icon: "bi-play-circle",
          title: gettext("You try it"),
          text: gettext(
            "With your permission it goes live on this Smarter platform, for you to try. Then say what you would like to be different.",
          ),
        },
      ],
    },
    {
      title: gettext("What you say becomes a real part of the app"),
      lead: gettext(
        "Smarter apps are assembled from ready-made parts, called resources, and each is described in a short text file, its manifest. App Builder chooses the parts and writes the manifests. They are the same ones that professional developers use, so nothing has to be built again when your app grows.",
      ),
      layout: "cards",
      points: [
        {
          icon: "bi-chat-square-heart",
          title: gettext("“Answer pet owners after we close.”"),
          text: gettext("An LLMClient: the assistant itself, with its knowledge, its manner and its instructions."),
        },
        {
          icon: "bi-database",
          title: gettext("“Look it up in our own records.”"),
          text: gettext("Plugins and Connections, which reach your databases, documents, web services and the web."),
        },
        {
          icon: "bi-shield-check",
          title: gettext("“Never recommend a dose.”"),
          text: gettext("Guardrails, which check every question and every answer before anyone sees it."),
        },
        {
          icon: "bi-diagram-3",
          title: gettext("“Billing questions are a different job.”"),
          text: gettext("Several assistants, each with a specialty, and an Orchestrator that brings in the right one."),
        },
      ],
    },
    {
      title: gettext("Your app lives in git and GitHub"),
      lead: gettext(
        "An app is a folder of files, kept the way professional software is: in a git repository, with a copy on GitHub. Creating and setting up that repository is part of making an app. If you have never done it, App Builder takes you through it.",
      ),
      layout: "steps",
      points: [
        {
          icon: "bi-clock-history",
          title: gettext("Git remembers"),
          text: gettext("Every version of every file, with who changed it and why, so that you can always go back."),
        },
        {
          icon: "bi-github",
          title: gettext("GitHub keeps it safe"),
          text: gettext(
            "A private copy online, which outlives any laptop, and which you share only with whom you choose.",
          ),
        },
        {
          icon: "bi-people",
          title: gettext("Others can join"),
          text: gettext("A colleague, or a developer whom you hire one day, finds everything where they expect it."),
        },
        {
          icon: "bi-git",
          title: gettext("There is a guide"),
          text: gettext("The git icon at the left edge of the page opens it: four steps, about fifteen minutes, once."),
        },
      ],
    },
    {
      title: gettext("The decisions stay yours"),
      lead: gettext(
        "App Builder explains the choices, with the advantages and drawbacks of each, and tells you which one it recommends. Then it waits for you.",
      ),
      layout: "cards",
      points: [
        {
          icon: "bi-hand-thumbs-up",
          title: gettext("Nothing runs without your permission"),
          text: gettext("Before it puts anything on the platform, App Builder says what will change, and asks."),
        },
        {
          icon: "bi-person-lock",
          title: gettext("Your apps are your own"),
          text: gettext("Other people who use this console, your account's administrators included, don't see them."),
        },
        {
          icon: "bi-key",
          title: gettext("Passwords have their own place"),
          text: gettext("Enter them in the form that App Builder prepares, never in the chat."),
        },
        {
          icon: "bi-folder2-open",
          title: gettext("Everything is open to you"),
          text: gettext("Each file that App Builder writes is on the page, for you, or a colleague, to read."),
        },
      ],
    },
  ];
}
