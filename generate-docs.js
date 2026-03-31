#!/usr/bin/env node

// Generates PDF documentation for the AI GitHub Agent using Puppeteer

const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");

const outputPath = path.join(__dirname, "AI-GitHub-Agent-Documentation.pdf");

const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Fira+Code:wght@400;500&display=swap');

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #1a202c;
      background: #fff;
    }

    .page {
      padding: 50px 60px;
      page-break-after: always;
      min-height: 100vh;
    }

    .page:last-child {
      page-break-after: avoid;
    }

    /* Cover Page */
    .cover {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      min-height: 100vh;
    }

    .cover h1 {
      font-size: 48pt;
      font-weight: 700;
      margin-bottom: 10px;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
    }

    .cover .subtitle {
      font-size: 18pt;
      font-weight: 300;
      opacity: 0.9;
      margin-bottom: 30px;
    }

    .cover .badge {
      display: inline-block;
      background: rgba(255,255,255,0.2);
      padding: 8px 20px;
      border-radius: 20px;
      font-size: 11pt;
      margin: 5px;
    }

    .cover .version {
      position: absolute;
      bottom: 50px;
      font-size: 10pt;
      opacity: 0.7;
    }

    /* Section Headers */
    h1 {
      font-size: 24pt;
      font-weight: 700;
      color: #5a67d8;
      margin-bottom: 20px;
      padding-bottom: 10px;
      border-bottom: 3px solid #e2e8f0;
    }

    h2 {
      font-size: 16pt;
      font-weight: 600;
      color: #4c51bf;
      margin: 25px 0 15px 0;
    }

    h3 {
      font-size: 13pt;
      font-weight: 600;
      color: #667eea;
      margin: 20px 0 10px 0;
    }

    p {
      margin-bottom: 12px;
      text-align: justify;
    }

    /* Code blocks */
    code {
      font-family: 'Fira Code', monospace;
      background: #f7fafc;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9pt;
      color: #e53e3e;
    }

    pre {
      font-family: 'Fira Code', monospace;
      background: #1a202c;
      color: #e2e8f0;
      padding: 20px;
      border-radius: 8px;
      font-size: 9pt;
      line-height: 1.5;
      overflow-x: auto;
      margin: 15px 0;
    }

    pre code {
      background: none;
      color: inherit;
      padding: 0;
    }

    .code-comment { color: #718096; }
    .code-keyword { color: #f687b3; }
    .code-string { color: #68d391; }
    .code-function { color: #63b3ed; }

    /* Feature boxes */
    .feature-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 15px;
      margin: 20px 0;
    }

    .feature-box {
      background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%);
      border-left: 4px solid #5a67d8;
      padding: 15px 20px;
      border-radius: 0 8px 8px 0;
    }

    .feature-box h4 {
      color: #5a67d8;
      font-size: 11pt;
      margin-bottom: 5px;
    }

    .feature-box p {
      font-size: 10pt;
      color: #4a5568;
      margin: 0;
    }

    /* File tree */
    .file-tree {
      background: #f7fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 20px;
      font-family: 'Fira Code', monospace;
      font-size: 9pt;
      line-height: 1.8;
    }

    .file-tree .folder { color: #5a67d8; font-weight: 500; }
    .file-tree .file { color: #4a5568; }
    .file-tree .comment { color: #a0aec0; font-style: italic; }

    /* Flow diagram */
    .flow-container {
      background: #f7fafc;
      border-radius: 12px;
      padding: 30px;
      margin: 20px 0;
    }

    .flow-step {
      display: flex;
      align-items: flex-start;
      margin-bottom: 20px;
    }

    .flow-number {
      width: 36px;
      height: 36px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 14pt;
      margin-right: 15px;
      flex-shrink: 0;
    }

    .flow-content {
      flex: 1;
    }

    .flow-content h4 {
      color: #2d3748;
      font-size: 12pt;
      margin-bottom: 5px;
    }

    .flow-content p {
      color: #4a5568;
      font-size: 10pt;
      margin: 0;
    }

    .flow-arrow {
      text-align: center;
      color: #a0aec0;
      font-size: 20pt;
      margin: -10px 0 -10px 10px;
    }

    /* Tools table */
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      font-size: 10pt;
    }

    th {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 12px 15px;
      text-align: left;
      font-weight: 600;
    }

    td {
      padding: 12px 15px;
      border-bottom: 1px solid #e2e8f0;
    }

    tr:nth-child(even) {
      background: #f7fafc;
    }

    /* Provider comparison */
    .provider-card {
      border: 2px solid #e2e8f0;
      border-radius: 12px;
      padding: 20px;
      margin: 10px 0;
    }

    .provider-card.groq {
      border-color: #f6ad55;
    }

    .provider-card.openai {
      border-color: #68d391;
    }

    .provider-header {
      display: flex;
      align-items: center;
      margin-bottom: 15px;
    }

    .provider-logo {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 14pt;
      margin-right: 12px;
    }

    .groq .provider-logo { background: #f6ad55; color: white; }
    .openai .provider-logo { background: #68d391; color: white; }

    /* Diagram */
    .diagram {
      font-family: 'Fira Code', monospace;
      font-size: 8pt;
      line-height: 1.4;
      background: #1a202c;
      color: #a0aec0;
      padding: 25px;
      border-radius: 8px;
      white-space: pre;
      overflow-x: auto;
    }

    .diagram .highlight { color: #68d391; }
    .diagram .action { color: #63b3ed; }
    .diagram .decision { color: #f6ad55; }

    /* Footer */
    .footer {
      text-align: center;
      color: #a0aec0;
      font-size: 9pt;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e2e8f0;
    }

    /* Lists */
    ul {
      margin: 10px 0 10px 20px;
    }

    li {
      margin-bottom: 6px;
    }

    /* Info box */
    .info-box {
      background: #ebf8ff;
      border-left: 4px solid #4299e1;
      padding: 15px 20px;
      border-radius: 0 8px 8px 0;
      margin: 15px 0;
    }

    .info-box.warning {
      background: #fffaf0;
      border-color: #ed8936;
    }

    .info-box.success {
      background: #f0fff4;
      border-color: #48bb78;
    }
  </style>
</head>
<body>

  <!-- Cover Page -->
  <div class="page cover">
    <h1>AI GitHub Agent</h1>
    <div class="subtitle">ReAct-based Git Repository Manager</div>
    <div>
      <span class="badge">Groq + OpenAI</span>
      <span class="badge">7 Git Tools</span>
      <span class="badge">Natural Language</span>
    </div>
    <div class="version">Documentation v2.0 | Multi-Provider Edition</div>
  </div>

  <!-- Overview Page -->
  <div class="page">
    <h1>What is this Agent?</h1>
    <p>
      The AI GitHub Agent is a command-line tool that lets you manage your local Git repositories
      using natural language. Instead of typing git commands, you simply tell the agent what you want
      in plain English, and it figures out which tools to use and executes them for you.
    </p>

    <h2>Key Features</h2>
    <div class="feature-grid">
      <div class="feature-box">
        <h4>Natural Language</h4>
        <p>Talk to your repos like talking to a colleague</p>
      </div>
      <div class="feature-box">
        <h4>ReAct Pattern</h4>
        <p>Think → Act → Observe → Repeat cycle</p>
      </div>
      <div class="feature-box">
        <h4>Multi-Provider</h4>
        <p>Switch between Groq and OpenAI</p>
      </div>
      <div class="feature-box">
        <h4>7 Built-in Tools</h4>
        <p>Complete git operations coverage</p>
      </div>
      <div class="feature-box">
        <h4>Chat Memory</h4>
        <p>Remembers context for follow-ups</p>
      </div>
      <div class="feature-box">
        <h4>Multi-repo Support</h4>
        <p>Manage all repos at once</p>
      </div>
    </div>

    <h2>Project Structure</h2>
    <div class="file-tree">
      <span class="folder">github-agent/</span><br>
      ├── <span class="file">agent.js</span> <span class="comment"># Main entry point & ReAct loop</span><br>
      ├── <span class="file">config.js</span> <span class="comment"># Configuration (providers, models)</span><br>
      ├── <span class="file">.env</span> <span class="comment"># API keys & provider selection</span><br>
      └── <span class="folder">src/</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;├── <span class="folder">helpers/</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;├── <span class="file">colors.js</span> <span class="comment"># Terminal colors</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;│&nbsp;&nbsp;&nbsp;└── <span class="file">git.js</span> <span class="comment"># Git command helpers</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;└── <span class="folder">tools/</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├── <span class="file">index.js</span> <span class="comment"># Tool registry</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├── <span class="file">listRepos.js</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├── <span class="file">gitPull.js</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├── <span class="file">gitStatus.js</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├── <span class="file">getBranch.js</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├── <span class="file">getCommits.js</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├── <span class="file">gitCommit.js</span><br>
      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└── <span class="file">checkLocalChanges.js</span>
    </div>
  </div>

  <!-- Workflow Page -->
  <div class="page">
    <h1>Workflow: How It Works</h1>

    <div class="flow-container">
      <div class="flow-step">
        <div class="flow-number">1</div>
        <div class="flow-content">
          <h4>User Input</h4>
          <p>User types a command like "pull all repos" or "show status of bms projects"</p>
        </div>
      </div>
      <div class="flow-arrow">↓</div>

      <div class="flow-step">
        <div class="flow-number">2</div>
        <div class="flow-content">
          <h4>Store in Chat History</h4>
          <p>Message added to chatHistory via remember() function for context</p>
        </div>
      </div>
      <div class="flow-arrow">↓</div>

      <div class="flow-step">
        <div class="flow-number">3</div>
        <div class="flow-content">
          <h4>Build System Prompt</h4>
          <p>Creates instructions including agent identity, available repos list, and rules</p>
        </div>
      </div>
      <div class="flow-arrow">↓</div>

      <div class="flow-step">
        <div class="flow-number">4</div>
        <div class="flow-content">
          <h4>Send to AI Provider</h4>
          <p>System prompt + chat history sent to Groq or OpenAI with tool definitions</p>
        </div>
      </div>
      <div class="flow-arrow">↓</div>

      <div class="flow-step">
        <div class="flow-number">5</div>
        <div class="flow-content">
          <h4>LLM Response</h4>
          <p>Returns either <code>tool_calls</code> (wants to use tools) or <code>content</code> (final answer)</p>
        </div>
      </div>
      <div class="flow-arrow">↓</div>

      <div class="flow-step">
        <div class="flow-number">6</div>
        <div class="flow-content">
          <h4>Execute or Display</h4>
          <p>If tools requested: execute and loop back to step 4. If content: display answer and exit.</p>
        </div>
      </div>
    </div>
  </div>

  <!-- Visual Diagram Page -->
  <div class="page">
    <h1>Visual Flow Diagram</h1>

    <div class="diagram">
┌─────────────────────────────────────────────────────────────────────┐
│                          <span class="highlight">USER INPUT</span>                                │
│                   "show status of all repos"                        │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       <span class="action">AGENT LOOP STARTS</span>                            │
│    • Add user message to chatHistory                                │
│    • Build system prompt with repo list                             │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  <span class="action">SEND TO AI PROVIDER</span>                               │
│       [Groq] or [OpenAI] based on AI_PROVIDER setting               │
│    [system prompt] + [chat history] + [tool definitions]            │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │
                                  ▼
                        ┌─────────────────┐
                        │  <span class="decision">LLM RESPONSE</span>   │
                        └────────┬────────┘
                                 │
                 ┌───────────────┴───────────────┐
                 │                               │
                 ▼                               ▼
      ┌──────────────────┐            ┌──────────────────┐
      │   <span class="decision">tool_calls?</span>     │            │    <span class="decision">content?</span>      │
      │   (wants tool)   │            │  (final answer)  │
      └────────┬─────────┘            └────────┬─────────┘
               │                               │
               ▼                               ▼
      ┌──────────────────┐            ┌──────────────────┐
      │  <span class="action">EXECUTE TOOL</span>    │            │  <span class="highlight">DISPLAY ANSWER</span>  │
      │  • git_status()  │            │  to user         │
      │  • Add result    │            │                  │
      └────────┬─────────┘            └────────┬─────────┘
               │                               │
               │ (loop back)                   │
               ▼                               ▼
      ┌──────────────────┐            ┌──────────────────┐
      │  SEND TO AI      │            │      <span class="highlight">DONE</span>        │
      │  (with result)   │            │                  │
      └──────────────────┘            └──────────────────┘
    </div>

    <div class="info-box">
      <strong>ReAct Pattern:</strong> The loop can iterate up to 10 times (configurable).
      Each iteration allows the AI to think, act (call tools), and observe results before deciding the next step.
    </div>
  </div>

  <!-- AI Providers Page -->
  <div class="page">
    <h1>AI Providers</h1>
    <p>The agent supports two AI providers. Switch between them using the <code>AI_PROVIDER</code> environment variable.</p>

    <div class="provider-card groq">
      <div class="provider-header">
        <div class="provider-logo">G</div>
        <div>
          <h3 style="margin:0">Groq</h3>
          <span style="color:#718096;font-size:10pt">Default Provider</span>
        </div>
      </div>
      <table style="margin:0">
        <tr><td><strong>Model</strong></td><td>llama-3.3-70b-versatile</td></tr>
        <tr><td><strong>Speed</strong></td><td>Very fast (LPU inference)</td></tr>
        <tr><td><strong>Cost</strong></td><td>Free tier available</td></tr>
        <tr><td><strong>API Key</strong></td><td>GROQ_API_KEY</td></tr>
        <tr><td><strong>Get Key</strong></td><td>https://console.groq.com/keys</td></tr>
      </table>
    </div>

    <div class="provider-card openai">
      <div class="provider-header">
        <div class="provider-logo">O</div>
        <div>
          <h3 style="margin:0">OpenAI</h3>
          <span style="color:#718096;font-size:10pt">Alternative Provider</span>
        </div>
      </div>
      <table style="margin:0">
        <tr><td><strong>Model</strong></td><td>gpt-4o-mini (or gpt-4o, gpt-3.5-turbo)</td></tr>
        <tr><td><strong>Speed</strong></td><td>Standard</td></tr>
        <tr><td><strong>Cost</strong></td><td>Pay per token</td></tr>
        <tr><td><strong>API Key</strong></td><td>OPENAI_API_KEY</td></tr>
        <tr><td><strong>Get Key</strong></td><td>https://platform.openai.com/api-keys</td></tr>
      </table>
    </div>

    <h2>Switching Providers</h2>
    <pre><code><span class="code-comment"># In .env file:</span>
<span class="code-keyword">AI_PROVIDER</span>=<span class="code-string">groq</span>     <span class="code-comment"># Use Groq (default)</span>
<span class="code-keyword">AI_PROVIDER</span>=<span class="code-string">openai</span>   <span class="code-comment"># Use OpenAI</span>

<span class="code-comment"># Or via command line:</span>
<span class="code-keyword">AI_PROVIDER</span>=<span class="code-string">openai</span> node agent.js</code></pre>
  </div>

  <!-- Tools Reference Page -->
  <div class="page">
    <h1>Available Tools</h1>

    <table>
      <tr>
        <th>Tool Name</th>
        <th>Description</th>
        <th>Parameters</th>
      </tr>
      <tr>
        <td><code>list_repos</code></td>
        <td>Lists all git repositories with current branch names</td>
        <td>filter (optional)</td>
      </tr>
      <tr>
        <td><code>git_pull</code></td>
        <td>Pulls latest changes from remote</td>
        <td>filter (optional)</td>
      </tr>
      <tr>
        <td><code>git_status</code></td>
        <td>Shows working tree status</td>
        <td>filter (optional)</td>
      </tr>
      <tr>
        <td><code>get_branch</code></td>
        <td>Gets current branch name</td>
        <td>filter (optional)</td>
      </tr>
      <tr>
        <td><code>get_commits</code></td>
        <td>Shows recent commit history</td>
        <td>filter, count (optional)</td>
      </tr>
      <tr>
        <td><code>git_commit</code></td>
        <td>Stages and commits changes</td>
        <td>filter (required), message (required)</td>
      </tr>
      <tr>
        <td><code>check_local_changes</code></td>
        <td>Checks uncommitted/unpushed changes</td>
        <td>filter (optional)</td>
      </tr>
    </table>

    <div class="info-box success">
      <strong>Filter Parameter:</strong> Use an empty string to match all repos, or provide a substring to filter.
      Example: <code>"bms"</code> matches <code>bms-web</code>, <code>bms-api</code>, etc.
    </div>

    <h2>Configuration</h2>
    <pre><code><span class="code-comment">// config.js</span>
{
  <span class="code-keyword">provider</span>: <span class="code-string">"groq"</span>,              <span class="code-comment">// or "openai"</span>
  <span class="code-keyword">githubDir</span>: <span class="code-string">"~/Documents/github"</span>, <span class="code-comment">// Your repos location</span>
  <span class="code-keyword">maxSteps</span>: <span class="code-string">10</span>,                  <span class="code-comment">// Max ReAct iterations</span>
  <span class="code-keyword">maxHistoryLength</span>: <span class="code-string">50</span>,          <span class="code-comment">// Chat memory limit</span>
  <span class="code-keyword">maxToolResultLength</span>: <span class="code-string">3000</span>,     <span class="code-comment">// Truncate long results</span>
}</code></pre>
  </div>

  <!-- Usage Examples Page -->
  <div class="page">
    <h1>Usage Examples</h1>

    <h2>Running the Agent</h2>
    <pre><code><span class="code-comment"># Single command mode</span>
node agent.js <span class="code-string">"pull all repos"</span>
node agent.js <span class="code-string">"show status of bms projects"</span>
node agent.js <span class="code-string">"what branches exist in auth-service?"</span>

<span class="code-comment"># Interactive chat mode</span>
node agent.js
<span class="code-keyword">></span> list all my repos
<span class="code-keyword">></span> pull the auth service
<span class="code-keyword">></span> what are the recent commits in bms-web?
<span class="code-keyword">></span> exit</code></pre>

    <h2>Example Conversation</h2>
    <div style="background:#f7fafc;border-radius:8px;padding:20px;font-family:'Fira Code',monospace;font-size:9pt;">
      <div style="color:#48bb78;margin-bottom:8px;"><strong>You:</strong> show me all repos with changes</div>
      <div style="color:#718096;margin-bottom:8px;">[Groq] Thinking...</div>
      <div style="color:#718096;margin-bottom:8px;">Using tool: check_local_changes</div>
      <div style="color:#718096;margin-bottom:8px;">[Groq] Thinking... (step 2)</div>
      <div style="color:#9f7aea;"><strong>Agent:</strong> Found 2 repos with uncommitted changes:<br>
      • bms-web: 3 modified files<br>
      • auth-service: 1 new file (untracked)</div>
    </div>

    <h2>Quick Reference</h2>
    <table>
      <tr><th>Action</th><th>Command</th></tr>
      <tr><td>Start chat</td><td><code>node agent.js</code></td></tr>
      <tr><td>Single command</td><td><code>node agent.js "your command"</code></td></tr>
      <tr><td>Use OpenAI</td><td><code>AI_PROVIDER=openai node agent.js</code></td></tr>
      <tr><td>Exit chat</td><td>Type <code>exit</code>, <code>quit</code>, or <code>bye</code></td></tr>
      <tr><td>Clear memory</td><td>Type <code>clear</code></td></tr>
    </table>

    <div class="footer">
      AI GitHub Agent Documentation | Multi-Provider Edition | Generated with Puppeteer
    </div>
  </div>

</body>
</html>
`;

async function generatePDF() {
  console.log("Launching browser...");
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();

  console.log("Rendering HTML...");
  await page.setContent(htmlContent, { waitUntil: "networkidle0" });

  console.log("Generating PDF...");
  await page.pdf({
    path: outputPath,
    format: "A4",
    printBackground: true,
    margin: { top: "0", right: "0", bottom: "0", left: "0" },
  });

  await browser.close();
  console.log("PDF generated: " + outputPath);
}

generatePDF().catch(console.error);
