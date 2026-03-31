const path = require("path");
const os = require("os");

const CONFIG = {
  // Provider: "groq" or "openai"
  provider: process.env.AI_PROVIDER || "groq",

  // Groq settings
  groq: {
    model: "llama-3.3-70b-versatile",
    apiKey: process.env.GROQ_API_KEY,
  },

  // OpenAI settings
  openai: {
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    apiKey: process.env.OPENAI_API_KEY,
  },

  // Voice settings
  voice: {
    model: "whisper-large-v3-turbo",
    defaultDuration: 5,
    minDuration: 2,
    maxDuration: 30,
  },

  // Paths
  githubDir: path.join(os.homedir(), "Documents", "github"),
  historyFile: path.join(__dirname, "chat_history.json"),

  // Timeouts
  apiTimeout: 300000,
  gitTimeout: 60000,

  // Limits
  maxSteps: 10,
  maxChats: 5, // Keep last 5 conversations (user+assistant pairs)
  maxToolResultLength: 3000,
  historySaveDebounce: 1000, // ms to wait before saving history
};

module.exports = CONFIG;
