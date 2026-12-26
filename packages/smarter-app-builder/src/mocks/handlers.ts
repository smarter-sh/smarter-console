/**
 * MSW request handlers for the Django api that this package calls, and its chat's. Stories and tests use them to answer
 * its requests. See storybook/preview.ts and test/server.ts in the workspace.
 */
import { http, HttpResponse } from "msw";

import type { AppProjectDetail, AppProjectRow } from "../contract.gen";
import { PROJECTS_API_URL } from "../lib/api";

import {
  applyResult,
  architecture,
  CHAT_API_URL,
  chatConfig,
  detail,
  fileContents,
  gitResult,
  newProject,
  noDeboard,
  projectRow,
  readyDeboard,
} from "./fixtures";

/** The url of a project's page, whatever the project. */
export const DETAIL_URL = `${PROJECTS_API_URL}:id/`;

/** The api answers, for these projects and this page. */
export function handlers(projects: AppProjectRow[] = [projectRow], page: AppProjectDetail = detail) {
  return [
    http.post(`*${CHAT_API_URL}config/`, () => HttpResponse.json({ data: chatConfig, api: "smarter.sh/v1" })),
    http.post(PROJECTS_API_URL, () => HttpResponse.json({ objects: projects })),
    // before DETAIL_URL, which matches it too.
    http.post(`${PROJECTS_API_URL}create/`, () => HttpResponse.json(newProject, { status: 201 })),
    http.post(DETAIL_URL, () => HttpResponse.json(page)),
    http.post(`${DETAIL_URL}rename/`, async ({ request }) => {
      const { name } = (await request.json()) as { name: string };
      return HttpResponse.json({ ...page.project, name });
    }),
    // no stream: the page reads the project every few seconds instead.
    http.get(`${DETAIL_URL}events/`, () => new HttpResponse(null, { status: 204 })),
    http.post(`${DETAIL_URL}file/`, async ({ request }) => {
      const { path } = (await request.json()) as { path: string };
      const content = fileContents[path];
      if (content === undefined) return HttpResponse.json({ error: "This file doesn't exist." }, { status: 404 });
      return HttpResponse.json({ path, content });
    }),
    http.post(`${DETAIL_URL}architecture/`, () => HttpResponse.json(architecture)),
    http.post(`${DETAIL_URL}secrets/save/`, async ({ request }) => {
      const { name } = (await request.json()) as { name: string };
      return HttpResponse.json({ name, description: "", isSaved: true });
    }),
    http.post(`${DETAIL_URL}apply/`, async ({ request }) => {
      const { manifests } = (await request.json()) as { manifests: string[] };
      return HttpResponse.json(applyResult(manifests, page));
    }),
    http.post(`${DETAIL_URL}git/`, () => HttpResponse.json(gitResult)),
    http.post(`${DETAIL_URL}deboard/`, () => HttpResponse.json(noDeboard)),
    http.post(`${DETAIL_URL}deboard/prepare/`, () => HttpResponse.json(readyDeboard, { status: 202 })),
    http.post(`${DETAIL_URL}deboard/download/`, () =>
      HttpResponse.json({ url: "https://storage.example.com/app.zip" }),
    ),
    http.post(`${DETAIL_URL}deboard/remove/`, () => {
      const results = page.manifests.map(({ path, kind, name }) => ({
        path,
        kind,
        name,
        status: "deleted",
        message: "",
      }));
      return HttpResponse.json({ results });
    }),
    http.post(`${DETAIL_URL}forget/`, () => HttpResponse.json(page.project)),
    http.post(`${DETAIL_URL}delete/`, ({ params }) => HttpResponse.json({ id: String(params.id) })),
  ];
}

const refusal = () => HttpResponse.json({ error: "App Builder is not available." }, { status: 503 });

/** Every request fails. */
export const errorHandlers = [
  http.post(PROJECTS_API_URL, refusal),
  http.post(`${PROJECTS_API_URL}create/`, refusal),
  http.post(DETAIL_URL, refusal),
];

/** The rename and the delete fail. */
export const actionErrorHandlers = [
  http.post(`${DETAIL_URL}rename/`, refusal),
  http.post(`${DETAIL_URL}apply/`, refusal),
  http.post(`${DETAIL_URL}git/`, refusal),
  http.post(`${DETAIL_URL}deboard/`, refusal),
  http.post(`${DETAIL_URL}forget/`, refusal),
  http.post(`${DETAIL_URL}secrets/save/`, refusal),
  http.post(`${DETAIL_URL}delete/`, refusal),
];
