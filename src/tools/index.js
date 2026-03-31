// Tool Registry
const listRepos = require("./listRepos");
const gitPull = require("./gitPull");
const gitStatus = require("./gitStatus");
const getBranch = require("./getBranch");
const getCommits = require("./getCommits");
const gitCommit = require("./gitCommit");
const checkLocalChanges = require("./checkLocalChanges");

const toolRegistry = {
  list_repos: listRepos,
  git_pull: gitPull,
  git_status: gitStatus,
  get_branch: getBranch,
  get_commits: getCommits,
  git_commit: gitCommit,
  check_local_changes: checkLocalChanges,
};

// Build TOOLS array for AI
const TOOLS = Object.values(toolRegistry).map((tool) => tool.definition);

// Route tool calls to handlers
const runTool = (name, args = {}) => {
  const tool = toolRegistry[name];
  if (tool) return tool.execute(args);
  return `Error: unknown tool '${name}'`;
};

module.exports = { TOOLS, runTool };
