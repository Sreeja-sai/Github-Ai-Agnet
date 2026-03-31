const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");
const CONFIG = require("../../config");

// Cache for repo list (invalidates after 5 seconds)
let repoCache = { repos: null, timestamp: 0 };
const CACHE_TTL = 5000;

// Runs a git command and returns { ok, output }
const git = (command, repoPath) => {
  try {
    const output = execSync(command, {
      cwd: repoPath,
      encoding: "utf-8",
      timeout: CONFIG.gitTimeout,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return { ok: true, output: output.trim() };
  } catch (err) {
    const errorText = (err.stdout || "") + (err.stderr || "");
    return { ok: false, output: errorText.trim() };
  }
};

// Checks if folder is a git repo
const isRepo = (folderPath) => fs.existsSync(path.join(folderPath, ".git"));

// Returns current branch name
const branch = (repoPath) => {
  const result = git("git rev-parse --abbrev-ref HEAD", repoPath);
  return result.ok ? result.output : null;
};

// Returns last N commit messages as array
const commits = (repoPath, count = 2) => {
  const result = git(`git log --oneline -${count}`, repoPath);
  return result.ok && result.output ? result.output.split("\n") : [];
};

// Scans github folder and returns sorted list of repo names (cached)
const allRepos = () => {
  const now = Date.now();

  // Return cached if valid
  if (repoCache.repos && (now - repoCache.timestamp) < CACHE_TTL) {
    return repoCache.repos;
  }

  if (!fs.existsSync(CONFIG.githubDir)) return [];

  const repos = fs.readdirSync(CONFIG.githubDir)
    .filter((folder) => {
      const fullPath = path.join(CONFIG.githubDir, folder);
      return fs.statSync(fullPath).isDirectory() && isRepo(fullPath);
    })
    .sort();

  // Update cache
  repoCache = { repos, timestamp: now };
  return repos;
};

// Filters repos by keyword (case-insensitive)
const filterRepos = (repos, keyword) => {
  if (!keyword) return repos;
  const keywordLower = keyword.toLowerCase();
  return repos.filter((repo) => repo.toLowerCase().includes(keywordLower));
};

// Clears the repo cache (useful after modifications)
const clearCache = () => {
  repoCache = { repos: null, timestamp: 0 };
};

module.exports = {
  git,
  isRepo,
  branch,
  commits,
  allRepos,
  filterRepos,
  clearCache,
};
