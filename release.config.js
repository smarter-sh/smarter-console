/**
 * semantic-release: each release of the console, from the conventional commits since the last one.
 *
 * A release builds the console and the deployed LLMClient page into dist/react/, adds the console's translatable
 * messages, dist/i18n/messages.js, packs the two folders as smarter-console-<version>.tar.gz, and attaches it to the
 * GitHub release. The backend's makemessages reads messages.js into its djangojs catalogs. The smarter repository pins a version,
 * and its Docker build unpacks that release's tarball into the backend's static folder. The console's own
 * package.json carries the version, which it sends to the backend as X-Smarter-ClientVersion.
 *
 * .github/workflows/release.yml runs it after the Tests workflow passes on main, alpha or beta.
 *
 * Only main commits release files. On every branch, the exec plugin writes the release's version into the console's
 * package.json and builds and packs the tarball. On main, semantic-release also updates CHANGELOG.md, and commits it
 * with package.json and package-lock.json before it tags. A prerelease from alpha or beta commits nothing: it tags the
 * pushed commit as it is, and its tarball is built with the prerelease's version all the same. If both branches
 * committed these files, each release on main and each prerelease on alpha would change the same lines, and every
 * pull request from alpha to main would conflict on them. After a release, the workflow merges main back into alpha
 * and beta, which can't conflict either: they never change those files.
 */
import { execSync } from "node:child_process";

const RELEASE_BRANCH = "main";

/**
 * The branch being released. release.yml runs on workflow_run, whose GITHUB_REF_NAME is the default branch, not the
 * branch that Tests passed on, so it sets RELEASE_BRANCH to that branch. Otherwise (a local dry run) the checkout's
 * branch, which release.yml also checks out.
 */
function currentBranch() {
  if (process.env.RELEASE_BRANCH) {
    return process.env.RELEASE_BRANCH;
  }
  return execSync("git rev-parse --abbrev-ref HEAD").toString().trim();
}

const commitsReleaseFiles = currentBranch() === RELEASE_BRANCH;

const changelog = [
  "@semantic-release/changelog",
  {
    changelogFile: "CHANGELOG.md",
    changelogTitle:
      "# Change Log\n\nAll notable changes to this project will be documented in this file.\n\nThe format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).\n",
  },
];
const commit = [
  "@semantic-release/git",
  {
    assets: ["CHANGELOG.md", "packages/smarter-console/package.json", "package-lock.json"],
    // No CI skip tag: GitHub would then run no Tests for a pull request whose head this commit is.
    message: "chore(release): ${nextRelease.version}\n\n${nextRelease.notes}",
  },
];

export default {
  branches: [RELEASE_BRANCH, { name: "beta", prerelease: true }, { name: "alpha", prerelease: true }],
  plugins: [
    [
      "@semantic-release/commit-analyzer",
      {
        preset: "conventionalcommits",
        releaseRules: [
          // Smarter stays on version 1: a commit marked as a breaking change makes a minor release.
          { breaking: true, release: "minor" },
          { type: "docs", release: false },
          { type: "test", release: false },
          { type: "style", release: false },
          { type: "refactor", release: false },
        ],
        parserOpts: {
          noteKeywords: ["BREAKING CHANGE", "BREAKING CHANGES"],
        },
      },
    ],
    [
      "@semantic-release/release-notes-generator",
      {
        preset: "conventionalcommits",
        presetConfig: {
          types: [
            { type: "feat", section: "Features", hidden: false },
            { type: "fix", section: "Bug Fixes", hidden: false },
            { type: "refactor", section: "Refactoring", hidden: false },
            { type: "perf", section: "Performance", hidden: false },
          ],
        },
      },
    ],
    ...(commitsReleaseFiles ? [changelog] : []),
    [
      // the release's version in the console's package.json, then the production builds and the messages, packed.
      "@semantic-release/exec",
      {
        prepareCmd: [
          "npm version ${nextRelease.version} --no-git-tag-version --workspace=@smarter/console",
          "NODE_ENV=production npm run build",
          "mkdir -p dist/i18n release",
          "cp i18n/messages.js dist/i18n/messages.js",
          "tar -czf release/smarter-console-${nextRelease.version}.tar.gz -C dist react i18n",
        ].join(" && "),
      },
    ],
    [
      "@semantic-release/github",
      {
        // No comments or labels on the issues and pull requests that released commits mention: the history imported
        // from the smarter repository mentions that repository's numbers, which don't exist here, and the first
        // release failed in its success step on #923.
        successComment: false,
        releasedLabels: false,
        assets: [
          {
            path: "release/smarter-console-*.tar.gz",
            label: "The web console's build: react/@smarter/<package>/, for the backend's static folder",
          },
        ],
      },
    ],
    ...(commitsReleaseFiles ? [commit] : []),
  ],
};
