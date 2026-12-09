/******************************************************************************
 * Prompt templates for the Prompt component. The templates live in
 * templates.json, each as an OpenAI chat completion without its model, and
 * getPromptTemplate writes one in the native shape of the selected path's api
 * family (see apiFamilies.ts in @smarter/common). Add new templates to
 * templates.json.
 *****************************************************************************/
import { type ApiFamily, type RequestTarget, type TemplateBody, nativeRequest } from "@smarter/common";
import templates from "./templates.json";

export interface PromptTemplate {
  id: number;
  name: string;
  body: TemplateBody;
}

export const promptTemplates: PromptTemplate[] = templates;

/**
 * A template's request, as JSON text, for an api family, or an empty request for a path of no family.
 *
 * :param templateId: The template's id; an unknown id is the first template.
 * :param family: The path's api family, or null.
 * :param target: Where the request goes: its model and upstream.
 * :returns: The request body, formatted, or "".
 */
export default function getPromptTemplate(templateId: number, family: ApiFamily | null, target: RequestTarget) {
  if (!family) {
    return "";
  }
  const template = promptTemplates.find((t) => t.id === templateId) ?? promptTemplates[0];
  const request = nativeRequest(family, template.body, target);
  return JSON.stringify(request, null, 2);
}
