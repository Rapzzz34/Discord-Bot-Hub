const fs = require("fs");
const path = require("path");

const CONFIG_FILE = path.join(__dirname, "../data/config.json");

function ensureDir() {
  const dir = path.dirname(CONFIG_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function loadConfig(guildId) {
  ensureDir();
  if (!fs.existsSync(CONFIG_FILE)) return {};
  try {
    const all = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
    return all[guildId] || {};
  } catch { return {}; }
}

function saveConfig(guildId, data) {
  ensureDir();
  let all = {};
  if (fs.existsSync(CONFIG_FILE)) {
    try { all = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch {}
  }
  all[guildId] = { ...(all[guildId] || {}), ...data };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(all, null, 2));
}

const getConfig = loadConfig;
module.exports = { loadConfig, saveConfig, getConfig };
