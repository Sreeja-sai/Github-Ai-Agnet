const path = require("path");
const CONFIG = require("../../config");
const { log, paint, colors, success, warn } = require("../helpers/colors");
const { git, branch, commits, allRepos, filterRepos } = require("../helpers/git");

const definition = {
  type: "function",
  function: {
    name: "git_status",
    description: "Show the status of matching repos including branch, modified files count, and recent commits.",
    parameters: {
      type: "object",
      properties: {
        filter: {
          type: "string",
          description: "Substring to match repo names. Empty string means all repos.",
        },
      },
      required: [],
    },
  },
};

const execute = (args) => {
  const repos = filterRepos(allRepos(), args.filter);

  if (repos.length === 0) {
    log(warn("No matching repositories found."));
    return "No matching repositories found.";
  }

  const lines = [];

  for (const name of repos) {
    const repoPath = path.join(CONFIG.githubDir, name);
    const currentBranch = branch(repoPath) || "-";
    const recentCommits = commits(repoPath);
    const statusOutput = git("git status --short", repoPath).output;

    const modifiedCount = statusOutput ? statusOutput.split("\n").length : 0;
    const changeText = modifiedCount > 0
      ? warn(`${modifiedCount} modified`)
      : success("Clean");

    console.log();
    log(`${paint(name, colors.bold)} | ${currentBranch} | ${changeText}`);
    recentCommits.forEach((c) => log(`  ${c}`));

    const line = `${name} (${currentBranch}): ${modifiedCount > 0 ? `${modifiedCount} modified` : "clean"}`;
    lines.push(recentCommits.length > 0 ? `${line} | ${recentCommits[0]}` : line);
  }
  console.log();

  return `Status of ${repos.length} repos:\n${lines.join("\n")}`;
};

module.exports = { definition, execute };
