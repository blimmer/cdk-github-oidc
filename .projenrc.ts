import { ProjenStruct, Struct } from "@mrgrain/jsii-struct-builder";
import { awscdk, JsonPatch, ReleasableCommits } from "projen";
import { GithubCredentials, PullRequestLintTrigger } from "projen/lib/github";
import { NodePackageManager, NpmAccess, ProseWrap, UpgradeDependenciesSchedule } from "projen/lib/javascript";

const project = new awscdk.AwsCdkConstructLibrary({
  author: "Ben Limmer",
  authorAddress: "hello@benlimmer.com",
  cdkVersion: "2.73.0", // Released in April 2023
  defaultReleaseBranch: "main",
  name: "@blimmer/cdk-github-oidc",
  repositoryUrl: "https://github.com/blimmer/cdk-github-oidc.git",
  description: "AWS CDK construct to create OIDC roles for CircleCI jobs",
  keywords: ["cdk", "aws-cdk", "awscdk", "aws", "iam", "github", "github-actions", "oidc", "openid-connect"],
  majorVersion: 1,

  packageManager: NodePackageManager.PNPM,
  workflowNodeVersion: "24",
  workflowPackageCache: true,

  githubOptions: {
    projenCredentials: GithubCredentials.fromApp(),
    pullRequestLintOptions: { trigger: PullRequestLintTrigger.PULL_REQUEST },
  },

  autoApproveUpgrades: true,
  autoApproveOptions: {
    allowedUsernames: ["projen-automation-app[bot]"],
    secret: "AUTO_APPROVE_GITHUB_TOKEN", // if https://github.com/projen/projen/issues/1736 is fixed, we could use the app instead
  },

  projenrcTs: true,
  pnpmVersion: "10.34.9",
  jsiiVersion: "~6.0.0",
  typescriptVersion: "~6.0.0",

  // Release
  releasableCommits: ReleasableCommits.featuresAndFixes(), // don't release "chore" commits
  npmAccess: NpmAccess.PUBLIC,
  npmTrustedPublishing: true,
  publishToPypi: {
    distName: "cdk-github-oidc",
    module: "cdk_github_oidc",
    trustedPublishing: true,
  },

  // deps: [],
  devDeps: ["@mrgrain/jsii-struct-builder"],
  depsUpgradeOptions: {
    workflowOptions: {
      schedule: UpgradeDependenciesSchedule.MONTHLY,
    },
    cooldown: 5,
  },

  eslintOptions: {
    dirs: ["src"],
    ignorePatterns: ["src/generated/*.ts"], // ignore generated files
  },

  prettier: true,
  prettierOptions: {
    settings: {
      printWidth: 120,
      proseWrap: ProseWrap.ALWAYS,
    },
  },
});

// Update npm for Trusted Publishing
// Hopefully this can be removed in the future: https://github.com/projen/projen/issues/4341#issuecomment-3239378346
project.github?.tryFindWorkflow("release")?.file?.patch(
  JsonPatch.add("/jobs/release_npm/steps/1", {
    name: "Update npm",
    run: "npm i -g npm@11.5.2",
  }),
);

new ProjenStruct(project, { name: "RoleProps", filePath: "src/generated/IamRoleProps.ts" }).mixin(
  Struct.fromFqn("aws-cdk-lib.aws_iam.RoleProps").omit("assumedBy").withoutDeprecated(),
);

project.github
  ?.tryFindWorkflow("auto-approve")
  ?.file?.patch(JsonPatch.move("/on/pull_request_target", "/on/pull_request"));

project.synth();
