import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { makeObject, sessionContext } from "@/mocks/fixtures";
import { CUSTOM_DOMAIN_URL, customDomainChoices, customDomainHandlers } from "@/mocks/handlers";
import { server } from "@test/server";

import CustomDomain from "@/components/CustomDomain/Component";
import { customDomainUrl } from "@/components/CustomDomain/api";

function renderCustomDomain(customDomain: number | null = null, onRequery = () => {}) {
  const proxy = makeObject(1, { customDomain });
  return render(<CustomDomain sessionContext={sessionContext} proxy={proxy} onRequery={onRequery} />);
}

describe("CustomDomain", () => {
  it("is the url of the Proxy's custom domain api", () => {
    expect(customDomainUrl(12)).toBe("/api/web/proxy/custom-domain/12/");
  });

  it("offers the account's domains, and saves the chosen one", async () => {
    const bodies: unknown[] = [];
    server.use(...customDomainHandlers());
    server.use(
      http.post(CUSTOM_DOMAIN_URL, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(makeObject(1, { customDomain: 7 }));
      }),
    );
    const onRequery = vi.fn();
    renderCustomDomain(null, onRequery);
    const select = await screen.findByLabelText("Custom domain");
    expect(select).toHaveValue("");
    expect(screen.getByRole("option", { name: "llm_example (llm.example.com)" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "beta_example (beta.example.com, not verified)" })).toBeInTheDocument();
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();

    await userEvent.selectOptions(select, "llm_example");
    await userEvent.click(save);
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(bodies).toEqual([{ customDomain: "llm_example" }]);
    expect(onRequery).toHaveBeenCalledOnce();
    expect(select).toHaveValue("llm_example");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("removes the domain, and notes one that isn't verified", async () => {
    server.use(...customDomainHandlers());
    renderCustomDomain(8);
    const select = await screen.findByLabelText("Custom domain");
    expect(select).toHaveValue("beta_example");
    expect(screen.getByText(/once this domain is verified/)).toBeInTheDocument();
    await userEvent.selectOptions(select, "");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(select).toHaveValue("");
  });

  it("shows the server's refusal", async () => {
    server.use(...customDomainHandlers());
    server.use(
      http.post(CUSTOM_DOMAIN_URL, () =>
        HttpResponse.json({ error: "taken.llm.example.com is already the custom host." }, { status: 400 }),
      ),
    );
    renderCustomDomain();
    await userEvent.selectOptions(await screen.findByLabelText("Custom domain"), "llm_example");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("taken.llm.example.com is already the custom host.")).toBeInTheDocument();
  });

  it("says to clone a Proxy that isn't the user's", async () => {
    server.use(...customDomainHandlers({ ...customDomainChoices, canChange: false }));
    renderCustomDomain(7);
    expect(await screen.findByText("llm_example (llm.example.com)")).toBeInTheDocument();
    expect(screen.getByText(/clone it to give it a custom domain/)).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("links to the Custom Domains page when the account has none", async () => {
    server.use(...customDomainHandlers({ canChange: true, customDomains: [] }));
    renderCustomDomain();
    const link = await screen.findByRole("link", { name: "Add a custom domain" });
    expect(link).toHaveAttribute("href", "/customdomain/");
  });

  it("shows an error loading the choices", async () => {
    server.use(
      http.get(CUSTOM_DOMAIN_URL, () => HttpResponse.json({ error: "Database unavailable" }, { status: 500 })),
    );
    renderCustomDomain();
    expect(await screen.findByText("Database unavailable")).toBeInTheDocument();
  });
});
