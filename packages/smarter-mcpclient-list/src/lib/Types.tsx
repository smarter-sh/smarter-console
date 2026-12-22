/**
 * Central type definitions for the MCPClient List React application.
 *
 * This module exports TypeScript types and interfaces used throughout the DetailView,
 * mcpclient, and API response layers. It provides strong typing for user, mcpclient,
 * mcpclient, API response, and session context data structures.
 *
 * Exports:
 *   - TabKey: Type for tab keys ("owned" | "shared").
 *   - MCPClient: Type for mcpclient objects.
 *   - SessionContext: Type for session and authentication context.
 *
 * Usage:
 *   Import these types to ensure type safety and consistency across components and API calls.
 */
import type { SessionContext, Sorting, Annotations, Tags, UserProfile, Filtering } from "@smarter/common";

// ----------------------------------------------------------------------------
// MCPClient Definition
// ----------------------------------------------------------------------------
export type MCPTransport = "stdio" | "sse" | "http";

export type MCPAuthType = "none" | "api_key" | "oauth2" | "bearer_token";

export type MCPConnectionStatus = "unconfigured" | "connected" | "disconnected" | "error";

/** An oauth2 MCPClient's OAuth settings, from its manifest's spec.config.oauth. */
export type MCPClientOAuthConfig = {
  scope: string | null;
  clientId: string | null;
  /** The name of the Secret that holds clientId's client secret. */
  clientSecret: string | null;
};

/** What Smarter learned when it authorized an oauth2 MCPClient: its authorization server. Never a token. */
export type MCPClientOAuthServer = {
  resource: string;
  issuer: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  scope: string | null;
  clientId: string;
  clientSecret: string | null;
  tokenEndpointAuthMethod: string;
  issParameterSupported: boolean;
};

/** An MCPClient's oauth field: server is null until Smarter authorizes it. */
export type MCPClientOAuth = {
  config: MCPClientOAuthConfig;
  server: MCPClientOAuthServer | null;
};

export type MCPClient = {
  id: number;
  hashedId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  userProfile: UserProfile;
  status: MCPConnectionStatus;
  description: string;
  version: string;
  tags: Tags;
  annotations: Annotations;
  manifestUrl: string;
  /** The url of the 's detail: its manifest, what it uses, and what uses it. See ResourceDetail. */
  detailUrl: string | null;
  canDelete: boolean; // false if other resources depend on it, or you may not delete it
  ready: boolean;
  rfc1034CompliantName: string | null;

  // --- connection ---
  transport: MCPTransport;
  endpointUrl: string | null;
  command: string;
  headers: Record<string, string> | null;
  timeout: number; // seconds

  // --- auth ---
  authType: MCPAuthType;
  credentials: string; // Secret name/slug reference
  apiKeyHeader: string;
  oauth: MCPClientOAuth;
  /** For an oauth2 MCPClient, the page that authorizes it at its MCP server's authorization server. */
  authorizeUrl: string | null;

  // --- capability scope ---
  allowedTools: string[];
  allowedResources: string[];
  includeInstructions: boolean;
  cacheTtl: number; // seconds
  /** Whether the LLM is offered only approved tool definitions. See MCPToolPin. */
  pinTools: boolean;
  /** Whether the next catalog that Smarter reads is approved without a decision, e.g. after a connection change. */
  trustNextCatalog: boolean;

  // --- lifecycle ---
  isActive: boolean;
  priority: number;

  // --- versioning / provenance ---
  protocolVersion: string;
  serverName: string | null;
  serverVersion: string | null;
  tools: string[] | null;
  lastConnectedAt: string | null;
  lastError: string | null;
};

// ----------------------------------------------------------------------------
// Pinned tool definitions: smarter.apps.backoffice.mcpclient.contract.models.MCPClientApiPin(s)
// ----------------------------------------------------------------------------
export type MCPToolPinKind = "tool" | "instructions";

export type MCPToolPinState = "approved" | "pending" | "rejected";

/** What an MCP server said about a tool, or its instructions, as the LLM would read it. */
export type MCPToolDefinition = Record<string, unknown>;

/** One definition of a tool, or of the server's instructions, and whether the LLM may be offered it. */
export type MCPToolPin = {
  id: number;
  kind: MCPToolPinKind;
  /** The tool's name. Empty for the instructions. */
  name: string;
  fingerprint: string;
  definition: MCPToolDefinition;
  /** The newest other approved definition of the same tool or instructions, to compare with. */
  previousDefinition: MCPToolDefinition | null;
  state: MCPToolPinState;
  /** Who approved or rejected it, or null if it was approved on first sight. */
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string | null;
};

/** An MCPClient's pins, newest first. */
export type MCPToolPins = {
  name: string;
  pinTools: boolean;
  /** How many of the MCPClient's definitions await a decision. */
  pending: number;
  pins: MCPToolPin[];
};

export type MCPToolPinDecision = "approve" | "reject";

// ----------------------------------------------------------------------------
// Component Props Interfaces
// ----------------------------------------------------------------------------
export interface MCPClientDetailViewProps {
  sessionContext: SessionContext;
  object: MCPClient;
  onRequery: () => void;
  filtering?: Filtering;
}

export interface MCPClientListViewProps {
  isLoading: boolean;
  ghostRows: number;
  sessionContext: SessionContext;
  objects: MCPClient[];
  onRequery: () => void;
  sorting?: Sorting;
}
