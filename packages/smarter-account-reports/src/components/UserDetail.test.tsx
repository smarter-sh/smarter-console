import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { makeUserDetail, sessionContext } from "@/mocks/fixtures";
import { DETAIL_URL, detailHandlers, errorHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import { UserDetail } from "./UserDetail";

vi.mock("recharts", async (importOriginal) => (await import("@test/recharts")).withFixedSize(await importOriginal()));

describe("UserDetail", () => {
  it("shows who the user is, their lifetime usage, their months and their resources", async () => {
    server.use(...detailHandlers());
    render(<UserDetail sessionContext={sessionContext} userProfileId={7} />);
    expect(await screen.findByRole("heading", { name: "ada" })).toBeInTheDocument();
    const report = screen.getByRole("article", { name: "ada" });
    expect(within(report).getByRole("button", { name: "Print" })).toBeInTheDocument();
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("Acme University (1234-5678-0001)")).toBeInTheDocument();
    expect(screen.getByText("Member")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Lifetime requests" })).toHaveTextContent("10");
    expect(screen.getByRole("heading", { name: "Usage by month" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Resources owned" })).toBeInTheDocument();
    expect(screen.getByText("course_helper")).toBeInTheDocument();
    expect(screen.getByText("3 resources")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Back/ })).not.toBeInTheDocument();
  });

  it("asks for another range", async () => {
    const ranges: string[] = [];
    server.use(
      http.get(DETAIL_URL, ({ request }) => {
        ranges.push(new URL(request.url).search);
        return HttpResponse.json(makeUserDetail());
      }),
    );
    const user = userEvent.setup();
    render(<UserDetail sessionContext={sessionContext} userProfileId={7} />);
    await screen.findByRole("heading", { name: "ada" });
    await user.type(screen.getByLabelText("From"), "2026-01-01");
    await user.type(screen.getByLabelText("To"), "2026-03-31");
    await vi.waitFor(() => expect(ranges).toContain("?start=2026-01-01&end=2026-03-31"));
  });

  it("shows an administrator who never signed in, and goes back", async () => {
    server.use(
      ...detailHandlers(makeUserDetail({ isAccountAdmin: true, isActive: false, lastLogin: null, fullName: "" })),
    );
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<UserDetail sessionContext={sessionContext} userProfileId={7} onBack={onBack} />);
    expect(await screen.findByText("Administrator")).toBeInTheDocument();
    expect(screen.getByText("Never")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back to the users/ }));
    expect(onBack).toHaveBeenCalled();
  });

  it("shows the api's error", async () => {
    server.use(...errorHandlers);
    render(<UserDetail sessionContext={sessionContext} userProfileId={7} />);
    expect(await screen.findByText("User 7 not found.")).toBeInTheDocument();
  });
});
