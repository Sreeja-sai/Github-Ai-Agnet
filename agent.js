#!/usr/bin/env node

// Suppress punycode deprecation warning
process.noDeprecation = true;

/**
 * AI GitHub Agent — manage local git repos with natural language
 *
 * Usage:
 *   node agent.js                    (interactive chat)
 *   node agent.js "pull all repos"   (single command)
 *
 * Setup:
 *   1. Create .env with GROQ_API_KEY or OPENAI_API_KEY
 *   2. Set AI_PROVIDER=groq or AI_PROVIDER=openai (default: groq)
 *   3. npm install
 */

const fs = require("fs");
require("dotenv").config();

// Modules
const CONFIG = require("./config");
const { colors, log, paint, success, error, warn, info, dim } = require("./src/helpers/colors");
const { allRepos } = require("./src/helpers/git");
const { TOOLS, runTool } = require("./src/tools");
const { voiceToText, cleanup: voiceCleanup } = require("./src/helpers/voice");

// Inquirer for autocomplete
const inquirer = require("inquirer");
const autocomplete = require("inquirer-autocomplete-prompt");
inquirer.registerPrompt("autocomplete", autocomplete);

// --- State ---
let aiClient = null;
let providerName = CONFIG.provider.toLowerCase();
let chatHistory = [];
let saveTimeout = null;
let lastToolUsed = null;

// --- Slash Commands ---
const slashCommands = [
  { cmd: "/help", desc: "Show all available commands" },
  { cmd: "/clear", desc: "Clear conversation history and free up context" },
  { cmd: "/history", desc: "View recent chat history" },
  { cmd: "/voice", desc: "Voice input - speak your command" },
  { cmd: "/repos", desc: "List all git repositories" },
  { cmd: "/pull", desc: "Pull latest changes for all repos" },
  { cmd: "/status", desc: "Check status of all repositories" },
  { cmd: "/exit", desc: "Exit the agent" },
];

// --- Autocomplete Suggestions ---
const baseSuggestions = [
  // Common commands
  "List all repos",
  "Pull latest changes",
  "Pull all repos",
  "Check repo status",
  "Show recent commits",
  "Check local changes",
  // Git operations
  "Pull changes for ",
  "Check status of ",
  "Show commits for ",
  "Check local changes in ",
];

// Get dynamic suggestions based on context and repos
const getSuggestions = () => {
  const repos = allRepos();
  const dynamic = [];

  // Add repo-specific suggestions
  repos.forEach((repo) => {
    dynamic.push(`Pull ${repo}`);
    dynamic.push(`Check status of ${repo}`);
    dynamic.push(`Show commits for ${repo}`);
  });

  // Add context-based suggestions
  const contextual = {
    list_repos: ["Pull all repos", "Check status", "Show commits"],
    git_pull: ["Check local changes", "Show commits", "List repos"],
    git_status: ["Pull changes", "Commit changes", "Check local changes"],
    git_commit: ["Push changes", "Check status", "Pull latest"],
  };

  const extra = contextual[lastToolUsed] || [];
  return [...new Set([...extra, ...baseSuggestions, ...dynamic])];
};

// Format slash command with description (padded for alignment)
const formatSlashCommand = (cmd, desc) => {
  const padding = 20 - cmd.length;
  const spaces = " ".repeat(Math.max(padding, 2));
  return `${cmd}${spaces}${desc}`;
};

// Filter suggestions based on user input (only show after user starts typing)
const searchSuggestions = (answers, input) => {
  return new Promise((resolve) => {
    // Don't show suggestions until user types at least 1 character
    if (!input || input.length === 0) {
      resolve([]);
      return;
    }

    // Show slash commands when user types "/"
    if (input.startsWith("/")) {
      const query = input.toLowerCase();
      const filtered = slashCommands
        .filter((c) => c.cmd.toLowerCase().startsWith(query))
        .map((c) => formatSlashCommand(c.cmd, c.desc));
      resolve(filtered);
      return;
    }

    const allSuggestions = getSuggestions();
    const filtered = allSuggestions.filter((s) =>
      s.toLowerCase().includes(input.toLowerCase())
    );

    // Limit to top 5 matches for cleaner UI
    resolve(filtered.slice(0, 5));
  });
};

// --- AI Provider ---

const initializeProvider = () => {
  if (providerName === "openai") {
    const OpenAI = require("openai");
    if (!CONFIG.openai.apiKey) {
      log(error("ERROR: OPENAI_API_KEY not set."));
      log(warn("Get your key from: https://platform.openai.com/api-keys"));
      log(warn("Add to .env: OPENAI_API_KEY=your-key-here"));
      process.exit(1);
    }
    aiClient = new OpenAI({ apiKey: CONFIG.openai.apiKey });
  } else {
    const Groq = require("groq-sdk");
    if (!CONFIG.groq.apiKey) {
      log(error("ERROR: GROQ_API_KEY not set."));
      log(warn("Get your free key from: https://console.groq.com/keys"));
      log(warn("Add to .env: GROQ_API_KEY=your-key-here"));
      process.exit(1);
    }
    aiClient = new Groq({ apiKey: CONFIG.groq.apiKey });
    providerName = "groq";
  }
};

const getModel = () => providerName === "openai" ? CONFIG.openai.model : CONFIG.groq.model;
const getProviderDisplay = () => `${getModel()} (${providerName === "openai" ? "OpenAI" : "Groq"})`;

// --- Chat History ---

const loadChatHistory = () => {
  try {
    if (fs.existsSync(CONFIG.historyFile)) {
      const data = JSON.parse(fs.readFileSync(CONFIG.historyFile, "utf8"));
      if (Array.isArray(data)) {
        chatHistory = data;
        return true;
      }
    }
  } catch (err) {
    log(dim(`Could not load history: ${err.message}`));
  }
  return false;
};

// Debounced save - waits for pause in activity before writing
const saveChatHistory = () => {
  if (saveTimeout) clearTimeout(saveTimeout);

  saveTimeout = setTimeout(() => {
    try {
      const toSave = chatHistory.filter(
        (msg) => msg.role === "user" || (msg.role === "assistant" && msg.content)
      );
      fs.writeFileSync(CONFIG.historyFile, JSON.stringify(toSave, null, 2));
    } catch (err) {
      log(dim(`Could not save history: ${err.message}`));
    }
  }, CONFIG.historySaveDebounce);
};

// Force immediate save (for exit)
const forceSaveHistory = () => {
  if (saveTimeout) clearTimeout(saveTimeout);
  try {
    const toSave = chatHistory.filter(
      (msg) => msg.role === "user" || (msg.role === "assistant" && msg.content)
    );
    fs.writeFileSync(CONFIG.historyFile, JSON.stringify(toSave, null, 2));
  } catch (err) {
    // Ignore on exit
  }
};

const displayChatHistory = () => {
  const displayable = chatHistory.filter(
    (msg) => (msg.role === "user" || msg.role === "assistant") && msg.content
  );

  if (displayable.length === 0) {
    log(dim("No chat history found."));
    return;
  }

  const chatCount = displayable.filter((msg) => msg.role === "user").length;
  log(info(`--- Chat History (${chatCount}/${CONFIG.maxChats} chats) ---`));
  console.log();

  displayable.forEach((msg) => {
    if (msg.role === "user") {
      log(success("  You:") + ` ${msg.content}`);
    } else {
      log(paint("  Agent:", colors.magenta + colors.bold) + ` ${msg.content}`);
    }
    console.log();
  });

  log(info("--- End of History ---"));
  console.log();
};

const remember = (role, content) => {
  chatHistory.push({ role, content });

  // Trim to keep only last N conversations (user+assistant pairs)
  trimHistory();
  saveChatHistory();
};

// Keep only the last maxChats conversations
const trimHistory = () => {
  // Filter to only user and assistant messages with content
  const conversations = chatHistory.filter(
    (msg) => (msg.role === "user" || msg.role === "assistant") && msg.content
  );

  // Count conversation pairs (each user msg = 1 conversation)
  const userMessages = conversations.filter((msg) => msg.role === "user");

  if (userMessages.length > CONFIG.maxChats) {
    // Find how many conversations to remove
    const removeCount = userMessages.length - CONFIG.maxChats;

    // Find the index of the Nth user message to keep
    let userCount = 0;
    let cutIndex = 0;
    for (let i = 0; i < chatHistory.length; i++) {
      if (chatHistory[i].role === "user" && chatHistory[i].content) {
        userCount++;
        if (userCount === removeCount) {
          // Find the next user message (start of conversation to keep)
          for (let j = i + 1; j < chatHistory.length; j++) {
            if (chatHistory[j].role === "user") {
              cutIndex = j;
              break;
            }
          }
          break;
        }
      }
    }

    if (cutIndex > 0) {
      chatHistory = chatHistory.slice(cutIndex);
    }
  }
};

// --- AI Integration ---

const buildSystemPrompt = () => {
  const repoList = allRepos().join(", ");
  return `You are an AI agent that manages local Git repositories.

Available repos: ${repoList}

RULES:
- Only use tools when asked about git repositories, branches, commits, or related operations.
- For general conversation, respond directly without tools.
- When repo information is needed, use a tool instead of guessing.
- Use empty filter to match all repos.
- After tool results, provide a brief helpful summary.
- Be concise and informative.`;
};

const askAI = async (messages) => {
  const response = await aiClient.chat.completions.create({
    model: getModel(),
    messages,
    tools: TOOLS,
    tool_choice: "auto",
    temperature: 0.1,
    max_tokens: 4096,
  });
  return response.choices[0].message;
};

// --- ReAct Loop ---

const agentLoop = async (userMessage) => {
  remember("user", userMessage);
  const systemMessage = { role: "system", content: buildSystemPrompt() };

  for (let step = 0; step < CONFIG.maxSteps; step++) {
    const messages = [systemMessage, ...chatHistory];
    const stepLabel = step > 0 ? ` (step ${step + 1})` : "";
    const label = providerName === "openai" ? "[OpenAI]" : "[Groq]";
    log(dim(`${label} Thinking...${stepLabel}`));

    let response;
    try {
      response = await askAI(messages);
    } catch (err) {
      log(error(`Error: ${err.message}`));
      if (err.message.includes("API key") || err.message.includes("apiKey")) {
        const keyName = providerName === "openai" ? "OPENAI_API_KEY" : "GROQ_API_KEY";
        log(warn(`Check your ${keyName} in .env file`));
      }
      return;
    }

    // Tool calls
    if (response.tool_calls?.length > 0) {
      chatHistory.push({
        role: "assistant",
        content: response.content || null,
        tool_calls: response.tool_calls,
      });

      for (const toolCall of response.tool_calls) {
        const toolName = toolCall.function.name;
        let toolArgs = {};

        try {
          toolArgs = JSON.parse(toolCall.function.arguments || "{}");
        } catch {
          toolArgs = {};
        }

        log(dim(`Using tool: ${toolName}`));
        lastToolUsed = toolName; // Track for suggestions

        let result;
        try {
          result = runTool(toolName, toolArgs);
        } catch (err) {
          result = `Tool error: ${err.message}`;
          log(error(`Tool error: ${err.message}`));
        }

        if (result.length > CONFIG.maxToolResultLength) {
          result = result.substring(0, CONFIG.maxToolResultLength) + "\n...(truncated)";
        }

        chatHistory.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: result,
        });
      }
      continue;
    }

    // Final answer
    if (response.content) {
      console.log();
      log(paint("Agent:", colors.magenta + colors.bold) + ` ${response.content}`);
      console.log();
      remember("assistant", response.content);
      // Don't reset lastToolUsed - keeps context for next suggestions
      return;
    }
  }

  log(warn("Agent: Too many steps. Try a simpler command."));
};

// --- Commands ---

// Extract command from formatted string (removes description part)
const extractCommand = (input) => {
  // If input contains spaces after command, it's formatted - extract just the command
  const match = input.match(/^(\/\w+)/);
  return match ? match[1] : input;
};

const commands = {
  exit: {
    match: /^(\/exit|exit|quit|bye|stop)/i,
    handler: () => {
      forceSaveHistory();
      voiceCleanup();
      console.log(`\n  ${paint("Agent:", colors.magenta)} Goodbye!\n`);
      process.exit(0);
    },
  },

  clear: {
    match: /^(\/clear|clear)/i,
    handler: () => {
      chatHistory = [];
      forceSaveHistory();
      log(success("Memory cleared."));
      console.log();
    },
  },

  history: {
    match: /^(\/history|history)/i,
    handler: () => displayChatHistory(),
  },

  voice: {
    match: /^(\/voice|voice)/i,
    handler: async (text) => {
      const match = text.match(/\d+/);
      let duration = match ? parseInt(match[0], 10) : CONFIG.voice.defaultDuration;
      duration = Math.max(CONFIG.voice.minDuration, Math.min(CONFIG.voice.maxDuration, duration));

      try {
        console.log();
        const transcribed = await voiceToText(aiClient, duration);

        if (!transcribed) {
          log(warn("No speech detected. Try again."));
          console.log();
          return;
        }

        log(success("You said:") + ` ${transcribed}`);
        console.log();
        await agentLoop(transcribed);
      } catch (err) {
        log(error(`Voice error: ${err.message}`));
        if (err.message.includes("sox") || err.message.includes("spawn")) {
          log(warn("Sox is required for recording. Install it:"));
          log(dim("  macOS: brew install sox"));
          log(dim("  Linux: sudo apt install sox"));
        }
        console.log();
      }
    },
  },

  help: {
    match: /^(\/help|help)/i,
    handler: () => {
      console.log();
      log(paint("Available Commands:", colors.bold + colors.cyan));
      console.log();
      slashCommands.forEach((c) => {
        log(`  ${paint(c.cmd, colors.green)}${" ".repeat(14 - c.cmd.length)}${dim(c.desc)}`);
      });
      console.log();
    },
  },

  repos: {
    match: /^\/repos/i,
    handler: async () => {
      console.log();
      await agentLoop("List all repos");
    },
  },

  pull: {
    match: /^\/pull/i,
    handler: async () => {
      console.log();
      await agentLoop("Pull latest changes for all repos");
    },
  },

  status: {
    match: /^\/status/i,
    handler: async () => {
      console.log();
      await agentLoop("Check status of all repos");
    },
  },
};

// --- Main ---

const main = async () => {
  console.log();
  initializeProvider();

  // Banner
  const banner = [
    "========================================",
    "  AI GitHub Agent (ReAct)",
    `  Model: ${getProviderDisplay()}`,
    `  Repos: ${CONFIG.githubDir}`,
    `  Tools: ${TOOLS.length} available`,
    "========================================",
  ];
  banner.forEach((line) => log(paint(line, colors.bold + colors.magenta)));
  console.log();

  // Single command mode
  const command = process.argv.slice(2).join(" ").trim();
  if (command) {
    await agentLoop(command);
    return;
  }

  // Interactive mode with autocomplete
  log(dim("Type to see suggestions | Type / for commands | /help for all commands"));
  console.log();

  // Load previous history
  loadChatHistory();

  // Graceful shutdown
  const shutdown = () => {
    forceSaveHistory();
    voiceCleanup();
    console.log(`\n  ${paint("Agent:", colors.magenta)} Goodbye!\n`);
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  // Main input loop with autocomplete
  const ask = async () => {
    try {
      const { input } = await inquirer.prompt([
        {
          type: "autocomplete",
          name: "input",
          message: paint("You:", colors.green + colors.bold),
          source: searchSuggestions,
          suggestOnly: true, // Allow custom input
          emptyText: " ", // No text when empty - clean prompt
          searchText: "Searching...",
        },
      ]);

      const rawInput = input.trim();
      if (!rawInput) return ask();

      // Extract command if it's a formatted slash command (e.g., "/help    Show all...")
      const text = extractCommand(rawInput);

      // Check commands
      for (const cmd of Object.values(commands)) {
        if (cmd.match.test(text)) {
          await cmd.handler(text);
          return ask();
        }
      }

      // Regular message
      console.log();
      await agentLoop(rawInput);
      return ask();
    } catch (err) {
      // Handle Ctrl+C gracefully
      if (err.isTtyError || err.message?.includes("force closed")) {
        shutdown();
      } else {
        throw err;
      }
    }
  };

  await ask();
};

main();
