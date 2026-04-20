const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs   = require("fs");
const path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const activeGames = new Map(); // channelId → game state

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sambungkata")
    .setDescription("🔤 Game sambung kata bergiliran!")
    .addSubcommand(s =>
      s.setName("mulai").setDescription("Buka sesi bergabung untuk sambung kata")),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid))
      return interaction.reply({ content: "❌ Game sudah aktif di channel ini!", ephemeral: true });

    // ── Fase join (45 detik) ──────────────────────────────────────────────────
    const joinPlayers = new Set();
    joinPlayers.add(interaction.user.id);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("sk_join").setLabel("✋ Ikut Main!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("sk_start").setLabel("▶️ Mulai Sekarang").setStyle(ButtonStyle.Primary),
    );

    const joinEmbed = () =>
      new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle("🔤 SAMBUNG KATA — Sesi Terbuka!")
        .setDescription(
          `Klik **✋ Ikut Main!** untuk bergabung.\n` +
          `Butuh minimal **2 pemain**. Klik **▶️ Mulai Sekarang** kalau sudah siap!\n\n` +
          `**Pemain (${joinPlayers.size}):**\n` +
          [...joinPlayers].map(id => `<@${id}>`).join("  ") +
          `\n\n⏳ Sesi tutup otomatis dalam **45 detik**`
        )
        .setFooter({ text: "Aturan: Kata berikut harus diawali huruf terakhir kata sebelumnya" });

    const joinMsg = await interaction.reply({ embeds: [joinEmbed()], components: [row], fetchReply: true });

    const collector = joinMsg.createMessageComponentCollector({ time: 45_000 });
    let started = false;

    const startGame = async () => {
      if (started) return;
      started = true;
      collector.stop("manual");

      if (joinPlayers.size < 2) {
        await joinMsg.edit({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("❌ Kurang pemain!").setDescription("Minimal 2 pemain buat main sambung kata.")], components: [] });
        return;
      }

      runGame(cid, interaction.channel, [...joinPlayers], joinMsg);
    };

    collector.on("collect", async btn => {
      if (btn.customId === "sk_join") {
        joinPlayers.add(btn.user.id);
        await btn.update({ embeds: [joinEmbed()], components: [row] });
      } else if (btn.customId === "sk_start") {
        await btn.deferUpdate();
        await startGame();
      }
    });

    collector.on("end", async (_, reason) => {
      if (reason !== "manual") await startGame();
    });
  },
};

// ── Fungsi utama game bergiliran ──────────────────────────────────────────────
async function runGame(cid, channel, players, joinMsg) {
  const starters = ["MAKAN","BUKU","SAPI","IKAN","NASI","DURIAN","NAMA","ANGIN","NANAS","ROTI","TOPI","INTAN","NANAS","SAPU","ULAT"];
  const firstWord = starters[Math.floor(Math.random() * starters.length)];

  // Acak urutan pemain
  players = players.sort(() => Math.random() - 0.5);

  const game = {
    players,           // array userId dalam urutan giliran
    alive: new Set(players),
    idx: 0,            // indeks giliran saat ini
    kata: firstWord,
    used: new Set([firstWord]),
    scores: {},
    turnTimeout: null,
  };
  activeGames.set(cid, game);

  const turnEmbed = (extra = "") =>
    new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("🔤 SAMBUNG KATA — Giliran")
      .setDescription(
        `Kata saat ini: **${game.kata}**\n` +
        `Huruf berikutnya: **${game.kata.slice(-1).toUpperCase()}**\n\n` +
        `🎯 Giliran: <@${game.players[game.idx]}>\n` +
        (extra ? `\n${extra}\n` : "") +
        `\n**Pemain aktif:** ${[...game.alive].map(id => `<@${id}>`).join(", ")}` +
        `\n**Skor:** ${Object.entries(game.scores).sort(([,a],[,b])=>b-a).slice(0,5).map(([id,sc])=>`<@${id}> ${sc}✅`).join("  ") || "—"}`
      )
      .setFooter({ text: "30 detik untuk menjawab • Kata yang sama/salah huruf = gugur" });

  // Edit pesan join jadi pesan game
  await joinMsg.edit({ embeds: [turnEmbed()], components: [] });

  const scheduleTimeout = () => {
    if (game.turnTimeout) clearTimeout(game.turnTimeout);
    game.turnTimeout = setTimeout(() => eliminatePlayer(channel, game, cid, joinMsg, "⏰ Waktu habis!"), 30_000);
  };

  scheduleTimeout();

  // Collector: hanya terima dari pemain yang gilirannya
  const msgCol = channel.createMessageCollector({
    filter: m => !m.author.bot && game.alive.has(m.author.id),
    time: 30 * 60 * 1000,
  });

  game.msgCol = msgCol;

  msgCol.on("collect", async msg => {
    const g = activeGames.get(cid);
    if (!g) return;

    const currentPlayer = g.players[g.idx];

    // Kalau bukan giliran dia → reaksi saja, jangan ganggu
    if (msg.author.id !== currentPlayer) {
      msg.react("⏳").catch(() => {});
      return;
    }

    const word = msg.content.toUpperCase().trim().replace(/\s+/g, "");
    if (word.length < 2 || !/^[A-Z]+$/.test(word)) return;

    // Cek huruf awal
    if (word[0] !== g.kata.slice(-1).toUpperCase()) {
      await msg.react("❌");
      await eliminatePlayer(channel, g, cid, joinMsg, `❌ <@${msg.author.id}> salah huruf! Harus diawali **${g.kata.slice(-1).toUpperCase()}**`);
      return;
    }

    // Cek kata sudah dipakai
    if (g.used.has(word)) {
      await msg.react("❌");
      await eliminatePlayer(channel, g, cid, joinMsg, `❌ <@${msg.author.id}> kata **${word}** sudah dipakai!`);
      return;
    }

    // Benar!
    g.used.add(word);
    g.kata = word;
    g.scores[msg.author.id] = (g.scores[msg.author.id] || 0) + 1;
    await msg.react("✅");

    // Giliran berikutnya
    nextTurn(g, channel, cid, joinMsg, scheduleTimeout);
  });
}

function nextTurn(g, channel, cid, joinMsg, scheduleTimeout) {
  // Cari pemain hidup berikutnya
  const alivePlayers = g.players.filter(p => g.alive.has(p));
  if (alivePlayers.length < 2) {
    endGame(channel, g, cid);
    return;
  }
  let next = (g.idx + 1) % g.players.length;
  while (!g.alive.has(g.players[next])) {
    next = (next + 1) % g.players.length;
  }
  g.idx = next;

  const turnEmbed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("🔤 SAMBUNG KATA — Giliran")
    .setDescription(
      `Kata saat ini: **${g.kata}**\n` +
      `Huruf berikutnya: **${g.kata.slice(-1).toUpperCase()}**\n\n` +
      `🎯 Giliran: <@${g.players[g.idx]}>\n\n` +
      `**Pemain aktif:** ${[...g.alive].map(id => `<@${id}>`).join(", ")}` +
      `\n**Skor:** ${Object.entries(g.scores).sort(([,a],[,b])=>b-a).slice(0,5).map(([id,sc])=>`<@${id}> ${sc}✅`).join("  ") || "—"}`
    )
    .setFooter({ text: "30 detik untuk menjawab" });

  joinMsg.edit({ embeds: [turnEmbed], components: [] }).catch(() => {});
  scheduleTimeout();
}

async function eliminatePlayer(channel, g, cid, joinMsg, reason) {
  const current = g.players[g.idx];
  g.alive.delete(current);

  const alivePlayers = g.players.filter(p => g.alive.has(p));
  if (alivePlayers.length < 2) {
    await endGame(channel, g, cid, reason);
    return;
  }

  // Cari giliran berikutnya
  let next = (g.idx + 1) % g.players.length;
  while (!g.alive.has(g.players[next])) {
    next = (next + 1) % g.players.length;
  }
  g.idx = next;

  const embed = new EmbedBuilder()
    .setColor(0xfee75c)
    .setTitle("💀 Pemain Gugur!")
    .setDescription(
      `${reason}\n\n` +
      `Kata saat ini: **${g.kata}**\n` +
      `Huruf berikutnya: **${g.kata.slice(-1).toUpperCase()}**\n\n` +
      `🎯 Giliran: <@${g.players[g.idx]}>\n\n` +
      `**Pemain aktif:** ${alivePlayers.map(id => `<@${id}>`).join(", ")}` +
      `\n**Skor:** ${Object.entries(g.scores).sort(([,a],[,b])=>b-a).slice(0,5).map(([id,sc])=>`<@${id}> ${sc}✅`).join("  ") || "—"}`
    )
    .setFooter({ text: "30 detik untuk menjawab" });

  joinMsg.edit({ embeds: [embed], components: [] }).catch(() => {});

  if (g.turnTimeout) clearTimeout(g.turnTimeout);
  g.turnTimeout = setTimeout(() => eliminatePlayer(channel, g, cid, joinMsg, "⏰ Waktu habis!"), 30_000);
}

async function endGame(channel, g, cid, extra = "") {
  if (g.turnTimeout) clearTimeout(g.turnTimeout);
  if (g.msgCol) g.msgCol.stop();
  activeGames.delete(cid);

  const scores = Object.entries(g.scores).sort(([, a], [, b]) => b - a);
  const winner = [...g.alive][0] || (scores[0]?.[0]);

  // Beri koin
  let econ = {};
  try { econ = JSON.parse(fs.readFileSync(DATA, "utf8")); } catch {}
  scores.forEach(([uid], i) => {
    if (!econ[uid]) econ[uid] = { coins: 0 };
    const reward = [150, 80, 40][i] || 10;
    econ[uid].coins = (econ[uid].coins || 0) + reward;
  });
  if (winner && !scores.find(([id]) => id === winner)) {
    if (!econ[winner]) econ[winner] = { coins: 0 };
    econ[winner].coins = (econ[winner].coins || 0) + 150;
  }
  try { fs.writeFileSync(DATA, JSON.stringify(econ, null, 2)); } catch {}

  const medals = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣"];
  const desc = scores.slice(0, 5).map(([uid, sc], i) => `${medals[i]} <@${uid}> — ${sc} kata`).join("\n");

  await channel.send({
    embeds: [new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle("🏆 SAMBUNG KATA SELESAI!")
      .setDescription(
        (extra ? `${extra}\n\n` : "") +
        (winner ? `👑 **Pemenang: <@${winner}>!**\n\n` : "") +
        (desc || "Tidak ada skor.") +
        `\n\n🪙 Koin sudah dibagikan!`
      )],
  });
}
