// ─── Werewolf Game Manager ────────────────────────────────────────────────────
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const games = new Map(); // guildId → game state

const ROLES = {
  WEREWOLF: { name: "🐺 Serigala", team: "serigala", emoji: "🐺" },
  VILLAGER: { name: "🧑 Warga", team: "warga", emoji: "🧑" },
  SEER: { name: "🔮 Peramal", team: "warga", emoji: "🔮" },
  DOCTOR: { name: "💉 Dokter", team: "warga", emoji: "💉" },
  HUNTER: { name: "🏹 Pemburu", team: "warga", emoji: "🏹" },
};

function getRoleDistribution(count) {
  if (count === 4) return ["WEREWOLF", "SEER", "DOCTOR", "VILLAGER"];
  if (count === 5) return ["WEREWOLF", "SEER", "DOCTOR", "VILLAGER", "VILLAGER"];
  if (count === 6) return ["WEREWOLF", "WEREWOLF", "SEER", "DOCTOR", "VILLAGER", "VILLAGER"];
  if (count === 7) return ["WEREWOLF", "WEREWOLF", "SEER", "DOCTOR", "HUNTER", "VILLAGER", "VILLAGER"];
  if (count >= 8) {
    const roles = ["WEREWOLF", "WEREWOLF", "WEREWOLF", "SEER", "DOCTOR", "HUNTER"];
    for (let i = 6; i < count; i++) roles.push("VILLAGER");
    return roles;
  }
  return [];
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
    guildId,
    channelId,
    hostId,
    phase: "lobby", // lobby | night | day | ended
    players: new Map(), // userId → { id, tag, role, alive, protected, investigated }
    round: 0,
    votes: new Map(), // voterId → targetId
    nightActions: {}, // { wwTarget, doctorSave, seerCheck }
    dayTimer: null,
    nightTimer: null,
  };
  games.set(guildId, game);
  return game;
}

function getGame(guildId) {
  return games.get(guildId) || null;
}

function deleteGame(guildId) {
  const g = games.get(guildId);
  if (g?.dayTimer) clearTimeout(g.dayTimer);
  if (g?.nightTimer) clearTimeout(g.nightTimer);
  games.delete(guildId);
}

function addPlayer(guildId, user) {
  const game = getGame(guildId);
  if (!game || game.phase !== "lobby") return false;
  if (game.players.has(user.id)) return "sudah";
  game.players.set(user.id, {
    id: user.id,
    tag: user.tag,
    username: user.username,
    role: null,
    alive: true,
    protected: false,
    investigated: false,
  });
  return true;
}

function assignRoles(guildId) {
  const game = getGame(guildId);
  if (!game) return false;
  const playerIds = [...game.players.keys()];
  const roleKeys = shuffle(getRoleDistribution(playerIds.length));
  playerIds.forEach((id, i) => {
    game.players.get(id).role = roleKeys[i];
  });
  return true;
}

function getAlivePlayers(game) {
  return [...game.players.values()].filter((p) => p.alive);
}

function getPlayersByRole(game, roleKey) {
  return [...game.players.values()].filter((p) => p.role === roleKey && p.alive);
}

function checkWinCondition(game) {
  const alive = getAlivePlayers(game);
  const wolves = alive.filter((p) => p.role === "WEREWOLF");
  const villagers = alive.filter((p) => p.role !== "WEREWOLF");
  if (wolves.length === 0) return "warga";
  if (wolves.length >= villagers.length) return "serigala";
  return null;
}

function buildPhaseEmbed(game, title, description, color = 0x5865f2) {
  const alive = getAlivePlayers(game);
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .addFields({
      name: `👥 Pemain Hidup (${alive.length})`,
      value: alive.map((p) => `• ${p.username}`).join("\n") || "—",
    })
    .setFooter({ text: `Ronde ${game.round} • Werewolf Game` })
    .setTimestamp();
}

module.exports = {
  ROLES,
  createGame,
  getGame,
  deleteGame,
  addPlayer,
  assignRoles,
  getAlivePlayers,
  getPlayersByRole,
  checkWinCondition,
  buildPhaseEmbed,
  getRoleDistribution,
};
