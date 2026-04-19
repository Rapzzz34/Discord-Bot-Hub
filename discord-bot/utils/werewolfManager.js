const { EmbedBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ActionRowBuilder } = require("discord.js");

const games = new Map();

const ROLES = {
  WEREWOLF: { name: "🐺 Serigala", team: "serigala", emoji: "🐺" },
  VILLAGER: { name: "🧑 Warga", team: "warga", emoji: "🧑" },
  SEER:     { name: "🔮 Peramal", team: "warga", emoji: "🔮" },
  DOCTOR:   { name: "💉 Dokter",  team: "warga", emoji: "💉" },
  HUNTER:   { name: "🏹 Pemburu", team: "warga", emoji: "🏹" },
};

function getRoleDistribution(count) {
  if (count === 4) return ["WEREWOLF", "SEER", "DOCTOR", "VILLAGER"];
  if (count === 5) return ["WEREWOLF", "SEER", "DOCTOR", "VILLAGER", "VILLAGER"];
  if (count === 6) return ["WEREWOLF", "WEREWOLF", "SEER", "DOCTOR", "VILLAGER", "VILLAGER"];
  if (count === 7) return ["WEREWOLF", "WEREWOLF", "SEER", "DOCTOR", "HUNTER", "VILLAGER", "VILLAGER"];
  const roles = ["WEREWOLF", "WEREWOLF", "WEREWOLF", "SEER", "DOCTOR", "HUNTER"];
  for (let i = 6; i < count; i++) roles.push("VILLAGER");
  return roles;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createGame(guildId, channelId, hostId) {
  const game = {
    guildId, channelId, hostId,
    phase: "lobby",
    players: new Map(),
    round: 0,
    votes: new Map(),
    nightActions: { wwVotes: new Map(), doctorSave: null, seerResult: null },
    dayTimer: null,
    nightTimer: null,
  };
  games.set(guildId, game);
  return game;
}

function getGame(guildId)   { return games.get(guildId) || null; }
function getGameByDM(userId) {
  for (const game of games.values()) {
    if (game.players.has(userId)) return game;
  }
  return null;
}

function deleteGame(guildId) {
  const g = games.get(guildId);
  if (g?.dayTimer)   clearTimeout(g.dayTimer);
  if (g?.nightTimer) clearTimeout(g.nightTimer);
  games.delete(guildId);
}

function addPlayer(guildId, user) {
  const game = getGame(guildId);
  if (!game || game.phase !== "lobby") return false;
  if (game.players.has(user.id)) return "sudah";
  game.players.set(user.id, {
    id: user.id, tag: user.tag, username: user.username,
    role: null, alive: true,
  });
  return true;
}

function assignRoles(guildId) {
  const game = getGame(guildId);
  if (!game) return false;
  const ids   = [...game.players.keys()];
  const keys  = shuffle(getRoleDistribution(ids.length));
  ids.forEach((id, i) => { game.players.get(id).role = keys[i]; });
  return true;
}

function getAlivePlayers(game)          { return [...game.players.values()].filter(p => p.alive); }
function getPlayersByRole(game, role)   { return [...game.players.values()].filter(p => p.role === role && p.alive); }

function checkWinCondition(game) {
  const alive   = getAlivePlayers(game);
  const wolves  = alive.filter(p => p.role === "WEREWOLF");
  const others  = alive.filter(p => p.role !== "WEREWOLF");
  if (wolves.length === 0)            return "warga";
  if (wolves.length >= others.length) return "serigala";
  return null;
}

// ── Buat select menu daftar pemain ───────────────────────────────────────────
function buildPlayerMenu(game, excludeId, customId, placeholder) {
  const options = getAlivePlayers(game)
    .filter(p => p.id !== excludeId)
    .map(p => new StringSelectMenuOptionBuilder().setLabel(p.username).setValue(p.id));

  const menu = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(placeholder)
    .addOptions(options);

  return new ActionRowBuilder().addComponents(menu);
}

module.exports = {
  ROLES, createGame, getGame, getGameByDM, deleteGame,
  addPlayer, assignRoles, getAlivePlayers, getPlayersByRole,
  checkWinCondition, buildPlayerMenu, getRoleDistribution,
};
