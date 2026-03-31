const path = require("path");
const fs = require("fs");
const CONFIG = require("../../config");
const { log, paint, colors, success, error, warn, dim } = require("../helpers/colors");
const { git, branch } = require("../helpers/git");

const definition = {
  type: "function",
  function: {
    name: "git_commit",
    description: "Stage all changes and commit with a message to a specific branch for a specific repository.",
    parameters: {
      type: "object",
      properties: {
        repo_name: {
          type: "string",
          description: "Exact name of the repository.",
        },
        branch: {
          type: "string",
          description: "The branch name to commit to.",
        },
        message: {
          type: "string",
          description: "The commit message to use.",
        },
        dry_run: {
          type: "boolean",
          description: "If true, only preview what would be committed without actually committing.",
        },
      },
      required: ["repo_name", "branch", "message"],
    },
  },
};

const execute = (args) => {
  const { repo_name: repoName, branch: targetBranch, message, dry_run: dryRun = false } = args;

  if (!repoName) {
    log(error("Error: repo_name is required."));
    return "Error: repo_name is required.";
  }

  if (!targetBranch) {
    log(error("Error: branch is required."));
    return "Error: branch is required.";
  }

  if (!message) {
    log(error("Error: commit message is required."));
    return "Error: commit message is required.";
  }

  const repoPath = path.join(CONFIG.githubDir, repoName);
  if (!fs.existsSync(repoPath)) {
    log(error(`Error: repo '${repoName}' not found.`));
    return `Error: repo '${repoName}' not found.`;
  }

  // Header
  console.log();
  log(paint("========================================", colors.bold));
  log(paint(`  Git Commit${dryRun ? " (DRY RUN)" : ""}`, colors.bold));
  log(paint(`  Repo: ${repoName}`, colors.bold));
  log(paint(`  Branch: ${targetBranch}`, colors.bold));
  log(paint(`  Message: ${message}`, colors.bold));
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
    log(`Already on branch: ${targetBranch}`);
  }

  // Check for changes
  const statusResult = git("git status --porcelain", repoPath);
  if (!statusResult.output?.trim()) {
    log(dim("No changes to commit."));
    console.log();
    return `${repoName} (${targetBranch}): no changes to commit.`;
  }

  const changeCount = statusResult.output.trim().split("\n").length;
  log(`Files changed: ${changeCount}`);

  // Dry run
  if (dryRun) {
    log(warn(`DRY RUN - would commit ${changeCount} files`));
    console.log();
    return `${repoName} (${targetBranch}): DRY RUN - would commit ${changeCount} files with message: ${message}`;
  }

  // Stage all changes
  const addResult = git("git add -A", repoPath);
  if (!addResult.ok) {
    log(error("ERROR: Failed to stage changes"));
    return `Error: failed to stage changes - ${addResult.output}`;
  }
  log(success("Staged all changes"));

  // Commit
  const escapedMessage = message.replace(/"/g, '\\"');
  const commitResult = git(`git commit -m "${escapedMessage}"`, repoPath);
  if (!commitResult.ok) {
    log(error("ERROR: Commit failed"));
    return `Error: commit failed - ${commitResult.output}`;
  }
  log(success(`Committed: ${message}`));

  console.log();
  log(paint(`Success! Committed ${changeCount} files to ${repoName}/${targetBranch}`, colors.bold + colors.green));
  console.log();

  return `Success: committed ${changeCount} files to ${repoName} (${targetBranch}) with message: ${message}`;
};

module.exports = { definition, execute };
