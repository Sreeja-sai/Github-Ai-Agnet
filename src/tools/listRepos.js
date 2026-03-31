const path = require("path");
const CONFIG = require("../../config");
const { log, paint, colors, info, dim } = require("../helpers/colors");
const { branch, allRepos, filterRepos } = require("../helpers/git");

const definition = {
  type: "function",
  function: {
    name: "list_repos",
    description: "List all git repositories with their current branch names. Use filter to show only matching repos.",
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
    log(info("No matching repositories found."));
    return "No matching repositories found.";
  }

  const lines = [];
  console.log();
  log(paint(`Repositories (${repos.length}):`, colors.bold));

  for (const name of repos) {
    const currentBranch = branch(path.join(CONFIG.githubDir, name)) || "unknown";
    log(`  ${info(name)} ${dim(`(${currentBranch})`)}`);
    lines.push(`${name} (${currentBranch})`);
  }
  console.log();

  return `Found ${repos.length} repositories:\n${lines.join("\n")}`;
};

module.exports = { definition, execute };
