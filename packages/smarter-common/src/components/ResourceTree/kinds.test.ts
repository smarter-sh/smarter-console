import { describe, expect, it } from "vitest";

import { DOCS, kindInfo } from "./kinds";

describe("kindInfo", () => {
  it("presents the plugins alike", () => {
    expect(kindInfo("SqlPlugin")).toEqual(kindInfo("ApiPlugin"));
    expect(kindInfo("SqlPlugin").docsUrl).toBe(`${DOCS}/smarter-resources/smarter-llmtool.html`);
  });

  it("presents an api key alike under its kind's current and deprecated names", () => {
    expect(kindInfo("AuthToken")).toEqual(kindInfo("SmarterAuthToken"));
    expect(kindInfo("AuthToken").docsUrl).toBe(`${DOCS}/smarter-resources/smarter-authtoken.html`);
  });

  it("links each kind to its documentation", () => {
    const kinds = [
      "LLMClient",
      "Provider",
      "MCPClient",
      "Extension",
      "Guardrail",
      "ApiConnection",
      "SqlConnection",
      "Secret",
      "AuthToken",
      "SmarterAuthToken",
      "CustomDomain",
      "LLMHost",
      "LLMHostCompute",
      "Orchestrator",
      "Proxy",
      "Vectorstore",
      "Vectorsearch",
      "Budget",
      "Interview",
      "Catalog",
      "Database",
      "MariaDB database",
      "FileStore",
      "S3 folder",
      "DNS record",
      "TLS certificate",
      "Kubernetes ingress",
      "App",
    ];
    for (const kind of kinds) {
      const info = kindInfo(kind);
      expect(info.docsUrl.startsWith(DOCS)).toBe(true);
      expect(info.role).not.toBe("");
    }
    expect(kindInfo("Secret").tone).toBe("danger");
  });

  it("presents a kind that it doesn't know", () => {
    expect(kindInfo("Gadget")).toEqual({
      tone: "secondary",
      role: "A SAM resource",
      docsUrl: `${DOCS}/smarter-framework/smarter-manifests.html`,
    });
  });
});
