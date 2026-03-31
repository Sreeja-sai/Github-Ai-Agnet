const path = require("path");
const fs = require("fs");
const CONFIG = require("../../config");
const { log, paint, colors } = require("../helpers/colors");
const { commits } = require("../helpers/git");

const definition = {
  type: "function",
  function: {
    name: "get_commits",
    description: "Get the last N commit messages of a specific repository.",
    parameters: {
      type: "object",
      properties: {
        repo_name: {
          type: "string",
          description: "Exact name of the repository.",
        },
        count: {
          type: "number",
          description: "How many commits to show. Default is 2.",
        },
      },
      required: ["repo_name"],
    },
  },
};

const execute = (args) => {
  const name = args.repo_name;
  if (!name) return "Error: repo_name is required.";

  const count = args.count || 2;
  const repoPath = path.join(CONFIG.githubDir, name);
  if (!fs.existsSync(repoPath)) return `Error: repo '${name}' not found.`;

  const commitList = commits(repoPath, count);
  if (commitList.length > 0) {
    log(paint(`Last ${count} commits of ${name}:`, colors.bold));
    commitList.forEach((c) => log(`  ${c}`));
    return `Last ${count} commits of ${name}:\n${commitList.join("\n")}`;
  }
  return `No commits found for ${name}`;
};

module.exports = { definition, execute };
