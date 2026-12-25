import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";
import { fn } from "storybook/test";

import type { AppDeboard } from "../contract.gen";
import { connectedFolder, detail, noDeboard, readyDeboard, sessionContext } from "../mocks/fixtures";
import { DETAIL_URL, handlers } from "../mocks/handlers";
import { DeboardDialog } from "./DeboardDialog";
import "../styles.css";

/** The way out of Smarter: GitHub, one download, and then removing the app. */
const meta = {
  title: "App Builder/Deboard",
  component: DeboardDialog,
  args: { sessionContext, detail, onClose: fn(), onConnect: fn() },
  parameters: { msw: { handlers: handlers() } },
} satisfies Meta<typeof DeboardDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The api answers with this download. */
function withDeboard(deboard: AppDeboard) {
  const answer = http.post(`${DETAIL_URL}deboard/`, () => HttpResponse.json(deboard));
  return { msw: { handlers: [answer, ...handlers()] } };
}

/** Before anything was prepared, with no folder connected. */
export const Default: Story = {};

/** A worker copies the databases. */
export const Preparing: Story = {
  args: { detail: { ...detail, folder: connectedFolder } },
  parameters: withDeboard({ ...noDeboard, status: "running", step: "databases" }),
};

/** The download is ready, and the platform has something that the files don't. */
export const Ready: Story = { parameters: withDeboard(readyDeboard) };

/** The app was downloaded, so it may be removed. */
export const Downloaded: Story = {
  parameters: withDeboard({ ...readyDeboard, differences: [], isDownloaded: true }),
};

/** The download could not be made. */
export const Failed: Story = { parameters: withDeboard({ ...noDeboard, status: "failed" }) };
