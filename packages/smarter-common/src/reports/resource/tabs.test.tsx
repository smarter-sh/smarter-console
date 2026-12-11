import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { server } from "@test/server";

import { sessionContext } from "../../mocks/example";
import { resourceReportHandlers } from "../../mocks/resourceReports";

import { resourceReportTabs } from "./tabs";

describe("resourceReportTabs", () => {
  it("gives Reports and History, each of the resource named by its id in the urls", async () => {
    server.use(...resourceReportHandlers("extension"));
    const tabs = resourceReportTabs<{ slug: string }>("extension", (extension) => extension.slug);
    expect(tabs.map((tab) => [tab.key, tab.label, tab.icon])).toEqual([
      ["reports", "Reports", "graph-up"],
      ["history", "History", "time"],
    ]);
    const [Reports, History] = tabs.map((tab) => tab.View);
    const object = { slug: "weather" };
    const { unmount } = render(<Reports sessionContext={sessionContext} object={object} onRequery={() => {}} />);
    expect(await screen.findByRole("button", { name: /^Usage by period/ })).toBeInTheDocument();
    unmount();
    render(<History sessionContext={sessionContext} object={object} onRequery={() => {}} />);
    expect(await screen.findByRole("table")).toBeInTheDocument();
  });
});
