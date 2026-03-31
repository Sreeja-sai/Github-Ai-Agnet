const path = require("path");
const fs = require("fs");
const CONFIG = require("../../config");
const { log, paint, colors, info } = require("../helpers/colors");
const { branch } = require("../helpers/git");

const definition = {
  type: "function",
  function: {
    name: "get_branch",
    description: "Get the current branch name of a specific repository.",
    parameters: {
      type: "object",
      properties: {
        repo_name: {
          type: "string",
          description: "Exact name of the repository.",
        },
      },
      required: ["repo_name"],
    },
  },
};

const execute = (args) => {
  const name = args.repo_name;
  if (!name) return "Error: repo_name is required.";

  const repoPath = path.join(CONFIG.githubDir, name);
  if (!fs.existsSync(repoPath)) return `Error: repo '${name}' not found.`;

  const currentBranch = branch(repoPath);
  if (currentBranch) {
    log(`${info(name)} is on branch: ${paint(currentBranch, colors.bold)}`);
    return `${name} is on branch: ${currentBranch}`;
  }
  return `Error: could not detect branch for ${name}`;
};

module.exports = { definition, execute };
