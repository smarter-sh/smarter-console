/**
 * Type definitions of the Interview list: an Interview, as the Interview list api returns it, and the props of the
 * list's components.
 */
import type { SessionContext, Sorting, Annotations, Tags, UserProfile, Filtering } from "@smarter/common";

/** What an Interview collects, and what it does with the answers. */
export type InterviewMode =
  "survey" | "quiz" | "order" | "booking" | "application" | "triage" | "attestation" | "poll" | "checklist";

/** One step of an Interview, as its manifest declares it. The list shows only its name, type and prompt. */
export type InterviewStep = {
  name: string;
  type: string;
  prompt: string;
  [key: string]: unknown;
};

export type Interview = {
  id: number;
  hashedId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  userProfile: UserProfile;
  description: string;
  version: string;
  tags: Tags;
  annotations: Annotations;
  manifestUrl: string;
  /** The url of the Interview's detail: its manifest, what it uses, and what uses it. See ResourceDetail. */
  detailUrl: string | null;
  canDelete: boolean; // false if an LLMClient uses it, or you may not delete it
  ready: boolean;
  rfc1034CompliantName: string | null;

  mode: InterviewMode;
  /** The step that a run starts at, or empty for the first. */
  start: string;
  stepCount: number;
  steps: InterviewStep[];
  quiz: Record<string, unknown> | null;
  order: Record<string, unknown> | null;
  poll: Record<string, unknown> | null;
  submit: { tool?: string } | null;
};

export interface InterviewDetailViewProps {
  sessionContext: SessionContext;
  object: Interview;
  onRequery: () => void;
  filtering?: Filtering;
}

export interface InterviewListViewProps {
  isLoading: boolean;
  ghostRows: number;
  sessionContext: SessionContext;
  objects: Interview[];
  onRequery: () => void;
  sorting?: Sorting;
}
