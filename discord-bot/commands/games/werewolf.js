const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const {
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
} = require("../../utils/werewolfManager");

// ─── Helper: kirim ke channel ────────────────────────────────────────────────
async function sendToChannel(guild, channelId, payload) {
  try {
    const ch = guild.channels.cache.get(channelId);
    if (ch) await ch.send(payload);
  } catch {}
}

// ─── Helper: DM role ke pemain ───────────────────────────────────────────────
async function dmRole(guild, player) {
  try {
    const member = await guild.members.fetch(player.id);
    const role = ROLES[player.role];
    const desc =
      player.role === "WEREWOLF"
        ? "Kamu adalah **Serigala**! 🐺\nTujuanmu: bunuh warga sampai serigala mayoritas.\nMalam ini, vote siapa yang akan dibunuh dengan `/werewolf bunuh @player`."
        : player.role === "SEER"
        ? "Kamu adalah **Peramal**! 🔮\nKamu bisa cek apakah seseorang serigala atau tidak.\nMalam ini, gunakan `/werewolf cek @player`."
        : player.role === "DOCTOR"
        ? "Kamu adalah **Dokter**! 💉\nKamu bisa selamatkan satu orang setiap malam.\nMalam ini, gunakan `/werewolf lindungi @player`."
        : player.role === "HUNTER"
        ? "Kamu adalah **Pemburu**! 🏹\nJika kamu mati, kamu bisa membunuh satu orang sebelum mati.\nBersiaplah!"
        : "Kamu adalah **Warga Biasa**! 🧑\nTujuanmu: temukan siapa serigalanya dan eliminasi mereka di siang hari.";
    await member.send({
      embeds: [
        new EmbedBuilder()
          .setColor(player.role === "WEREWOLF" ? 0xed4245 : 0x57f287)
          .setTitle(`🎮 Peranmu: ${role.name}`)
          .setDescription(desc)
          .setFooter({ text: "Jaga rahasiamu! Jangan bilang peranmu ke siapapun." }),
      ],
    });
  } catch {
    // DM gagal (user blokir DM)
  }
}

// ─── Fase Malam ──────────────────────────────────────────────────────────────
async function startNight(game, guild) {
  game.phase = "night";
  game.round++;
  game.nightActions = { wwTarget: null, doctorSave: null, seerResult: null };

  const alive = getAlivePlayers(game);
  await sendToChannel(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0x2c2f33)
        .setTitle(`🌙 Malam Ronde ${game.round} — Semua Tertidur...`)
        .setDescription(
          "Desa tertidur... tapi ada yang bergerak di kegelapan.\n\n" +
          "**🐺 Serigala** — `/werewolf bunuh @player`\n" +
          "**🔮 Peramal** — `/werewolf cek @player`\n" +
          "**💉 Dokter** — `/werewolf lindungi @player`\n\n" +
          "⏰ Malam berakhir dalam **60 detik** atau ketika semua aksi selesai."
        )
        .addFields({
          name: "😴 Pemain Tidur",
          value: alive.map((p) => `• ${p.username}`).join("\n"),
        })
        .setFooter({ text: `Ronde ${game.round} • Werewolf` }),
    ],
  });

  // DM instruksi ke semua peran khusus
  const wolves = getPlayersByRole(game, "WEREWOLF");
  const doctors = getPlayersByRole(game, "DOCTOR");
  const seers = getPlayersByRole(game, "SEER");

  for (const p of [...wolves, ...doctors, ...seers]) {
    try {
      const member = await guild.members.fetch(p.id);
      const alive2 = getAlivePlayers(game).filter((x) => x.id !== p.id);
      const listPemain = alive2.map((x) => x.username).join(", ");

      let instruksi;
      if (p.role === "WEREWOLF")
        instruksi = `🐺 **Kamu Serigala!** Pilih korban malam ini.\nPemain hidup: **${listPemain}**\nKetik di channel server: \`/werewolf bunuh @player\``;
      else if (p.role === "DOCTOR")
        instruksi = `💉 **Kamu Dokter!** Siapa yang akan kamu selamatkan malam ini?\nPemain hidup: **${listPemain}**\nKetik di channel server: \`/werewolf lindungi @player\``;
      else
        instruksi = `🔮 **Kamu Peramal!** Siapa yang ingin kamu selidiki malam ini?\nPemain hidup: **${listPemain}**\nKetik di channel server: \`/werewolf cek @player\``;

      await member.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x2c2f33)
            .setTitle(`🌙 Ronde ${game.round} — Giliran Aksimu!`)
            .setDescription(instruksi),
        ],
      });
    } catch {}
  }

  // Timer malam 60 detik
  game.nightTimer = setTimeout(() => endNight(game, guild), 60_000);
}

// ─── Akhir Malam ─────────────────────────────────────────────────────────────
async function endNight(game, guild) {
  if (game.nightTimer) clearTimeout(game.nightTimer);
  if (game.phase !== "night") return;

  const { wwTarget, doctorSave } = game.nightActions;
  let korban = null;

  if (wwTarget) {
    const target = game.players.get(wwTarget);
    if (target && target.alive) {
      if (doctorSave === wwTarget) {
        await sendToChannel(guild, game.channelId, {
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle("🌅 Fajar Tiba!")
              .setDescription(
                "Semua warga terbangun dengan aman... Dokter berhasil menyelamatkan seseorang semalam! 💉✨\n\n" +
                "Tidak ada yang mati malam ini!"
              ),
          ],
        });
      } else {
        target.alive = false;
        korban = target;
        await sendToChannel(guild, game.channelId, {
          embeds: [
            new EmbedBuilder()
              .setColor(0xed4245)
              .setTitle("🌅 Fajar Tiba — Ada Korban!")
              .setDescription(
                `Semua warga terbangun... dan menemukan **${target.username}** tewas! 💀\n\n` +
                `Peran almarhum: **${ROLES[target.role].name}**\n\n` +
                "Diskusikan siapa pelakunya dan vote untuk eliminasi!"
              ),
          ],
        });
      }
    }
  } else {
    await sendToChannel(guild, game.channelId, {
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("🌅 Fajar Tiba!")
          .setDescription("Serigala tidak berhasil membunuh malam ini... Semua selamat! 😮"),
      ],
    });
  }

  // Cek menang
  const winner = checkWinCondition(game);
  if (winner) return endGame(game, guild, winner);

  // Mulai siang
  await startDay(game, guild);
}

// ─── Fase Siang ──────────────────────────────────────────────────────────────
async function startDay(game, guild) {
  game.phase = "day";
  game.votes.clear();

  const alive = getAlivePlayers(game);

  await sendToChannel(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0xfee75c)
        .setTitle(`☀️ Siang Ronde ${game.round} — Waktu Diskusi!`)
        .setDescription(
          "Waktunya berdiskusi dan mencari serigala! 🗣️\n\n" +
          "Gunakan `/werewolf vote @player` untuk memilih siapa yang akan dieliminasi.\n" +
          "⏰ Voting ditutup dalam **90 detik**!"
        )
        .addFields({
          name: `👥 Pemain Hidup (${alive.length})`,
          value: alive.map((p) => `• ${p.username}`).join("\n"),
        })
        .setFooter({ text: "Mayoritas suara menentukan siapa yang tereliminasi!" }),
    ],
  });

  // Timer siang 90 detik
  game.dayTimer = setTimeout(() => endDay(game, guild), 90_000);
}

// ─── Akhir Siang ─────────────────────────────────────────────────────────────
async function endDay(game, guild) {
  if (game.dayTimer) clearTimeout(game.dayTimer);
  if (game.phase !== "day") return;

  const votes = game.votes;
  const voteCount = new Map();

  for (const targetId of votes.values()) {
    voteCount.set(targetId, (voteCount.get(targetId) || 0) + 1);
  }

  if (voteCount.size === 0) {
    await sendToChannel(guild, game.channelId, {
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("🗳️ Voting Berakhir — Tidak Ada Vote!")
          .setDescription("Tidak ada yang divote. Tidak ada yang tereliminasi hari ini. Malam tiba..."),
      ],
    });
    return startNight(game, guild);
  }

  // Siapa yang paling banyak divote
  const sorted = [...voteCount.entries()].sort((a, b) => b[1] - a[1]);
  const [topId, topCount] = sorted[0];

  // Cek seri
  if (sorted.length > 1 && sorted[1][1] === topCount) {
    await sendToChannel(guild, game.channelId, {
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("🗳️ Voting Seri!")
          .setDescription("Suara terbagi rata, tidak ada yang tereliminasi hari ini. Malam tiba..."),
      ],
    });
    return startNight(game, guild);
  }

  const target = game.players.get(topId);
  if (!target || !target.alive) return startNight(game, guild);

  target.alive = false;

  const voteList = [...voteCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, c]) => {
      const p = game.players.get(id);
      return `• ${p?.username || id}: **${c} suara**`;
    })
    .join("\n");

  await sendToChannel(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0xff7f50)
        .setTitle("🗳️ Voting Berakhir!")
        .setDescription(
          `**${target.username}** dieliminasi oleh warga desa! ⚰️\n\nPerannya: **${ROLES[target.role].name}**`
        )
        .addFields({ name: "📊 Hasil Vote", value: voteList }),
    ],
  });

  // Cek menang
  const winner = checkWinCondition(game);
  if (winner) return endGame(game, guild, winner);

  await startNight(game, guild);
}

// ─── Selesai ─────────────────────────────────────────────────────────────────
async function endGame(game, guild, winner) {
  game.phase = "ended";
  const all = [...game.players.values()];
  const wolves = all.filter((p) => p.role === "WEREWOLF");
  const warga = all.filter((p) => p.role !== "WEREWOLF");

  await sendToChannel(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(winner === "warga" ? 0x57f287 : 0xed4245)
        .setTitle(winner === "warga" ? "🎉 WARGA MENANG!" : "🐺 SERIGALA MENANG!")
        .setDescription(
          winner === "warga"
            ? "Semua serigala berhasil dieliminasi! Desa aman kembali! 🏡✨"
            : "Serigala berhasil menguasai desa... warga tidak bisa melawan! 🌙"
        )
        .addFields(
          {
            name: "🐺 Serigala",
            value: wolves.map((p) => `• ${p.username}`).join("\n") || "—",
            inline: true,
          },
          {
            name: "🧑 Warga",
            value: warga.map((p) => `• ${p.username} (${ROLES[p.role].emoji})`).join("\n") || "—",
            inline: true,
          }
        )
        .setFooter({ text: `Game selesai ronde ${game.round}` }),
    ],
  });

  deleteGame(game.guildId);
}

// ─── Command Utama ────────────────────────────────────────────────────────────
module.exports = {
  data: new SlashCommandBuilder()
    .setName("werewolf")
    .setDescription("🐺 Main Werewolf — game sosial detektif!")
    .addSubcommand((sub) =>
      sub.setName("mulai").setDescription("🎮 Buat lobby game Werewolf baru")
    )
    .addSubcommand((sub) =>
      sub.setName("gabung").setDescription("🙋 Gabung ke lobby Werewolf")
    )
    .addSubcommand((sub) =>
      sub.setName("start").setDescription("▶️ Mulai game (host only, minimal 4 pemain)")
    )
    .addSubcommand((sub) =>
      sub.setName("status").setDescription("📊 Lihat status game sekarang")
    )
    .addSubcommand((sub) =>
      sub
        .setName("vote")
        .setDescription("🗳️ Vote eliminasi seseorang (siang hari)")
        .addUserOption((opt) =>
          opt.setName("target").setDescription("Siapa yang mau kamu vote?").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("bunuh")
        .setDescription("🐺 [Serigala] Bunuh seseorang malam ini")
        .addUserOption((opt) =>
          opt.setName("target").setDescription("Pilih korban").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("lindungi")
        .setDescription("💉 [Dokter] Lindungi seseorang malam ini")
        .addUserOption((opt) =>
          opt.setName("target").setDescription("Siapa yang mau diselamatkan?").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("cek")
        .setDescription("🔮 [Peramal] Cek apakah seseorang serigala")
        .addUserOption((opt) =>
          opt.setName("target").setDescription("Siapa yang mau dicek?").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub.setName("hentikan").setDescription("⏹️ Hentikan game (admin/host)")
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild;
    const user = interaction.user;

    // ── /werewolf mulai ─────────────────────────────────────────────────────
    if (sub === "mulai") {
      if (getGame(guild.id)) {
        return interaction.reply({ content: "❌ Sudah ada game yang berjalan! Selesaikan dulu.", ephemeral: true });
      }

      const game = createGame(guild.id, interaction.channelId, user.id);
      addPlayer(guild.id, user);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle("🐺 Lobby Werewolf Dibuka!")
            .setDescription(
              `**${user.username}** membuka game Werewolf!\n\n` +
              "Ketik `/werewolf gabung` untuk ikut!\n" +
              "Butuh minimal **4 pemain** untuk mulai.\n\n" +
              "Kalau sudah cukup, host ketik `/werewolf start`!"
            )
            .addFields(
              { name: "👥 Pemain (1)", value: `• ${user.username}` },
              {
                name: "📋 Pembagian Peran",
                value:
                  "4 pemain: 1 Serigala, 1 Peramal, 1 Dokter, 1 Warga\n" +
                  "5 pemain: 1 Serigala, 1 Peramal, 1 Dokter, 2 Warga\n" +
                  "6-7 pemain: 2 Serigala, 1 Peramal, 1 Dokter, ...\n" +
                  "8+ pemain: 3 Serigala, 1 Peramal, 1 Dokter, 1 Pemburu, ...",
              }
            )
            .setFooter({ text: "🎮 Werewolf • Detektif Desa" }),
        ],
      });
    }

    // ── /werewolf gabung ────────────────────────────────────────────────────
    if (sub === "gabung") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Belum ada lobby! Buat dulu dengan `/werewolf mulai`.", ephemeral: true });
      if (game.phase !== "lobby") return interaction.reply({ content: "❌ Game sudah berjalan!", ephemeral: true });

      const result = addPlayer(guild.id, user);
      if (result === "sudah") return interaction.reply({ content: "❌ Kamu sudah ada di lobby!", ephemeral: true });

      const players = [...game.players.values()];
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("✅ Bergabung ke Lobby!")
            .setDescription(`**${user.username}** bergabung ke game!`)
            .addFields({ name: `👥 Pemain (${players.length})`, value: players.map((p) => `• ${p.username}`).join("\n") })
            .setFooter({ text: `Butuh minimal 4 pemain • Sekarang: ${players.length}` }),
        ],
      });
    }

    // ── /werewolf start ─────────────────────────────────────────────────────
    if (sub === "start") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Belum ada lobby!", ephemeral: true });
      if (game.hostId !== user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({ content: "❌ Hanya host yang bisa memulai game!", ephemeral: true });
      }
      if (game.phase !== "lobby") return interaction.reply({ content: "❌ Game sudah berjalan!", ephemeral: true });
      if (game.players.size < 4) return interaction.reply({ content: `❌ Butuh minimal 4 pemain! Sekarang baru **${game.players.size}** orang.`, ephemeral: true });

      assignRoles(guild.id);

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle("🎮 Game Dimulai!")
            .setDescription(
              `**${game.players.size} pemain** siap bertanding!\n\n` +
              "Peran sudah dibagikan via DM. Cek DM kamu sekarang!\n\n" +
              "⚠️ Pastikan DM-mu terbuka agar bisa menerima instruksi malam hari!"
            )
            .addFields({
              name: "👥 Pemain",
              value: [...game.players.values()].map((p) => `• ${p.username}`).join("\n"),
            }),
        ],
      });

      // DM role ke semua pemain
      for (const player of game.players.values()) {
        await dmRole(guild, player);
      }

      // Mulai fase malam pertama
      await startNight(game, guild);
      return;
    }

    // ── /werewolf status ────────────────────────────────────────────────────
    if (sub === "status") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Tidak ada game yang berjalan.", ephemeral: true });

      const alive = getAlivePlayers(game);
      const dead = [...game.players.values()].filter((p) => !p.alive);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle(`📊 Status Game — ${game.phase === "night" ? "🌙 Malam" : game.phase === "day" ? "☀️ Siang" : "🏠 Lobby"} Ronde ${game.round}`)
            .addFields(
              { name: `👥 Hidup (${alive.length})`, value: alive.map((p) => `• ${p.username}`).join("\n") || "—", inline: true },
              { name: `💀 Mati (${dead.length})`, value: dead.map((p) => `• ${p.username} (${ROLES[p.role].emoji})`).join("\n") || "—", inline: true }
            )
            .setFooter({ text: "Werewolf • Detektif Desa" }),
        ],
      });
    }

    // ── /werewolf vote ──────────────────────────────────────────────────────
    if (sub === "vote") {
      const game = getGame(guild.id);
      if (!game || game.phase !== "day") return interaction.reply({ content: "❌ Voting hanya bisa dilakukan saat siang hari!", ephemeral: true });
      if (!game.players.has(user.id)) return interaction.reply({ content: "❌ Kamu bukan bagian dari game ini!", ephemeral: true });

      const voter = game.players.get(user.id);
      if (!voter.alive) return interaction.reply({ content: "❌ Pemain yang sudah mati tidak bisa vote!", ephemeral: true });

      const target = interaction.options.getUser("target");
      const targetPlayer = game.players.get(target.id);
      if (!targetPlayer || !targetPlayer.alive) return interaction.reply({ content: "❌ Target tidak valid atau sudah mati!", ephemeral: true });
      if (target.id === user.id) return interaction.reply({ content: "❌ Tidak bisa vote diri sendiri!", ephemeral: true });

      game.votes.set(user.id, target.id);

      // Cek semua sudah vote
      const alive = getAlivePlayers(game);
      const totalVotes = game.votes.size;

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xff7f50)
            .setTitle("🗳️ Vote Masuk!")
            .setDescription(`**${voter.username}** vote untuk eliminasi **${targetPlayer.username}**!`)
            .setFooter({ text: `Vote: ${totalVotes}/${alive.length}` }),
        ],
      });

      if (totalVotes >= alive.length) {
        clearTimeout(game.dayTimer);
        await endDay(game, guild);
      }
      return;
    }

    // ── /werewolf bunuh (Serigala) ──────────────────────────────────────────
    if (sub === "bunuh") {
      const game = getGame(guild.id);
      if (!game || game.phase !== "night") return interaction.reply({ content: "❌ Hanya bisa digunakan saat malam hari!", ephemeral: true });
      if (!game.players.has(user.id)) return interaction.reply({ content: "❌ Kamu bukan bagian dari game ini!", ephemeral: true });

      const player = game.players.get(user.id);
      if (player.role !== "WEREWOLF") return interaction.reply({ content: "❌ Hanya Serigala yang bisa menggunakan perintah ini!", ephemeral: true });
      if (!player.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });

      const target = interaction.options.getUser("target");
      const targetPlayer = game.players.get(target.id);
      if (!targetPlayer || !targetPlayer.alive) return interaction.reply({ content: "❌ Target tidak valid atau sudah mati!", ephemeral: true });
      if (target.id === user.id) return interaction.reply({ content: "❌ Tidak bisa membunuh diri sendiri!", ephemeral: true });
      if (targetPlayer.role === "WEREWOLF") return interaction.reply({ content: "❌ Tidak bisa membunuh sesama serigala!", ephemeral: true });

      game.nightActions.wwTarget = target.id;

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("🐺 Target Dipilih!")
            .setDescription(`Serigala memilih **${targetPlayer.username}** sebagai korban malam ini...`)
            .setFooter({ text: "Hasil akan diumumkan saat fajar tiba." }),
        ],
        ephemeral: true,
      });

      await checkNightComplete(game, guild);
      return;
    }

    // ── /werewolf lindungi (Dokter) ─────────────────────────────────────────
    if (sub === "lindungi") {
      const game = getGame(guild.id);
      if (!game || game.phase !== "night") return interaction.reply({ content: "❌ Hanya bisa digunakan saat malam hari!", ephemeral: true });

      const player = game.players.get(user.id);
      if (!player || player.role !== "DOCTOR") return interaction.reply({ content: "❌ Hanya Dokter yang bisa menggunakan perintah ini!", ephemeral: true });
      if (!player.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });

      const target = interaction.options.getUser("target");
      const targetPlayer = game.players.get(target.id);
      if (!targetPlayer || !targetPlayer.alive) return interaction.reply({ content: "❌ Target tidak valid!", ephemeral: true });

      game.nightActions.doctorSave = target.id;

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("💉 Pasien Dilindungi!")
            .setDescription(`Kamu memilih melindungi **${targetPlayer.username}** malam ini.`)
            .setFooter({ text: "Semoga pilihanmu tepat!" }),
        ],
        ephemeral: true,
      });

      await checkNightComplete(game, guild);
      return;
    }

    // ── /werewolf cek (Peramal) ─────────────────────────────────────────────
    if (sub === "cek") {
      const game = getGame(guild.id);
      if (!game || game.phase !== "night") return interaction.reply({ content: "❌ Hanya bisa digunakan saat malam hari!", ephemeral: true });

      const player = game.players.get(user.id);
      if (!player || player.role !== "SEER") return interaction.reply({ content: "❌ Hanya Peramal yang bisa menggunakan perintah ini!", ephemeral: true });
      if (!player.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });

      const target = interaction.options.getUser("target");
      const targetPlayer = game.players.get(target.id);
      if (!targetPlayer || !targetPlayer.alive) return interaction.reply({ content: "❌ Target tidak valid!", ephemeral: true });

      const isWolf = targetPlayer.role === "WEREWOLF";
      game.nightActions.seerResult = { checked: target.id, isWolf };

      try {
        const member = await guild.members.fetch(user.id);
        await member.send({
          embeds: [
            new EmbedBuilder()
              .setColor(isWolf ? 0xed4245 : 0x57f287)
              .setTitle("🔮 Hasil Penglihatan!")
              .setDescription(
                isWolf
                  ? `**${targetPlayer.username}** adalah 🐺 **SERIGALA**! Yakinkan warga untuk menyingkirkannya!`
                  : `**${targetPlayer.username}** adalah 🧑 **WARGA** (bukan serigala). Aman!`
              ),
          ],
        });
      } catch {}

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x9b59b6)
            .setTitle("🔮 Visi Peramal!")
            .setDescription(`Kamu memeriksa **${targetPlayer.username}**... hasilnya sudah dikirim ke DM kamu!`),
        ],
        ephemeral: true,
      });

      await checkNightComplete(game, guild);
      return;
    }

    // ── /werewolf hentikan ──────────────────────────────────────────────────
    if (sub === "hentikan") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Tidak ada game yang berjalan.", ephemeral: true });
      if (game.hostId !== user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({ content: "❌ Hanya host atau admin yang bisa menghentikan game!", ephemeral: true });
      }

      const all = [...game.players.values()];
      deleteGame(guild.id);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("⏹️ Game Dihentikan!")
            .setDescription(`Game werewolf dihentikan oleh **${user.username}**.`)
            .addFields({
              name: "🎭 Peran Semua Pemain",
              value: all.map((p) => `• ${p.username}: ${ROLES[p.role]?.name || "?"}`).join("\n") || "—",
            }),
        ],
      });
    }
  },
};

// Cek apakah semua aksi malam sudah selesai
async function checkNightComplete(game, guild) {
  const wolves = getPlayersByRole(game, "WEREWOLF");
  const doctors = getPlayersByRole(game, "DOCTOR");
  const seers = getPlayersByRole(game, "SEER");

  const wolfDone = wolves.length === 0 || game.nightActions.wwTarget !== null;
  const doctorDone = doctors.length === 0 || game.nightActions.doctorSave !== null;
  const seerDone = seers.length === 0 || game.nightActions.seerResult !== null;

  if (wolfDone && doctorDone && seerDone) {
    await endNight(game, guild);
  }
}
