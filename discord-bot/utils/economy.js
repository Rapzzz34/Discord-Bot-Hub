const fs   = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "../data/economy.json");

function load() {
  try { return JSON.parse(fs.readFileSync(DATA, "utf8")); } catch { return {}; }
}
function save(data) {
  fs.writeFileSync(DATA, JSON.stringify(data, null, 2));
}

function getUser(userId) {
  const data = load();
  if (!data[userId]) data[userId] = { xp: 0, level: 0, coins: 0, lastDaily: 0, username: "" };
  return data[userId];
}

function addXP(userId, username, amount) {
  const data = load();
  if (!data[userId]) data[userId] = { xp: 0, level: 0, coins: 0, lastDaily: 0, username };
  data[userId].username = username;
  data[userId].xp += amount;

  let leveledUp = false;
  let newLevel   = 0;
  while (data[userId].xp >= xpNeeded(data[userId].level)) {
    data[userId].xp -= xpNeeded(data[userId].level);
    data[userId].level++;
    data[userId].coins += data[userId].level * 50;
    leveledUp = true;
    newLevel   = data[userId].level;
  }
  save(data);
  return { user: data[userId], leveledUp, newLevel };
}

function addCoins(userId, amount) {
  const data = load();
  if (!data[userId]) data[userId] = { xp: 0, level: 0, coins: 0, lastDaily: 0, username: "" };
  data[userId].coins += amount;
  save(data);
  return data[userId];
}

function xpNeeded(level) { return (level + 1) * 100; }

function setLastDaily(userId) {
  const data = load();
  if (!data[userId]) data[userId] = { xp: 0, level: 0, coins: 0, lastDaily: 0, username: "" };
  data[userId].lastDaily = Date.now();
  save(data);
}

function getLeaderboard(type = "level") {
  const data  = load();
  return Object.entries(data)
    .map(([id, u]) => ({ id, ...u }))
    .sort((a, b) => type === "coins" ? b.coins - a.coins : (b.level !== a.level ? b.level - a.level : b.xp - a.xp))
    .slice(0, 10);
}

module.exports = { getUser, addXP, addCoins, setLastDaily, getLeaderboard, xpNeeded };
