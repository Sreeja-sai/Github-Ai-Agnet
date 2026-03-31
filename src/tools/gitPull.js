const path = require("path");
const CONFIG = require("../../config");
const { log, paint, colors, success, error, warn, info, dim } = require("../helpers/colors");
const { git, branch, commits, allRepos, filterRepos } = require("../helpers/git");

const definition = {
  type: "function",
  function: {
    name: "git_pull",
    description: "Fetch and pull latest code from remote for matching repos. Shows status and last 2 commits per repo.",
    parameters: {
      type: "object",
      properties: {
        filter: {
          type: "string",
          description: "Substring to match repo names. Empty string means all repos.",
        },
        dry_run: {
          type: "boolean",
          description: "If true, only preview what would be pulled without actually pulling.",
        },
      },
      required: [],
    },
  },
};

const execute = (args) => {
  const repos = filterRepos(allRepos(), args.filter);
  const dryRun = args.dry_run || false;

  if (repos.length === 0) {
    log(warn("No matching repositories found."));
    return "No matching repositories found.";
  }

  // Header
  console.log();
  log(paint("========================================", colors.bold));
  log(paint(`  Pulling Repos${dryRun ? " (DRY RUN)" : ""}`, colors.bold));
  log(paint(`  Filter: ${args.filter || "all"}`, colors.bold));
  log(paint(`  Repos: ${repos.length}`, colors.bold));
  log(paint("========================================", colors.bold));
  console.log();

  let updated = 0, upToDate = 0, errors = 0;
  const total = repos.length;
  const lines = [];

  repos.forEach((name, i) => {
    const repoPath = path.join(CONFIG.githubDir, name);
    log(`[${i + 1}/${total}] ${name}`);

    const currentBranch = branch(repoPath);
    if (!currentBranch) {
      log(`  ${error("ERROR: Could not detect branch")}`);
      lines.push(`${name}: ERROR - no branch`);
      errors++;
      return;
    }

    // Dry run - just show info
    if (dryRun) {
      const recentCommits = commits(repoPath);
      log(`  Branch: ${currentBranch} | ${warn("DRY RUN")}`);
      if (recentCommits.length > 0) log(`  Commits: ${recentCommits.join(", ")}`);
      log("  ----------------------------------------");
      lines.push(`${name} (${currentBranch}): would pull`);
      return;
    }

    // Fetch
    const fetchResult = git("git fetch origin", repoPath);
    if (!fetchResult.ok) {
      log(`  ${error("ERROR: Fetch failed")}`);
      lines.push(`${name}: ERROR - fetch failed`);
      errors++;
      return;
    }

    // Pull
    const pullResult = git(`git pull origin "${currentBranch}"`, repoPath);
    if (!pullResult.ok) {
      log(`  ${error("ERROR: Pull failed")}`);
      lines.push(`${name}: ERROR - pull failed`);
      errors++;
      return;
    }

    // Check result
    const noChanges = pullResult.output.includes("Already up to date");
    const recentCommits = commits(repoPath);
    const commitInfo = recentCommits.length > 0 ? ` | Commits: ${recentCommits.join(", ")}` : "";

    if (noChanges) {
      log(`  Branch: ${currentBranch} | ${info("Already up to date")}${commitInfo}`);
      lines.push(`${name} (${currentBranch}): already up to date`);
      upToDate++;
    } else {
      log(`  Branch: ${currentBranch} | ${success("Updated")}${commitInfo}`);
      lines.push(`${name} (${currentBranch}): UPDATED`);
      updated++;
    }
    log("  ----------------------------------------");
  });

  console.log();
  log(paint(`Summary: ${total} total, ${updated} updated, ${upToDate} up to date, ${errors} errors`, colors.bold));
  console.log();

  return `Pull complete. ${total} repos: ${updated} updated, ${upToDate} up to date, ${errors} errors.\n${lines.join("\n")}`;
};

module.exports = { definition, execute };
