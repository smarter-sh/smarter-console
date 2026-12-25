/** The steps of the tour of an app's page: what each of its windows is for. A window that isn't on the page is left out. */
import { gettext } from "@smarter/common";
import type { TourStep } from "@smarter/onboarding";

export function windowSteps(): TourStep[] {
  return [
    {
      target: ".smarter-app-builder-chat",
      icon: "ki-message-text-2",
      title: gettext("The conversation"),
      text: gettext(
        "This is where the work happens. App Builder's answers have a dot, which is green for a step that it completed. The newest message is at the bottom. On a large job, App Builder's team works in the background, and its plan is shown above your message.",
      ),
    },
    {
      target: ".smarter-app-builder-chat .smarter-chat-message-box",
      icon: "ki-message-edit",
      title: gettext("Your message"),
      text: gettext(
        "Write as you would to a colleague, and press Enter to send. The microphone writes down what you say. The plus attaches your files, such as a price list, a policy, a screenshot or a database script, and App Builder reads them. You can also paste or drop them here.",
      ),
    },
    {
      target: ".smarter-app-builder-side",
      icon: "ki-folder",
      title: gettext("The files of your app"),
      text: gettext(
        "Everything that your app consists of. The name of the app is at the top. You never have to open any of them, but nothing is hidden from you.",
      ),
    },
    {
      target: ".smarter-app-builder-editor",
      icon: "ki-document",
      title: gettext("The file that you are reading"),
      text: gettext(
        "The design opens here as soon as App Builder has written it. Read it now and then, and say in the chat what isn't right.",
      ),
    },
    {
      target: ".smarter-app-builder-activities",
      icon: "ki-menu",
      title: gettext("Files, decisions and passwords"),
      text: gettext(
        "These icons switch between the files, your requirements and decisions with their reasons, and, when your app needs any, its passwords and keys.",
      ),
    },
    {
      target: ".smarter-app-builder-bar [role='toolbar']",
      icon: "ki-setting-3",
      title: gettext("The commands"),
      text: gettext(
        "Apply puts your app on the platform, once you have read what it will do. The others keep versions of your app in git, rename or delete it, and forget this conversation. Deboard hands you your app with all of its data, whenever you want to take it elsewhere. Tour brings this introduction back at any time.",
      ),
    },
  ];
}
