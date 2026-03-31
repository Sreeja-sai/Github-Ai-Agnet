const path = require("path");
const fs = require("fs");
const CONFIG = require("../../config");
const { log, paint, colors, success, error, warn, dim } = require("../helpers/colors");
const { git, branch } = require("../helpers/git");

const definition = {
  type: "function",
  function: {
    name: "check_local_changes",
    description: "Check if there are any uncommitted local changes in a specific repository and branch. Shows modified, added, and deleted files.",
    parameters: {
      type: "object",
      properties: {
        repo_name: {
          type: "string",
          description: "Exact name of the repository.",
        },
        branch: {
          type: "string",
          description: "The branch name to check.",
        },
      },
      required: ["repo_name", "branch"],
    },
  },
};

const execute = (args) => {
  const { repo_name: repoName, branch: targetBranch } = args;

  if (!repoName) {
    log(error("Error: repo_name is required."));
    return "Error: repo_name is required.";
  }

  if (!targetBranch) {
    log(error("Error: branch is required."));
    return "Error: branch is required.";
  }

  const repoPath = path.join(CONFIG.githubDir, repoName);
  if (!fs.existsSync(repoPath)) {
    log(error(`Error: repo '${repoName}' not found.`));
    return `Error: repo '${repoName}' not found.`;
  }

  // Header
  console.log();
  log(paint("========================================", colors.bold));
  log(paint("  Check Local Changes", colors.bold));
  log(paint(`  Repo: ${repoName}`, colors.bold));
  log(paint(`  Branch: ${targetBranch}`, colors.bold));
  log(paint("========================================", colors.bold));
  console.log();

  // Get current branch
  const currentBranch = branch(repoPath);
  if (!currentBranch) {
    log(error("ERROR: Could not detect current branch"));
    return `Error: could not detect current branch for ${repoName}`;
  }

  // Checkout target branch if different
  if (currentBranch !== targetBranch) {
    log(`Current branch: ${currentBranch} -> switching to ${targetBranch}`);
    const checkoutResult = git(`git checkout "${targetBranch}"`, repoPath);
    if (!checkoutResult.ok) {
      log(error(`ERROR: Failed to checkout branch ${targetBranch}`));
      log(error(`  ${checkoutResult.output}`));
      return `Error: failed to checkout branch ${targetBranch} - ${checkoutResult.output}`;
    }
    log(success(`Switched to branch: ${targetBranch}`));
  } else {
    log(`On branch: ${targetBranch}`);
  }

  // Check for changes
  const statusResult = git("git status --porcelain", repoPath);

  if (!statusResult.output?.trim()) {
    log(success("No local changes found."));
    console.log();
    return `${repoName} (${targetBranch}): No local changes. Working tree is clean.`;
  }

  // Parse changes
  const lines = statusResult.output.trim().split("\n");
  const changes = { modified: [], added: [], deleted: [], untracked: [], other: [] };

  for (const line of lines) {
    const status = line.substring(0, 2);
    const file = line.substring(3);

    if (status.includes("M")) changes.modified.push(file);
    else if (status === "A " || status === " A") changes.added.push(file);
    else if (status.includes("D")) changes.deleted.push(file);
    else if (status === "??") changes.untracked.push(file);
    else changes.other.push(file);
  }

  // Display results
  log(warn(`Local changes found: ${lines.length} file(s)`));
  console.log();

  const displayCategory = (name, files, color) => {
    if (files.length > 0) {
      log(paint(`${name} (${files.length}):`, color));
      files.forEach((f) => log(`  ${f}`));
    }
  };

  displayCategory("Modified", changes.modified, colors.yellow);
  displayCategory("Added", changes.added, colors.green);
  displayCategory("Deleted", changes.deleted, colors.red);
  displayCategory("Untracked", changes.untracked, colors.dim);
  displayCategory("Other", changes.other, colors.dim);

  console.log();

  // Build summary
  const details = [];
  if (changes.modified.length) details.push(`${changes.modified.length} modified`);
  if (changes.added.length) details.push(`${changes.added.length} added`);
  if (changes.deleted.length) details.push(`${changes.deleted.length} deleted`);
  if (changes.untracked.length) details.push(`${changes.untracked.length} untracked`);
  if (changes.other.length) details.push(`${changes.other.length} other`);

  return `${repoName} (${targetBranch}): ${lines.length} local changes (${details.join(", ")}).\nFiles:\n${lines.join("\n")}`;
};

module.exports = { definition, execute };
