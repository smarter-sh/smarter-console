import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { makeObject, sessionContext } from "@/mocks/fixtures";
import type { Proxy } from "@/lib/Types";

import Example from "@/components/Example/Component";

function renderExample(proxy: Proxy) {
  return render(<Example sessionContext={sessionContext} object={proxy} onRequery={() => {}} />);
}

describe("Example", () => {
  it("shows the curl command of the first path, and of the chosen one", async () => {
    renderExample(makeObject(1, { allowedPaths: ["chat/completions", "models"] }));
    const command = screen.getByLabelText("curl command");
    expect(command).toHaveTextContent("/api/v1/proxy/example-1/chat/completions");
    expect(command).toHaveTextContent('"model": "gpt-5-mini"');
    expect(screen.getByText(/The model is the Provider's default, gpt-5-mini/)).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Path"), "models");
    expect(command).toHaveTextContent("/api/v1/proxy/example-1/models");
    expect(command).not.toHaveTextContent("Content-Type");
  });

  it("copies the command", async () => {
    const user = userEvent.setup();
    renderExample(makeObject(1, { allowedPaths: ["models"] }));
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(await navigator.clipboard.readText()).toContain("/api/v1/proxy/example-1/models");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  });

  it("says when there is no example", () => {
    renderExample(makeObject(1, { allowedPaths: ["models/*"] }));
    expect(screen.getByText(/allows only path patterns/)).toBeInTheDocument();
  });

  it("says when the proxy endpoints are disabled", () => {
    renderExample(makeObject(1, { url: "" }));
    expect(screen.getByText(/The proxy endpoints are disabled/)).toBeInTheDocument();
  });
});
