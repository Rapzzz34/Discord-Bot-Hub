const {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits,
  ButtonBuilder, ButtonStyle, ActionRowBuilder,
} = require("discord.js");
const {
  ROLES, createGame, getGame, deleteGame,
  addPlayer, assignRoles,
  getAlivePlayers, getPlayersByRole,
  checkWinCondition, buildPlayerMenu,
} = require("../../utils/werewolfManager");

// ─── Export game logic agar bisa dipanggil dari index.js ─────────────────────
// (dipakai oleh handler select menu di index.js)

// ─── Helper kirim ke channel ─────────────────────────────────────────────────
async function say(guild, channelId, payload) {
  try {
    const ch = guild.channels.cache.get(channelId);
    if (ch) await ch.send(payload);
  } catch {}
}

// ─── DM role ke pemain ───────────────────────────────────────────────────────
async function dmRole(guild, player) {
  try {
    const member = await guild.members.fetch(player.id);
    const role   = ROLES[player.role];

    const tips = {
      WEREWOLF: "🐺 Tujuanmu: bunuh warga hingga serigala jadi mayoritas.\nMalam nanti kamu akan dapat tombol rahasia di sini untuk memilih korban.",
      SEER:     "🔮 Tiap malam kamu bisa mengintip peran satu orang.\nMalam nanti kamu akan dapat tombol rahasia di sini.",
      DOCTOR:   "💉 Tiap malam kamu bisa melindungi satu orang dari serangan.\nMalam nanti kamu akan dapat tombol rahasia di sini.",
      HUNTER:   "🏹 Jika kamu dibunuh, kamu bisa membawa satu orang bersamamu.",
      VILLAGER: "🧑 Tugasmu: diskusi & vote eliminasi serigala di siang hari!",
    };

    await member.send({
      embeds: [
        new EmbedBuilder()
          .setColor(player.role === "WEREWOLF" ? 0xed4245 : 0x57f287)
          .setTitle(`🎭 Peranmu: ${role.name}`)
          .setDescription(tips[player.role])
          .setFooter({ text: "⚠️ Jangan kasih tau peranmu ke siapapun!" }),
      ],
    });
  } catch {}
}

// ─── FASE MALAM ───────────────────────────────────────────────────────────────
async function startNight(game, guild) {
  game.phase  = "night";
  game.round++;
  game.nightActions = { wwVotes: new Map(), doctorSave: null, seerResult: null };

  const alive = getAlivePlayers(game);

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0x23272a)
        .setTitle(`🌙 Malam ke-${game.round} — Semua Warga Tertidur...`)
        .setDescription(
          "Kegelapan menyelimuti desa...\n\n" +
          "**🐺 Serigala, Peramal, dan Dokter** — cek DM kamu! Kamu dapat instruksi rahasia sekarang.\n\n" +
          "🧑 Warga biasa: tidur dan tunggu fajar. ⏰ Malam berlangsung **60 detik**."
        )
        .addFields({ name: `😴 Pemain Tidur (${alive.length})`, value: alive.map(p => `• ${p.username}`).join("\n") })
        .setFooter({ text: `Ronde ${game.round} • Werewolf` }),
    ],
  });

  // DM ke peran khusus dengan select menu
  await dmNightActions(game, guild);

  game.nightTimer = setTimeout(() => endNight(game, guild), 60_000);
}

async function dmNightActions(game, guild) {
  const wolves  = getPlayersByRole(game, "WEREWOLF");
  const doctors = getPlayersByRole(game, "DOCTOR");
  const seers   = getPlayersByRole(game, "SEER");

  // DM serigala
  for (const wolf of wolves) {
    try {
      const member = await guild.members.fetch(wolf.id);
      const row = buildPlayerMenu(game, wolf.id, `ww_kill_${game.guildId}`, "Pilih korban malam ini...");
      const allies = wolves.filter(w => w.id !== wolf.id).map(w => w.username).join(", ");
      await member.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle(`🌙 Ronde ${game.round} — Pilih Korban!`)
            .setDescription(
              `Kamu adalah **Serigala**! Siapa yang akan kamu bunuh malam ini?\n\n` +
              (allies ? `🐺 Sesama serigala: **${allies}**\n` : "") +
              `Pilih menggunakan menu di bawah. Jika banyak serigala, suara terbanyak yang menang.`
            ),
        ],
        components: [row],
      });
    } catch {}
  }

  // DM dokter
  for (const doc of doctors) {
    try {
      const member = await guild.members.fetch(doc.id);
      const row = buildPlayerMenu(game, null, `ww_protect_${game.guildId}`, "Pilih siapa yang kamu lindungi...");
      await member.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle(`🌙 Ronde ${game.round} — Lindungi Siapa?`)
            .setDescription("Kamu adalah **Dokter**! Pilih satu orang untuk kamu selamatkan malam ini.\n\n_(kamu boleh lindungi dirimu sendiri)_"),
        ],
        components: [row],
      });
    } catch {}
  }

  // DM peramal
  for (const seer of seers) {
    try {
      const member = await guild.members.fetch(seer.id);
      const row = buildPlayerMenu(game, seer.id, `ww_check_${game.guildId}`, "Pilih siapa yang mau kamu intip...");
      await member.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x9b59b6)
            .setTitle(`🌙 Ronde ${game.round} — Intip Siapa?`)
            .setDescription("Kamu adalah **Peramal**! Pilih satu orang untuk kamu selidiki malam ini.\n\n_Hasilnya dikirim langsung ke DM kamu._"),
        ],
        components: [row],
      });
    } catch {}
  }
}

// ─── AKHIR MALAM ─────────────────────────────────────────────────────────────
async function endNight(game, guild) {
  if (game.nightTimer) clearTimeout(game.nightTimer);
  if (game.phase !== "night") return;

  // Hitung suara serigala (mayoritas)
  const wwVoteMap = new Map();
  for (const targetId of game.nightActions.wwVotes.values()) {
    wwVoteMap.set(targetId, (wwVoteMap.get(targetId) || 0) + 1);
  }
  const wwTarget = wwVoteMap.size > 0
    ? [...wwVoteMap.entries()].sort((a, b) => b[1] - a[1])[0][0]
    : null;

  const doctorSave = game.nightActions.doctorSave;
  let korban = null;

  if (wwTarget) {
    const target = game.players.get(wwTarget);
    if (target?.alive) {
      if (doctorSave === wwTarget) {
        await say(guild, game.channelId, {
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle("🌅 Fajar Tiba — Semua Selamat!")
              .setDescription("Warga terbangun... Semalam ada yang diserang, tapi **Dokter** berhasil menyelamatkannya! 💉✨\n\nTidak ada korban malam ini!"),
          ],
        });
      } else {
        target.alive = false;
        korban = target;
        await say(guild, game.channelId, {
          embeds: [
            new EmbedBuilder()
              .setColor(0xed4245)
              .setTitle("🌅 Fajar Tiba — Ada Korban! 💀")
              .setDescription(
                `Warga terbangun dan menemukan **${target.username}** tewas semalam...\n\n` +
                `Peran almarhum: **${ROLES[target.role].name}**\n\n` +
                `🗣️ Sekarang diskusikan siapa pelakunya! Gunakan \`/werewolf vote @player\` untuk eliminasi.`
              ),
          ],
        });
      }
    }
  } else {
    await say(guild, game.channelId, {
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle("🌅 Fajar Tiba — Tidak Ada Korban!")
          .setDescription("Semua warga selamat malam ini... Serigala tidak berhasil menerkam siapapun! 😮"),
      ],
    });
  }

  const winner = checkWinCondition(game);
  if (winner) return endGame(game, guild, winner);
  await startDay(game, guild);
}

// ─── FASE SIANG ───────────────────────────────────────────────────────────────
async function startDay(game, guild) {
  game.phase = "day";
  game.votes.clear();

  const alive = getAlivePlayers(game);

  // Buat tombol vote untuk setiap pemain hidup
  const rows = [];
  const chunks = [];
  for (let i = 0; i < alive.length; i += 5) chunks.push(alive.slice(i, i + 5));
  for (const chunk of chunks.slice(0, 5)) {
    const row = new ActionRowBuilder().addComponents(
      chunk.map(p =>
        new ButtonBuilder()
          .setCustomId(`ww_vote_${game.guildId}_${p.id}`)
          .setLabel(`Vote: ${p.username}`)
          .setStyle(ButtonStyle.Danger)
      )
    );
    rows.push(row);
  }

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0xfee75c)
        .setTitle(`☀️ Siang Ronde ${game.round} — Diskusi & Vote!`)
        .setDescription(
          "Waktunya berdiskusi dan cari serigalanya! 🗣️\n\n" +
          "Klik tombol di bawah untuk vote siapa yang dieliminasi.\n" +
          "⏰ Voting ditutup dalam **90 detik** atau ketika semua sudah vote!"
        )
        .addFields({
          name: `👥 Pemain Hidup (${alive.length})`,
          value: alive.map(p => `• ${p.username}`).join("\n"),
        })
        .setFooter({ text: "Suara terbanyak dieliminasi!" }),
    ],
    components: rows,
  });

  game.dayTimer = setTimeout(() => endDay(game, guild), 90_000);
}

// ─── AKHIR SIANG ─────────────────────────────────────────────────────────────
async function endDay(game, guild) {
  if (game.dayTimer) clearTimeout(game.dayTimer);
  if (game.phase !== "day") return;

  const voteCount = new Map();
  for (const targetId of game.votes.values()) {
    voteCount.set(targetId, (voteCount.get(targetId) || 0) + 1);
  }

  if (voteCount.size === 0) {
    await say(guild, game.channelId, {
      embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("🗳️ Tidak Ada Vote!").setDescription("Tidak ada yang divote. Tidak ada yang dieliminasi. Malam tiba...")],
    });
    return startNight(game, guild);
  }

  const sorted  = [...voteCount.entries()].sort((a, b) => b[1] - a[1]);
  const [topId, topCount] = sorted[0];

  // Seri → tidak ada yang dieliminasi
  if (sorted.length > 1 && sorted[1][1] === topCount) {
    await say(guild, game.channelId, {
      embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("🗳️ Voting Seri!").setDescription("Suara terbagi rata. Tidak ada yang dieliminasi hari ini. Malam tiba...")],
    });
    return startNight(game, guild);
  }

  const target = game.players.get(topId);
  if (!target?.alive) return startNight(game, guild);

  target.alive = false;

  const voteList = sorted
    .map(([id, c]) => `• ${game.players.get(id)?.username || id}: **${c} suara**`)
    .join("\n");

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0xff7f50)
        .setTitle("🗳️ Voting Berakhir!")
        .setDescription(`**${target.username}** dieliminasi warga! ⚰️\nPerannya: **${ROLES[target.role].name}**`)
        .addFields({ name: "📊 Hasil Vote", value: voteList }),
    ],
    components: [],
  });

  const winner = checkWinCondition(game);
  if (winner) return endGame(game, guild, winner);
  await startNight(game, guild);
}

// ─── SELESAI ──────────────────────────────────────────────────────────────────
async function endGame(game, guild, winner) {
  game.phase = "ended";
  const all    = [...game.players.values()];
  const wolves = all.filter(p => p.role === "WEREWOLF");
  const warga  = all.filter(p => p.role !== "WEREWOLF");

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(winner === "warga" ? 0x57f287 : 0xed4245)
        .setTitle(winner === "warga" ? "🎉 WARGA MENANG! 🎉" : "🐺 SERIGALA MENANG! 🐺")
        .setDescription(winner === "warga"
          ? "Semua serigala berhasil dieliminasi! Desa aman! 🏡✨"
          : "Serigala berhasil menguasai desa... 🌙")
        .addFields(
          { name: "🐺 Serigala", value: wolves.map(p => `• ${p.username}`).join("\n") || "—", inline: true },
          { name: "🧑 Warga",    value: warga.map(p => `• ${p.username} ${ROLES[p.role].emoji}`).join("\n") || "—", inline: true }
        )
        .setFooter({ text: `Selesai ronde ${game.round}` }),
    ],
    components: [],
  });

  deleteGame(game.guildId);
}

// ─── Export fungsi game untuk dipanggil dari handler tombol ──────────────────
module.exports = {
  startNight, endNight, startDay, endDay, endGame,

  data: new SlashCommandBuilder()
    .setName("werewolf")
    .setDescription("🐺 Main Werewolf!")
    .addSubcommand(s => s.setName("mulai").setDescription("🎮 Buka lobby Werewolf baru"))
    .addSubcommand(s => s.setName("gabung").setDescription("🙋 Gabung ke lobby"))
    .addSubcommand(s => s.setName("start").setDescription("▶️ Mulai game (host, min. 4 pemain)"))
    .addSubcommand(s => s.setName("status").setDescription("📊 Lihat status game"))
    .addSubcommand(s =>
      s.setName("vote")
        .setDescription("🗳️ Vote eliminasi (siang hari)")
        .addUserOption(o => o.setName("target").setDescription("Siapa yang mau kamu vote?").setRequired(true))
    )
    .addSubcommand(s => s.setName("hentikan").setDescription("⏹️ Hentikan game (host/admin)")),

  async execute(interaction, client) {
    const sub   = interaction.options.getSubcommand();
    const guild = interaction.guild;
    const user  = interaction.user;

    // ── mulai ────────────────────────────────────────────────────────────────
    if (sub === "mulai") {
      if (getGame(guild.id)) return interaction.reply({ content: "❌ Sudah ada game! Selesaikan dulu.", ephemeral: true });
      createGame(guild.id, interaction.channelId, user.id);
      addPlayer(guild.id, user);

      const lobbyRow = () => new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("ww_lobby_join").setLabel("✋ Ikut Main!").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("ww_lobby_start").setLabel("▶️ Mulai Sekarang").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("ww_lobby_leave").setLabel("🚪 Keluar").setStyle(ButtonStyle.Secondary),
      );

      const lobbyEmbed = () => {
        const g = getGame(guild.id);
        const players = g ? [...g.players.values()] : [];
        return new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("🐺 Lobby Werewolf Dibuka!")
          .setDescription(
            `**${user.username}** membuka game Werewolf!\n\n` +
            `Klik **✋ Ikut Main!** untuk bergabung.\n` +
            `Minimal **4 pemain**. Host klik **▶️ Mulai Sekarang** kalau sudah siap!\n\n` +
            `🌙 Aksi malam via **DM rahasia** · ☀️ Vote siang via tombol`
          )
          .addFields(
            { name: "📋 Pembagian Peran", value: "4org: 1🐺 1🔮 1💉 1🧑 · 5org: 1🐺 1🔮 1💉 2🧑 · 6-7org: 2🐺 · 8+org: 3🐺 1🏹" },
            { name: `👥 Pemain (${players.length}/min.4)`, value: players.map(p => `• ${p.username}`).join("\n") || "—" },
          )
          .setFooter({ text: "Werewolf • Rahasia adalah senjatamu!" });
      };

      const lobbyMsg = await interaction.reply({ embeds: [lobbyEmbed()], components: [lobbyRow()], fetchReply: true });
      const lobbyCol = lobbyMsg.createMessageComponentCollector({ time: 10 * 60 * 1000 });

      lobbyCol.on("collect", async btn => {
        const g = getGame(guild.id);
        if (!g || g.phase !== "lobby") { await btn.deferUpdate(); lobbyCol.stop(); return; }

        if (btn.customId === "ww_lobby_join") {
          const res = addPlayer(guild.id, btn.user);
          if (res === "sudah") return btn.reply({ content: "❌ Kamu sudah di lobby!", ephemeral: true });
          await btn.update({ embeds: [lobbyEmbed()], components: [lobbyRow()] });

        } else if (btn.customId === "ww_lobby_leave") {
          const og = getGame(guild.id);
          if (og?.players.has(btn.user.id)) {
            og.players.delete(btn.user.id);
            if (btn.user.id === og.hostId && og.players.size > 0) og.hostId = [...og.players.keys()][0];
            await btn.update({ embeds: [lobbyEmbed()], components: [lobbyRow()] });
          } else {
            await btn.reply({ content: "❌ Kamu tidak ada di lobby!", ephemeral: true });
          }

        } else if (btn.customId === "ww_lobby_start") {
          const og = getGame(guild.id);
          if (btn.user.id !== og?.hostId && !btn.member.permissions.has(PermissionFlagsBits.ManageGuild))
            return btn.reply({ content: "❌ Hanya host yang bisa mulai!", ephemeral: true });
          if (og.players.size < 4)
            return btn.reply({ content: `❌ Butuh minimal 4 pemain! Sekarang: **${og.players.size}**`, ephemeral: true });

          lobbyCol.stop("started");
          assignRoles(guild.id);

          await btn.update({
            embeds: [new EmbedBuilder().setColor(0x5865f2).setTitle("🎮 Game Werewolf Dimulai!")
              .setDescription(`**${og.players.size} pemain** siap!\n\n📩 Cek **DM kamu** — peranmu sudah dikirim!\n⚠️ Pastikan DM terbuka!`)
              .addFields({ name: "👥 Peserta", value: [...og.players.values()].map(p => `• ${p.username}`).join("\n") })],
            components: [],
          });

          for (const player of og.players.values()) await dmRole(guild, player);
          await startNight(og, guild);
        }
      });

      return;
    }

    // ── gabung ───────────────────────────────────────────────────────────────
    if (sub === "gabung") {
      const game = getGame(guild.id);
      if (!game)               return interaction.reply({ content: "❌ Belum ada lobby! Pakai `/werewolf mulai`.", ephemeral: true });
      if (game.phase !== "lobby") return interaction.reply({ content: "❌ Game sudah berjalan!", ephemeral: true });

      const result = addPlayer(guild.id, user);
      if (result === "sudah") return interaction.reply({ content: "❌ Kamu sudah di lobby!", ephemeral: true });

      const players = [...game.players.values()];
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("✅ Bergabung!")
            .setDescription(`**${user.username}** bergabung!`)
            .addFields({ name: `👥 Pemain (${players.length})`, value: players.map(p => `• ${p.username}`).join("\n") })
            .setFooter({ text: `Min. 4 pemain • Sekarang: ${players.length}` }),
        ],
      });
    }

    // ── start ────────────────────────────────────────────────────────────────
    if (sub === "start") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Belum ada lobby!", ephemeral: true });
      if (game.hostId !== user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Hanya host yang bisa mulai!", ephemeral: true });
      if (game.phase !== "lobby") return interaction.reply({ content: "❌ Game sudah berjalan!", ephemeral: true });
      if (game.players.size < 4) return interaction.reply({ content: `❌ Butuh minimal 4 pemain! Sekarang: **${game.players.size}**`, ephemeral: true });

      assignRoles(guild.id);

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle("🎮 Game Dimulai!")
            .setDescription(
              `**${game.players.size} pemain** siap!\n\n` +
              "📩 Cek **DM kamu sekarang** — bot sudah kirim peranmu!\n" +
              "⚠️ Pastikan DM terbuka biar bisa terima instruksi malam hari."
            )
            .addFields({ name: "👥 Peserta", value: [...game.players.values()].map(p => `• ${p.username}`).join("\n") }),
        ],
      });

      for (const player of game.players.values()) await dmRole(guild, player);
      await startNight(game, guild);
      return;
    }

    // ── status ───────────────────────────────────────────────────────────────
    if (sub === "status") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Tidak ada game yang berjalan.", ephemeral: true });

      const alive = getAlivePlayers(game);
      const dead  = [...game.players.values()].filter(p => !p.alive);
      const fase  = game.phase === "night" ? "🌙 Malam" : game.phase === "day" ? "☀️ Siang" : "🏠 Lobby";

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle(`📊 Status Game — ${fase} Ronde ${game.round}`)
            .addFields(
              { name: `👥 Hidup (${alive.length})`, value: alive.map(p => `• ${p.username}`).join("\n") || "—", inline: true },
              { name: `💀 Mati (${dead.length})`,   value: dead.map(p => `• ${p.username} ${ROLES[p.role].emoji}`).join("\n") || "—", inline: true }
            ),
        ],
      });
    }

    // ── vote ─────────────────────────────────────────────────────────────────
    if (sub === "vote") {
      const game = getGame(guild.id);
      if (!game || game.phase !== "day") return interaction.reply({ content: "❌ Voting hanya saat siang hari!", ephemeral: true });
      if (!game.players.has(user.id)) return interaction.reply({ content: "❌ Kamu bukan peserta game ini!", ephemeral: true });

      const voter = game.players.get(user.id);
      if (!voter.alive) return interaction.reply({ content: "❌ Pemain mati tidak bisa vote!", ephemeral: true });

      const target = interaction.options.getUser("target");
      if (target.id === user.id) return interaction.reply({ content: "❌ Tidak bisa vote diri sendiri!", ephemeral: true });

      const targetPlayer = game.players.get(target.id);
      if (!targetPlayer?.alive) return interaction.reply({ content: "❌ Target tidak valid atau sudah mati!", ephemeral: true });

      game.votes.set(user.id, target.id);
      const alive = getAlivePlayers(game);

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xff7f50)
            .setTitle("🗳️ Vote Masuk!")
            .setDescription(`**${voter.username}** vote untuk eliminasi **${targetPlayer.username}**!`)
            .setFooter({ text: `${game.votes.size}/${alive.length} suara masuk` }),
        ],
      });

      if (game.votes.size >= alive.length) {
        clearTimeout(game.dayTimer);
        await endDay(game, guild);
      }
      return;
    }

    // ── hentikan ─────────────────────────────────────────────────────────────
    if (sub === "hentikan") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Tidak ada game yang berjalan.", ephemeral: true });
      if (game.hostId !== user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Hanya host/admin yang bisa hentikan game!", ephemeral: true });

      const all = [...game.players.values()];
      deleteGame(guild.id);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("⏹️ Game Dihentikan!")
            .setDescription(`Game dihentikan oleh **${user.username}**.`)
            .addFields({ name: "🎭 Semua Peran", value: all.map(p => `• ${p.username}: ${ROLES[p.role]?.name || "?"}`).join("\n") || "—" }),
        ],
      });
    }
  },
};
