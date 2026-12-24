/**
 * The console's routes.
 *
 * Pages move here from Django one at a time (ADR-035, docs/spa-migration.md): each gets a route below, and
 * Django serves the console's index.html at the same path.
 */
import { Navigate, type RouteObject } from "react-router";

import { ActivatePage } from "@/routes/ActivatePage";
import { AlreadyAssociatedPage } from "@/routes/AlreadyAssociatedPage";
import { DoodlePage } from "@/routes/DoodlePage";
import { InactivePage } from "@/routes/InactivePage";
import { Layout } from "@/routes/Layout";
import { LoginPage } from "@/routes/LoginPage";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { PasswordResetPage } from "@/routes/PasswordResetPage";
import { PasswordResetRequestPage } from "@/routes/PasswordResetRequestPage";
import { RegisterPage } from "@/routes/RegisterPage";
import { RequireAuth } from "@/routes/RequireAuth";
import { RouteError } from "@/routes/RouteError";
import {
  ACCOUNT_PATH,
  ADD_ACCOUNTS_PATH,
  ADD_USERS_PATH,
  APP_BUILDER_PATH,
  APPROVALS_PATH,
  CLI_ACTIVITY_PATH,
  DASHBOARD_PATH,
  DOODLES_PATH,
  EXTENSIONS_PATH,
  INACTIVE_PATH,
  LOGIN_PATH,
  REPORTS_PATH,
  USERS_PATH,
} from "@/lib/const";
import { DOCS_PATH, MANIFESTS_PATH } from "@/lib/docs";
import { LIST_PAGES, type ListPage as ListPageConfig } from "@/lib/lists";
import { MANIFEST_PAGES, type ManifestPage as ManifestPageConfig } from "@/lib/manifestPages";
import { DROPZONE_PATH, PASSTHROUGH_PATH, TERMINAL_PATH } from "@/lib/tools";
import { WORKBENCH_PATH } from "@/lib/workbench";

/** A list's route: its package loads in a chunk of its own, when the list is first opened. */
function listRoute(page: ListPageConfig): RouteObject {
  return {
    path: page.path,
    lazy: async () => {
      const [{ ListPage }, List] = await Promise.all([import("@/routes/ListPage"), page.load()]);
      return { Component: () => <ListPage page={page} List={List} /> };
    },
  };
}

/** A manifest page's route: the manifest editor loads in a chunk of its own, when a manifest is first opened. */
function manifestRoute(page: ManifestPageConfig): RouteObject {
  return {
    path: page.path,
    lazy: async () => {
      const { ManifestPage } = await import("@/routes/ManifestPage");
      return { Component: () => <ManifestPage page={page} /> };
    },
  };
}

/**
 * The routes inside a frame, with the error page inside it: a page that fails shows the error page, while the frame's
 * sidebar and header still work.
 */
function framed(children: RouteObject[]): RouteObject[] {
  return [{ errorElement: <RouteError />, children }];
}

/** The console's routes, inside one that shows the error page of any that fails, e.g. a frame. */
const consoleRoutes: RouteObject[] = [
  // the pages of a visitor who isn't signed in.
  { path: LOGIN_PATH, element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/password-reset-request", element: <PasswordResetRequestPage /> },
  // the path of the links in password reset emails, which Django served before the console did.
  { path: "/password-reset-link/:uidb64/:token", element: <PasswordResetPage /> },
  // the path of the links in activation emails.
  { path: "/account/activate/:uidb64/:token", element: <ActivatePage /> },
  // the social sign-in pipeline redirects to these two.
  { path: INACTIVE_PATH, element: <InactivePage /> },
  { path: "/account/already-associated", element: <AlreadyAssociatedPage /> },
  // a doodle of the sign-in page, which the dashboard's Newest Doodles link to. Doodles are public.
  { path: `${DOODLES_PATH}/:date/:region`, element: <DoodlePage /> },
  // the docs pages, which are public, in their own frame, and in a chunk of their own.
  {
    path: DOCS_PATH,
    lazy: async () => ({ Component: (await import("@/routes/DocsLayout")).DocsLayout }),
    children: framed([
      { index: true, element: <Navigate to={MANIFESTS_PATH} replace /> },
      {
        path: "manifests",
        lazy: async () => ({ Component: (await import("@/routes/DocsPages")).ManifestsPage }),
      },
      {
        path: "json-schemas",
        lazy: async () => ({ Component: (await import("@/routes/DocsPages")).JsonSchemasPage }),
      },
      {
        path: "manifest/:kind",
        lazy: async () => ({ Component: (await import("@/routes/DocsPages")).KindManifestPage }),
      },
      {
        path: "json-schema/:kind",
        lazy: async () => ({ Component: (await import("@/routes/DocsPages")).KindJsonSchemaPage }),
      },
      {
        path: "openapi",
        lazy: async () => ({ Component: (await import("@/routes/OpenApiPage")).OpenApiPage }),
      },
      { path: "*", element: <NotFoundPage /> },
    ]),
  },
  {
    path: "/",
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: framed([
      // the dashboard is the console's home.
      { index: true, element: <Navigate to={DASHBOARD_PATH} replace /> },
      {
        path: DASHBOARD_PATH,
        // the dashboard and its widgets load in a chunk of their own, which the sign-in pages don't need.
        lazy: async () => ({ Component: (await import("@/routes/DashboardPage")).DashboardPage }),
      },
      // the CLI Activity page, with its reports' charts, in a chunk of its own.
      {
        path: CLI_ACTIVITY_PATH,
        lazy: async () => ({ Component: (await import("@/routes/CliActivityPage")).CliActivityPage }),
      },
      // the Reports page, with every kind's reports, in a chunk of its own.
      {
        path: REPORTS_PATH,
        lazy: async () => ({ Component: (await import("@/routes/ReportsPage")).ReportsPage }),
      },
      // the Account and Users pages, and those that add accounts and users, for staff and superusers, each in a chunk
      // of its own.
      {
        path: ACCOUNT_PATH,
        lazy: async () => ({ Component: (await import("@/routes/AccountPage")).AccountPage }),
      },
      {
        path: USERS_PATH,
        lazy: async () => ({ Component: (await import("@/routes/UsersPage")).UsersPage }),
      },
      {
        path: ADD_ACCOUNTS_PATH,
        lazy: async () => ({ Component: (await import("@/routes/AddAccountsPage")).AddAccountsPage }),
      },
      {
        path: ADD_USERS_PATH,
        lazy: async () => ({ Component: (await import("@/routes/AddUsersPage")).AddUsersPage }),
      },
      // the Approvals page, of the tool calls that wait for an approver, in a chunk of its own.
      {
        path: APPROVALS_PATH,
        lazy: async () => ({ Component: (await import("@/routes/ApprovalsPage")).ApprovalsPage }),
      },
      // App Builder: the user's projects, and one project's page, with Smarter Chat, in a chunk of their own.
      {
        path: APP_BUILDER_PATH,
        lazy: async () => ({ Component: (await import("@/routes/AppBuilderPages")).AppBuilderPage }),
      },
      {
        path: `${APP_BUILDER_PATH}/:id`,
        lazy: async () => ({ Component: (await import("@/routes/AppBuilderPages")).AppBuilderProjectPage }),
      },
      ...LIST_PAGES.map(listRoute),
      ...MANIFEST_PAGES.map(manifestRoute),
      // the tool pages, each in a chunk of its own.
      {
        path: DROPZONE_PATH,
        lazy: async () => ({ Component: (await import("@/routes/ToolPages")).ApplyManifestPage }),
      },
      {
        path: PASSTHROUGH_PATH,
        lazy: async () => ({ Component: (await import("@/routes/ToolPages")).PassthroughPage }),
      },
      {
        path: TERMINAL_PATH,
        lazy: async () => ({ Component: (await import("@/routes/ToolPages")).TerminalPage }),
      },
      // the Extensions console, and an extension's page, in a chunk of their own.
      {
        path: EXTENSIONS_PATH,
        lazy: async () => ({ Component: (await import("@/routes/ExtensionsPage")).ExtensionsPage }),
      },
      {
        path: `${EXTENSIONS_PATH}/:slug`,
        lazy: async () => ({ Component: (await import("@/routes/ExtensionsPage")).ExtensionsPage }),
      },
      // the Prompt Engineer's Workbench, with Smarter Chat and the Console's editor, in a chunk of its own.
      {
        path: WORKBENCH_PATH,
        lazy: async () => ({ Component: (await import("@/routes/WorkbenchPage")).WorkbenchPage }),
      },
      { path: "*", element: <NotFoundPage /> },
    ]),
  },
];

/**
 * The console's routes. A page that fails, or whose code can't load, shows RouteError: inside its frame, or, for a
 * frame or a sign-in page that fails, on its own.
 */
export const routes: RouteObject[] = [{ errorElement: <RouteError />, children: consoleRoutes }];
