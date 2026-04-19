const {
  EmbedBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ActionRowBuilder,
} = require("discord.js");

const games = new Map();

const ROLES = {
  MAFIA:     { name: "🔫 Mafia",      team: "mafia",  emoji: "🔫" },
  DON:       { name: "🤵 Don Mafia",  team: "mafia",  emoji: "🤵" },
  DETECTIVE: { name: "🕵️ Detektif",   team: "warga",  emoji: "🕵️" },
  DOCTOR:    { name: "💊 Dokter",      team: "warga",  emoji: "💊" },
  SHERIFF:   { name: "👮 Sipir",       team: "warga",  emoji: "👮" },
  CIVILIAN:  { name: "👤 Warga",       team: "warga",  emoji: "👤" },
};

function getRoles(count) {
  if (count === 4) return ["MAFIA", "DETECTIVE", "DOCTOR", "CIVILIAN"];
  if (count === 5) return ["MAFIA", "DON", "DETECTIVE", "DOCTOR", "CIVILIAN"];
  if (count === 6) return ["MAFIA", "DON", "DETECTIVE", "DOCTOR", "SHERIFF", "CIVILIAN"];
  if (count === 7) return ["MAFIA", "MAFIA", "DON", "DETECTIVE", "DOCTOR", "SHERIFF", "CIVILIAN"];
  const base = ["MAFIA", "MAFIA", "DON", "DETECTIVE", "DOCTOR", "SHERIFF"];
  for (let i = 6; i < count; i++) base.push("CIVILIAN");
  return base;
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
    nightActions: { mafiaVotes: new Map(), doctorSave: null, detectiveResult: null },
    dayTimer: null, nightTimer: null,
  };
  games.set(guildId, game);
  return game;
}

function getGame(guildId) { return games.get(guildId) || null; }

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
  if (!game) return;
  const ids  = [...game.players.keys()];
  const keys = shuffle(getRoles(ids.length));
  ids.forEach((id, i) => { game.players.get(id).role = keys[i]; });
}

function getAlivePlayers(game)        { return [...game.players.values()].filter(p => p.alive); }
function getPlayersByRole(game, role) { return [...game.players.values()].filter(p => p.role === role && p.alive); }
function getMafiaPlayers(game)        { return [...game.players.values()].filter(p => (p.role === "MAFIA" || p.role === "DON") && p.alive); }

function checkWin(game) {
  const alive  = getAlivePlayers(game);
  const mafia  = alive.filter(p => p.role === "MAFIA" || p.role === "DON");
  const others = alive.filter(p => p.role !== "MAFIA" && p.role !== "DON");
  if (mafia.length === 0)            return "warga";
  if (mafia.length >= others.length) return "mafia";
  return null;
}

function buildMenu(game, excludeId, customId, placeholder) {
  const opts = getAlivePlayers(game)
    .filter(p => p.id !== excludeId)
    .map(p => new StringSelectMenuOptionBuilder().setLabel(p.username).setValue(p.id));
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(placeholder).addOptions(opts)
  );
}

module.exports = {
  ROLES, createGame, getGame, deleteGame, addPlayer, assignRoles,
  getAlivePlayers, getPlayersByRole, getMafiaPlayers, checkWin, buildMenu,
};
