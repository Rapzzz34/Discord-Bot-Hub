const {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits,
  ButtonBuilder, ButtonStyle, ActionRowBuilder,
} = require("discord.js");
const {
  ROLES, createGame, getGame, deleteGame,
  addPlayer, assignRoles,
  getAlivePlayers, getMafiaPlayers, getPlayersByRole,
  checkWin, buildMenu,
} = require("../../utils/mafiaManager");

// ─── Helper ───────────────────────────────────────────────────────────────────
async function say(guild, channelId, payload) {
  try { await guild.channels.cache.get(channelId)?.send(payload); } catch {}
}

// ─── DM Peran ─────────────────────────────────────────────────────────────────
async function dmRole(guild, player, allMafia) {
  try {
    const member = await guild.members.fetch(player.id);
    const role   = ROLES[player.role];
    const isMafia = player.role === "MAFIA" || player.role === "DON";
    const allies  = allMafia.filter(m => m.id !== player.id).map(m => m.username).join(", ");

    const desc = {
      MAFIA:    `🔫 Kamu anggota **Mafia**! Bunuh warga setiap malam.\n` +
                (allies ? `🤝 Teman mafiamu: **${allies}**\n` : "") +
                `Malam nanti kamu dapat menu rahasia di DM untuk memilih korban.`,
      DON:      `🤵 Kamu adalah **Don Mafia** — sang bos!\n` +
                `Kelebihanmu: kalau Detektif menyelidikimu, kamu terlihat seperti Warga biasa.\n` +
                (allies ? `🤝 Anak buahmu: **${allies}**\n` : "") +
                `Malam nanti kamu dapat menu rahasia di DM untuk memilih korban.`,
      DETECTIVE:`🕵️ Kamu adalah **Detektif**!\nSetiap malam kamu bisa menyelidiki satu orang.\n` +
                `⚠️ Hati-hati: **Don Mafia** terlihat seperti Warga biasa ketika kamu selidiki!\nMalam nanti ada menu di DM.`,
      DOCTOR:   `💊 Kamu adalah **Dokter**!\nSetiap malam kamu bisa melindungi satu orang dari serangan Mafia.\nMalam nanti ada menu di DM.`,
      SHERIFF:  `👮 Kamu adalah **Sipir**!\nJika kamu terbunuh malam ini, kamu bisa membawa satu orang Mafia bersamamu.\nBersiaplah!`,
      CIVILIAN: `👤 Kamu adalah **Warga Biasa**.\nTugasmu: diskusi siang hari dan vote eliminasi siapa yang kamu curigai sebagai Mafia!`,
    };

    await member.send({
      embeds: [
        new EmbedBuilder()
          .setColor(isMafia ? 0xed4245 : 0x5865f2)
          .setTitle(`🎭 Peranmu: ${role.name}`)
          .setDescription(desc[player.role])
          .setFooter({ text: "⚠️ Rahasiakan peranmu dari siapapun!" }),
      ],
    });
  } catch {}
}

// ─── FASE MALAM ───────────────────────────────────────────────────────────────
async function startNight(game, guild) {
  game.phase  = "night";
  game.round++;
  game.nightActions = { mafiaVotes: new Map(), doctorSave: null, detectiveResult: null };

  const alive = getAlivePlayers(game);

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0x2c2f33)
        .setTitle(`🌃 Malam ke-${game.round} — Kota Sepi...`)
        .setDescription(
          "Lampu dipadamkan. Di suatu tempat, Mafia sedang bergerak...\n\n" +
          "**🔫 Mafia & 🤵 Don** — cek DM! Pilih target kalian.\n" +
          "**🕵️ Detektif** — cek DM! Selidiki seseorang.\n" +
          "**💊 Dokter** — cek DM! Lindungi seseorang.\n\n" +
          "⏰ Malam berlangsung **60 detik**."
        )
        .addFields({ name: `😴 Warga Tidur (${alive.length})`, value: alive.map(p => `• ${p.username}`).join("\n") })
        .setFooter({ text: `Ronde ${game.round} • Mafia` }),
    ],
  });

  // DM ke semua peran khusus
  const mafias    = getMafiaPlayers(game);
  const detectives = getPlayersByRole(game, "DETECTIVE");
  const doctors   = getPlayersByRole(game, "DOCTOR");

  for (const m of mafias) {
    try {
      const member = await guild.members.fetch(m.id);
      const row    = buildMenu(game, null, `mf_kill_${game.guildId}`, "Pilih korban malam ini...");
      const allies = mafias.filter(x => x.id !== m.id).map(x => x.username).join(", ");
      await member.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle(`🌃 Ronde ${game.round} — Pilih Korban!`)
            .setDescription(
              `Siapa yang akan kalian habisi malam ini?\n` +
              (allies ? `🤝 Teman mafiamu: **${allies}**\n` : "") +
              `_(jika lebih dari 1 mafia, suara terbanyak yang menang)_`
            ),
        ],
        components: [row],
      });
    } catch {}
  }

  for (const d of detectives) {
    try {
      const member = await guild.members.fetch(d.id);
      const row    = buildMenu(game, d.id, `mf_check_${game.guildId}`, "Selidiki siapa malam ini...");
      await member.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle(`🌃 Ronde ${game.round} — Selidiki Siapa?`)
            .setDescription("Pilih satu orang untuk diselidiki.\n\n⚠️ **Don Mafia** terlihat seperti Warga biasa!"),
        ],
        components: [row],
      });
    } catch {}
  }

  for (const doc of doctors) {
    try {
      const member = await guild.members.fetch(doc.id);
      const row    = buildMenu(game, null, `mf_protect_${game.guildId}`, "Lindungi siapa malam ini...");
      await member.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle(`🌃 Ronde ${game.round} — Lindungi Siapa?`)
            .setDescription("Pilih satu orang untuk dilindungi dari serangan Mafia.\n_(boleh lindungi dirimu sendiri)_"),
        ],
        components: [row],
      });
    } catch {}
  }

  game.nightTimer = setTimeout(() => endNight(game, guild), 60_000);
}

// ─── AKHIR MALAM ─────────────────────────────────────────────────────────────
async function endNight(game, guild) {
  if (game.nightTimer) clearTimeout(game.nightTimer);
  if (game.phase !== "night") return;

  // Hitung suara mafia
  const voteMap = new Map();
  for (const t of game.nightActions.mafiaVotes.values()) {
    voteMap.set(t, (voteMap.get(t) || 0) + 1);
  }
  const mafiaTarget = voteMap.size > 0
    ? [...voteMap.entries()].sort((a, b) => b[1] - a[1])[0][0]
    : null;

  const doctorSave = game.nightActions.doctorSave;

  if (mafiaTarget) {
    const target = game.players.get(mafiaTarget);
    if (target?.alive) {
      if (doctorSave === mafiaTarget) {
        await say(guild, game.channelId, {
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle("🌅 Pagi Tiba — Semua Selamat!")
              .setDescription("Semua warga bangun dengan selamat... **Dokter** berhasil menyelamatkan seseorang semalam! 💊✨\n\nTidak ada korban!"),
          ],
        });
      } else {
        target.alive = false;

        // Sipir — kalau Sipir yang mati, bawa satu mafia
        let sipirExtra = "";
        if (target.role === "SHERIFF") {
          const mafiasAlive = getMafiaPlayers(game);
          if (mafiasAlive.length > 0) {
            const taken = mafiasAlive[Math.floor(Math.random() * mafiasAlive.length)];
            taken.alive = false;
            sipirExtra = `\n\n👮 **${target.username}** adalah Sipir! Dalam sekarat, ia berhasil menembak **${taken.username}** (${ROLES[taken.role].name})!`;
          }
        }

        await say(guild, game.channelId, {
          embeds: [
            new EmbedBuilder()
              .setColor(0xed4245)
              .setTitle("🌅 Pagi Tiba — Ada Korban! 💀")
              .setDescription(
                `Warga menemukan **${target.username}** tewas semalam...\nPerannya: **${ROLES[target.role].name}**` +
                sipirExtra +
                `\n\n🗣️ Diskusikan dan vote siapa yang kalian curigai!`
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
          .setTitle("🌅 Pagi Tiba — Tidak Ada Korban!")
          .setDescription("Malam berlalu tanpa kejadian... Mafia tidak berhasil bergerak! 😮"),
      ],
    });
  }

  const winner = checkWin(game);
  if (winner) return endGame(game, guild, winner);
  await startDay(game, guild);
}

// ─── FASE SIANG ───────────────────────────────────────────────────────────────
async function startDay(game, guild) {
  game.phase = "day";
  game.votes.clear();
  const alive = getAlivePlayers(game);

  // Buat tombol vote
  const rows   = [];
  const chunks = [];
  for (let i = 0; i < alive.length; i += 5) chunks.push(alive.slice(i, i + 5));
  for (const chunk of chunks.slice(0, 5)) {
    rows.push(new ActionRowBuilder().addComponents(
      chunk.map(p =>
        new ButtonBuilder()
          .setCustomId(`mf_vote_${game.guildId}_${p.id}`)
          .setLabel(`Vote: ${p.username}`)
          .setStyle(ButtonStyle.Danger)
      )
    ));
  }

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0xfee75c)
        .setTitle(`☀️ Siang Ronde ${game.round} — Rapat Warga!`)
        .setDescription(
          "Waktunya berdiskusi dan cari anggota Mafia! 🗣️\n\n" +
          "Klik tombol di bawah untuk vote siapa yang kamu curigai.\n" +
          "⏰ Voting ditutup dalam **90 detik**!"
        )
        .addFields({ name: `👥 Pemain Hidup (${alive.length})`, value: alive.map(p => `• ${p.username}`).join("\n") })
        .setFooter({ text: "Suara terbanyak akan ditangkap polisi!" }),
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
  for (const t of game.votes.values()) voteCount.set(t, (voteCount.get(t) || 0) + 1);

  if (voteCount.size === 0) {
    await say(guild, game.channelId, {
      embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("🗳️ Tidak Ada Vote!").setDescription("Tidak ada yang divote. Malam tiba...")],
    });
    return startNight(game, guild);
  }

  const sorted = [...voteCount.entries()].sort((a, b) => b[1] - a[1]);
  const [topId, topCount] = sorted[0];

  if (sorted.length > 1 && sorted[1][1] === topCount) {
    await say(guild, game.channelId, {
      embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("🗳️ Voting Seri!").setDescription("Tidak ada yang ditangkap hari ini. Malam tiba...")],
    });
    return startNight(game, guild);
  }

  const target = game.players.get(topId);
  if (!target?.alive) return startNight(game, guild);
  target.alive = false;

  const voteList = sorted.map(([id, c]) => `• ${game.players.get(id)?.username}: **${c} suara**`).join("\n");

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(0xff7f50)
        .setTitle("🚔 Voting Selesai — Ditangkap!")
        .setDescription(`**${target.username}** ditangkap warga! ⛓️\nPerannya ternyata: **${ROLES[target.role].name}**`)
        .addFields({ name: "📊 Hasil Vote", value: voteList }),
    ],
    components: [],
  });

  const winner = checkWin(game);
  if (winner) return endGame(game, guild, winner);
  await startNight(game, guild);
}

// ─── SELESAI ──────────────────────────────────────────────────────────────────
async function endGame(game, guild, winner) {
  game.phase = "ended";
  const all   = [...game.players.values()];
  const mafia = all.filter(p => p.role === "MAFIA" || p.role === "DON");
  const warga = all.filter(p => p.role !== "MAFIA" && p.role !== "DON");

  await say(guild, game.channelId, {
    embeds: [
      new EmbedBuilder()
        .setColor(winner === "warga" ? 0x57f287 : 0xed4245)
        .setTitle(winner === "warga" ? "🎉 WARGA MENANG!" : "🔫 MAFIA MENANG!")
        .setDescription(winner === "warga"
          ? "Semua Mafia berhasil ditangkap! Kota aman kembali! 🏙️✨"
          : "Mafia berhasil menguasai kota... warga tidak berdaya! 🌃")
        .addFields(
          { name: "🔫 Mafia", value: mafia.map(p => `• ${p.username} ${ROLES[p.role].emoji}`).join("\n") || "—", inline: true },
          { name: "👥 Warga", value: warga.map(p => `• ${p.username} ${ROLES[p.role].emoji}`).join("\n") || "—", inline: true }
        )
        .setFooter({ text: `Selesai ronde ${game.round}` }),
    ],
    components: [],
  });

  deleteGame(game.guildId);
}

// ─── Export untuk index.js ────────────────────────────────────────────────────
module.exports = {
  startNight, endNight, startDay, endDay, endGame,

  data: new SlashCommandBuilder()
    .setName("mafia")
    .setDescription("🔫 Main Mafia — game detektif kota!")
    .addSubcommand(s => s.setName("mulai").setDescription("🎮 Buka lobby Mafia baru"))
    .addSubcommand(s => s.setName("gabung").setDescription("🙋 Gabung ke lobby"))
    .addSubcommand(s => s.setName("start").setDescription("▶️ Mulai game (host, min. 4 pemain)"))
    .addSubcommand(s => s.setName("status").setDescription("📊 Lihat status game"))
    .addSubcommand(s =>
      s.setName("vote")
        .setDescription("🗳️ Vote tangkap seseorang (siang hari)")
        .addUserOption(o => o.setName("target").setDescription("Siapa yang dicurigai?").setRequired(true))
    )
    .addSubcommand(s => s.setName("hentikan").setDescription("⏹️ Hentikan game (host/admin)")),

  async execute(interaction) {
    const sub   = interaction.options.getSubcommand();
    const guild = interaction.guild;
    const user  = interaction.user;

    if (sub === "mulai") {
      if (getGame(guild.id)) return interaction.reply({ content: "❌ Sudah ada game Mafia yang berjalan!", ephemeral: true });
      createGame(guild.id, interaction.channelId, user.id);
      addPlayer(guild.id, user);

      const lobbyRow = () => new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("mf_lobby_join").setLabel("✋ Ikut Main!").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("mf_lobby_start").setLabel("▶️ Mulai Sekarang").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("mf_lobby_leave").setLabel("🚪 Keluar").setStyle(ButtonStyle.Secondary),
      );

      const lobbyEmbed = () => {
        const g = getGame(guild.id);
        const players = g ? [...g.players.values()] : [];
        return new EmbedBuilder()
          .setColor(0x2c2f33)
          .setTitle("🔫 Lobby Mafia Dibuka!")
          .setDescription(
            `**${user.username}** membuka game Mafia!\n\n` +
            `Klik **✋ Ikut Main!** untuk bergabung.\n` +
            `Minimal **4 pemain**. Host klik **▶️ Mulai Sekarang** kalau sudah siap!\n\n` +
            `🌃 Aksi malam via **DM rahasia** · ☀️ Vote siang via tombol`
          )
          .addFields(
            { name: "📋 Peran Tersedia", value: "🔫 Mafia · 🤵 Don · 🕵️ Detektif · 💊 Dokter · 👮 Sipir · 👤 Warga" },
            { name: `👥 Pemain (${players.length}/min.4)`, value: players.map(p => `• ${p.username}`).join("\n") || "—" },
          )
          .setFooter({ text: "Mafia • Siapa yang bisa dipercaya?" });
      };

      const lobbyMsg = await interaction.reply({ embeds: [lobbyEmbed()], components: [lobbyRow()], fetchReply: true });
      const lobbyCol = lobbyMsg.createMessageComponentCollector({ time: 10 * 60 * 1000 });

      lobbyCol.on("collect", async btn => {
        const g = getGame(guild.id);
        if (!g || g.phase !== "lobby") { await btn.deferUpdate(); lobbyCol.stop(); return; }

        if (btn.customId === "mf_lobby_join") {
          const res = addPlayer(guild.id, btn.user);
          if (res === "sudah") return btn.reply({ content: "❌ Kamu sudah di lobby!", ephemeral: true });
          await btn.update({ embeds: [lobbyEmbed()], components: [lobbyRow()] });

        } else if (btn.customId === "mf_lobby_leave") {
          const og = getGame(guild.id);
          if (og?.players.has(btn.user.id)) {
            og.players.delete(btn.user.id);
            if (btn.user.id === og.hostId && og.players.size > 0) og.hostId = [...og.players.keys()][0];
            await btn.update({ embeds: [lobbyEmbed()], components: [lobbyRow()] });
          } else {
            await btn.reply({ content: "❌ Kamu tidak ada di lobby!", ephemeral: true });
          }

        } else if (btn.customId === "mf_lobby_start") {
          const og = getGame(guild.id);
          if (btn.user.id !== og?.hostId && !btn.member.permissions.has(PermissionFlagsBits.ManageGuild))
            return btn.reply({ content: "❌ Hanya host yang bisa mulai!", ephemeral: true });
          if (og.players.size < 4)
            return btn.reply({ content: `❌ Butuh minimal 4 pemain! Sekarang: **${og.players.size}**`, ephemeral: true });

          lobbyCol.stop("started");
          assignRoles(guild.id);
          const allMafia = getMafiaPlayers(getGame(guild.id));

          await btn.update({
            embeds: [new EmbedBuilder().setColor(0x2c2f33).setTitle("🎮 Game Mafia Dimulai!")
              .setDescription("📩 Cek **DM kamu** — peranmu sudah dikirim!\n⚠️ Pastikan DM terbuka!")
              .addFields({ name: "👥 Peserta", value: [...og.players.values()].map(p => `• ${p.username}`).join("\n") })],
            components: [],
          });

          const currentGame = getGame(guild.id);
          for (const player of currentGame.players.values()) await dmRole(guild, player, allMafia);
          await startNight(currentGame, guild);
        }
      });

      return;
    }

    if (sub === "gabung") {
      const game = getGame(guild.id);
      if (!game)               return interaction.reply({ content: "❌ Belum ada lobby! Pakai `/mafia mulai`.", ephemeral: true });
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

    if (sub === "start") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Belum ada lobby!", ephemeral: true });
      if (game.hostId !== user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Hanya host yang bisa mulai!", ephemeral: true });
      if (game.phase !== "lobby") return interaction.reply({ content: "❌ Game sudah berjalan!", ephemeral: true });
      if (game.players.size < 4) return interaction.reply({ content: `❌ Butuh minimal 4 pemain! Sekarang: **${game.players.size}**`, ephemeral: true });

      assignRoles(guild.id);
      const allMafia = getMafiaPlayers(getGame(guild.id));

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x2c2f33)
            .setTitle("🎮 Game Mafia Dimulai!")
            .setDescription("📩 Cek **DM kamu sekarang** — peranmu sudah dikirim!\n⚠️ Pastikan DM terbuka!")
            .addFields({ name: "👥 Peserta", value: [...game.players.values()].map(p => `• ${p.username}`).join("\n") }),
        ],
      });

      const currentGame = getGame(guild.id);
      for (const player of currentGame.players.values()) await dmRole(guild, player, allMafia);
      await startNight(currentGame, guild);
      return;
    }

    if (sub === "status") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Tidak ada game yang berjalan.", ephemeral: true });
      const alive = getAlivePlayers(game);
      const dead  = [...game.players.values()].filter(p => !p.alive);
      const fase  = game.phase === "night" ? "🌃 Malam" : game.phase === "day" ? "☀️ Siang" : "🏠 Lobby";
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x2c2f33)
            .setTitle(`📊 Status Mafia — ${fase} Ronde ${game.round}`)
            .addFields(
              { name: `👥 Hidup (${alive.length})`, value: alive.map(p => `• ${p.username}`).join("\n") || "—", inline: true },
              { name: `💀 Mati (${dead.length})`,   value: dead.map(p => `• ${p.username} ${ROLES[p.role].emoji}`).join("\n") || "—", inline: true }
            ),
        ],
      });
    }

    if (sub === "vote") {
      const game = getGame(guild.id);
      if (!game || game.phase !== "day") return interaction.reply({ content: "❌ Voting hanya saat siang hari!", ephemeral: true });
      if (!game.players.has(user.id))    return interaction.reply({ content: "❌ Kamu bukan peserta!", ephemeral: true });
      const voter = game.players.get(user.id);
      if (!voter.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });

      const target = interaction.options.getUser("target");
      if (target.id === user.id) return interaction.reply({ content: "❌ Tidak bisa vote diri sendiri!", ephemeral: true });
      const tp = game.players.get(target.id);
      if (!tp?.alive) return interaction.reply({ content: "❌ Target tidak valid!", ephemeral: true });

      game.votes.set(user.id, target.id);
      const alive = getAlivePlayers(game);

      await interaction.reply({
        embeds: [new EmbedBuilder().setColor(0xff7f50).setTitle("🗳️ Vote!").setDescription(`**${voter.username}** mencurigai **${tp.username}**!`).setFooter({ text: `${game.votes.size}/${alive.length} suara` })],
      });

      if (game.votes.size >= alive.length) {
        clearTimeout(game.dayTimer);
        await endDay(game, guild);
      }
      return;
    }

    if (sub === "hentikan") {
      const game = getGame(guild.id);
      if (!game) return interaction.reply({ content: "❌ Tidak ada game yang berjalan.", ephemeral: true });
      if (game.hostId !== user.id && !interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content: "❌ Hanya host/admin!", ephemeral: true });
      const all = [...game.players.values()];
      deleteGame(guild.id);
      return interaction.reply({
        embeds: [
          new EmbedBuilder().setColor(0xed4245).setTitle("⏹️ Game Dihentikan!")
            .setDescription(`Dihentikan oleh **${user.username}**.`)
            .addFields({ name: "🎭 Semua Peran", value: all.map(p => `• ${p.username}: ${ROLES[p.role]?.name || "?"}`).join("\n") || "—" }),
        ],
      });
    }
  },
};
