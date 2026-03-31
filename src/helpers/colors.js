const colors = {
  green: "\x1b[92m",
  red: "\x1b[91m",
  yellow: "\x1b[93m",
  cyan: "\x1b[96m",
  magenta: "\x1b[95m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  end: "\x1b[0m",
};

// Prints text with 2-space indent
const log = (text) => console.log(`  ${text}`);

// Wraps text in color codes
const paint = (text, colorCode) => `${colorCode}${text}${colors.end}`;

// Convenience methods for common colors
const success = (text) => paint(text, colors.green);
const error = (text) => paint(text, colors.red);
const warn = (text) => paint(text, colors.yellow);
const info = (text) => paint(text, colors.cyan);
const highlight = (text) => paint(text, colors.magenta + colors.bold);
const dim = (text) => paint(text, colors.dim);

module.exports = {
  colors,
  log,
  paint,
  success,
  error,
  warn,
  info,
  highlight,
  dim,
};
