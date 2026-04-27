require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Collection,
  Partials,
  REST,
  Routes,
  EmbedBuilder,
} = require("discord.js");
const fs = require("fs");
const path = require("path");
const { loadConfig, saveConfig } = require("./utils/config");

if (!process.env.DISCORD_TOKEN) {
  console.error("❌ ERROR: DISCORD_TOKEN tidak ditemukan!");
  process.exit(1);
}

// ─── Buat Client ─────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// ─── Load Commands ───────────────────────────────────────
client.commands = new Collection();
const slashCommands = [];

// Nama folder → kategori
const GAME_COMMANDS = new Set();

const commandFolders = fs.readdirSync(path.join(__dirname, "commands"));
for (const folder of commandFolders) {
  const commandFiles = fs
    .readdirSync(path.join(__dirname, "commands", folder))
    .filter((f) => f.endsWith(".js"));

  for (const file of commandFiles) {
    try {
      const command = require(path.join(__dirname, "commands", folder, file));
      if ("data" in command && "execute" in command) {
        client.commands.set(command.data.name, command);
        slashCommands.push(command.data.toJSON());

        // Tandai command dari folder "games"
        if (folder === "games") GAME_COMMANDS.add(command.data.name);

        console.log(`✅ Command dimuat: /${command.data.name}`);
      }
    } catch (err) {
      console.log(`⚠️ Gagal load command ${file}: ${err.message}`);
    }
  }
}

// ─── Daftarkan Slash Commands ────────────────────────────
// Discord limit: max 100 per guild + 100 global
// Solusi: 100 utama → guild (instant), sisanya → global (~1 jam propagasi)
const GLOBAL_COMMAND_NAMES = new Set([
  // ── Games & Fun ───────────────────────────────────────────────
  "dare","tebakemoji","tebaklirik","coinflip","rps","trivia","tebakgambar",
  "8ball","cerita","ramalan","meme","kepribadian",
  // ── Admin (yg masih standalone) ──────────────────────────────
  "automod","statschannel","sticky","reaksi",
  // ── Utility ───────────────────────────────────────────────────
  "event","tiket","serverinfo","quote","userinfo",
  "lombaaktif","rep",
  // ── 20 game multiplayer ───────────────────────────────────────
  "nhie","truthordare","siapaygpaling","bomwaktu","ceritaberantai",
  "balapketik","katatabu","akordkata","ulartangga","rebut",
  "pompom","tebaksuara","kolom","susunkata","rolet",
  "detektifkata","katakilat","triviabattle","rpstournament","tebakfilm",
  // ── Economy ───────────────────────────────────────────────────
  "kerjasampingan","saham","tokomember","cariloot","heist","gadai","riwayatkoin","pajaklihat",
  // ── Games ─────────────────────────────────────────────────────
  "tebakangka","duoketik","cerdascermat","mathbattle","countryquiz","anagram","tebakwarna","kartupas","siapberani","wordsearch","tebaksuhu","mimikri",
  // ── Social ────────────────────────────────────────────────────
  "pujian","anonpesan","pasanganhari","votelagu","moodserver","tandatangan","reviewmember","kolaborasi","captionfoto",
  // ── Profile & Achievement ─────────────────────────────────────
  "lencana","bio","prestasi","rankcard","gantiwarna","koleksi",
  // ── Fun & AI ──────────────────────────────────────────────────
  "zodiak","resep","suratkinta","filosofi","cekvibe","namakarakter","debatai","ceritahoror",
  // ── Fun AI Extras ─────────────────────────────────────────────
  "hdfoto",
]);

const guildCommands  = slashCommands.filter(c => !GLOBAL_COMMAND_NAMES.has(c.name));
const globalCommands = slashCommands.filter(c =>  GLOBAL_COMMAND_NAMES.has(c.name));

const rest = new REST().setToken(process.env.DISCORD_TOKEN);
(async () => {
  try {
    console.log("⏳ Mendaftarkan slash commands...");
    if (process.env.DISCORD_GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(
          process.env.DISCORD_CLIENT_ID,
          process.env.DISCORD_GUILD_ID
        ),
        { body: guildCommands }
      );
      console.log(`✅ ${guildCommands.length} guild commands terdaftar (instant)!`);
    }
    await rest.put(
      Routes.applicationCommands(process.env.DISCORD_CLIENT_ID),
      { body: globalCommands }
    );
    console.log(`✅ ${globalCommands.length} global commands terdaftar (~1 jam muncul)!`);
  } catch (error) {
    console.error("❌ Gagal daftarkan commands:", error.message);
  }
})();

// ─── Load Events ─────────────────────────────────────────
const eventFiles = fs
  .readdirSync(path.join(__dirname, "events"))
  .filter((f) => f.endsWith(".js"));

for (const file of eventFiles) {
  const event = require(path.join(__dirname, "events", file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
  console.log(`✅ Event dimuat: ${event.name}`);
}

// ─── Cari channel game (otomatis atau dari config) ────────
function getGameChannel(guild) {
  const config = loadConfig(guild.id);
  if (config.gameChannelId) {
    const ch = guild.channels.cache.get(config.gameChannelId);
    if (ch) return ch;
  }
  // Fallback: cari channel dengan kata "game" atau "gaming"
  return (
    guild.channels.cache.find((c) => c.name.includes("gaming-chat")) ||
    guild.channels.cache.find((c) => c.name.includes("game")) ||
    guild.channels.cache.find((c) => c.name.includes("gaming"))
  );
}

// ─── Handle Interaksi ────────────────────────────────────
client.on("interactionCreate", async (interaction) => {
  const ww  = require("./utils/werewolfManager");
  const mf  = require("./utils/mafiaManager");
  const wwCmd = require("./commands/games/werewolf");
  const mfCmd = require("./commands/games/mafia");
  const { getGame, getGameByDM } = ww;
  const { endNight, endDay }     = wwCmd;

  // ── Tombol vote siang (di channel) ───────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("ww_vote_")) {
    const parts    = interaction.customId.split("_"); // ww_vote_guildId_targetId
    const guildId  = parts[2];
    const targetId = parts[3];
    const game     = getGame(guildId);

    if (!game || game.phase !== "day") return interaction.reply({ content: "❌ Voting sudah ditutup!", ephemeral: true });
    if (!game.players.has(interaction.user.id)) return interaction.reply({ content: "❌ Kamu bukan peserta!", ephemeral: true });

    const voter  = game.players.get(interaction.user.id);
    if (!voter.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });

    const target = game.players.get(targetId);
    if (!target?.alive) return interaction.reply({ content: "❌ Target tidak valid!", ephemeral: true });

    game.votes.set(interaction.user.id, targetId);
    const alive = require("./utils/werewolfManager").getAlivePlayers(game);

    await interaction.reply({
      content: `✅ Kamu vote **${target.username}** (${game.votes.size}/${alive.length})`,
      ephemeral: true,
    });

    if (game.votes.size >= alive.length) {
      clearTimeout(game.dayTimer);
      await endDay(game, interaction.guild);
    }
    return;
  }

  // ── Tombol POLL ──────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("poll_")) {
    const parts  = interaction.customId.split("_"); // poll_<interactionId>_<idx>
    const pollId = `poll_${parts[1]}`;
    const idx    = parseInt(parts[2]);
    const { activePolls } = require("./commands/utility/poll");
    const poll   = activePolls.get(pollId);

    if (!poll || poll.ended)
      return interaction.reply({ content: "❌ Polling sudah selesai!", ephemeral: true });
    if (poll.votes.has(interaction.user.id))
      return interaction.reply({ content: "❌ Kamu sudah vote!", ephemeral: true });

    poll.votes.set(interaction.user.id, idx);
    poll.counts[idx]++;
    return interaction.reply({ content: `✅ Vote masuk untuk **${poll.options[idx]}**!`, ephemeral: true });
  }

  // ── Tombol GIVEAWAY ───────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("gw_")) {
    const { activeGW } = require("./commands/utility/giveaway");
    const gw = activeGW.get(interaction.customId);

    if (!gw || gw.ended)
      return interaction.reply({ content: "❌ Giveaway sudah selesai!", ephemeral: true });
    if (gw.peserta.has(interaction.user.id))
      return interaction.reply({ content: "✅ Kamu sudah terdaftar!", ephemeral: true });

    gw.peserta.add(interaction.user.id);
    return interaction.reply({ content: `🎉 Kamu ikut giveaway **${gw.hadiah}**! (${gw.peserta.size} peserta)`, ephemeral: true });
  }

  // ── BLACKJACK ────────────────────────────────────────────────────────────
  if (interaction.isButton() && (interaction.customId.startsWith("bj_hit_") || interaction.customId.startsWith("bj_stand_"))) {
    const bj = require("./commands/games/blackjack");
    const parts  = interaction.customId.split("_");
    const action = parts[1]; // hit atau stand
    const gameId = parts.slice(2).join("_");
    if (action === "hit")   return bj.handleHit(interaction, gameId);
    if (action === "stand") return bj.handleStand(interaction, gameId);
  }

  // ── TIC TAC TOE ──────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("ttt_")) {
    const ttt    = require("./commands/games/tictactoe");
    const parts  = interaction.customId.split("_"); // ttt_<idx>_<gameId>
    const idx    = parseInt(parts[1]);
    const gameId = parts.slice(2).join("_");
    return ttt.handleMove(interaction, idx, gameId);
  }

  // ── SUIT ─────────────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("suit_")) {
    const suit   = require("./commands/games/suit");
    const parts  = interaction.customId.split("_"); // suit_<pilihan>_<gameId>
    const pilihan = parts[1];
    const gameId  = parts.slice(2).join("_");
    return suit.handlePilih(interaction, gameId, pilihan);
  }

  // ── MINTA KOIN ───────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("minta_")) {
    const minta  = require("./commands/economyfun/minta");
    const parts  = interaction.customId.split("_");
    // minta_acc_minta_<id>_<ts> atau minta_tolak_minta_<id>_<ts>
    const action = parts[1];
    const gameId = parts.slice(2).join("_");
    if (action === "acc")   return minta.handleAcc(interaction, gameId);
    if (action === "tolak") return minta.handleTolak(interaction, gameId);
  }

  // ── KEPRIBADIAN ──────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("kprib_")) {
    const kp     = require("./commands/fun/kepribadian");
    const parts  = interaction.customId.split("_"); // kprib_<ansIdx>_<gameId...>
    const ansIdx = parseInt(parts[1]);
    const gameId = parts.slice(2).join("_");
    return kp.handleAnswer(interaction, gameId, ansIdx);
  }

  // ── Tombol TIKET ─────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId === "tiket_buka") {
    const tiketCmd = require("./commands/utility/tiket");
    return tiketCmd.handleOpen(interaction);
  }
  if (interaction.isButton() && interaction.customId === "tiket_tutup") {
    const tiketCmd = require("./commands/utility/tiket");
    return tiketCmd.handleClose(interaction);
  }

  // ── Tombol vote Mafia siang ───────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("mf_vote_")) {
    const parts    = interaction.customId.split("_");
    const guildId  = parts[2];
    const targetId = parts[3];
    const game     = mf.getGame(guildId);

    if (!game || game.phase !== "day") return interaction.reply({ content: "❌ Voting sudah ditutup!", ephemeral: true });
    if (!game.players.has(interaction.user.id)) return interaction.reply({ content: "❌ Kamu bukan peserta!", ephemeral: true });
    const voter = game.players.get(interaction.user.id);
    if (!voter.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });
    const target = game.players.get(targetId);
    if (!target?.alive) return interaction.reply({ content: "❌ Target tidak valid!", ephemeral: true });

    game.votes.set(interaction.user.id, targetId);
    const alive = mf.getAlivePlayers(game);

    await interaction.reply({ content: `✅ Kamu curigai **${target.username}** (${game.votes.size}/${alive.length})`, ephemeral: true });

    if (game.votes.size >= alive.length) {
      clearTimeout(game.dayTimer);
      await mfCmd.endDay(game, interaction.guild);
    }
    return;
  }

  // ── Select menu malam (di DM) ─────────────────────────────────────────────
  if (interaction.isStringSelectMenu()) {
    const customId = interaction.customId;
    const guild    = client.guilds.cache.find(g => customId.includes(g.id));
    if (!guild) return;

    // ── Cek apakah ini menu Mafia ──────────────────────────────────────────
    const isMafiaMenu = customId.startsWith("mf_kill_") || customId.startsWith("mf_protect_") || customId.startsWith("mf_check_");
    if (isMafiaMenu) {
      const mGame = mf.getGame(guild.id);
      if (!mGame || mGame.phase !== "night")
        return interaction.reply({ content: "❌ Malam sudah berakhir!", ephemeral: true });

      const targetId = interaction.values[0];
      const actor    = mGame.players.get(interaction.user.id);
      if (!actor?.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });
      const target = mGame.players.get(targetId);

      if (customId.startsWith("mf_kill_")) {
        if (actor.role !== "MAFIA" && actor.role !== "DON")
          return interaction.reply({ content: "❌ Bukan peranmu!", ephemeral: true });
        mGame.nightActions.mafiaVotes.set(interaction.user.id, targetId);
        await interaction.update({
          embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("🔫 Target Dipilih!").setDescription(`Kamu memilih **${target?.username}**.\n\n_Tunggu pagi tiba..._`)],
          components: [],
        });
        const mafias = mf.getMafiaPlayers(mGame);
        if (mGame.nightActions.mafiaVotes.size >= mafias.length) await mafiaCheckNight(mGame, guild);
      }
      else if (customId.startsWith("mf_protect_")) {
        if (actor.role !== "DOCTOR") return interaction.reply({ content: "❌ Bukan peranmu!", ephemeral: true });
        mGame.nightActions.doctorSave = targetId;
        await interaction.update({
          embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("💊 Pasien Dilindungi!").setDescription(`Kamu melindungi **${target?.username}** malam ini.`)],
          components: [],
        });
        await mafiaCheckNight(mGame, guild);
      }
      else if (customId.startsWith("mf_check_")) {
        if (actor.role !== "DETECTIVE") return interaction.reply({ content: "❌ Bukan peranmu!", ephemeral: true });
        // Don terlihat sebagai Warga biasa
        const isMafia = target?.role === "MAFIA";
        mGame.nightActions.detectiveResult = { checked: targetId, isMafia };
        await interaction.update({
          embeds: [
            new EmbedBuilder()
              .setColor(isMafia ? 0xed4245 : 0x57f287)
              .setTitle("🕵️ Hasil Penyelidikan!")
              .setDescription(isMafia
                ? `**${target?.username}** adalah 🔫 **MAFIA**! Tangkap dia!`
                : `**${target?.username}** tampak **BERSIH** — bukan Mafia.\n_(hati-hati, Don Mafia terlihat bersih!)_`
              ),
          ],
          components: [],
        });
        await mafiaCheckNight(mGame, guild);
      }
      return;
    }

    // ── Werewolf select menu ────────────────────────────────────────────────
    const game = getGame(guild.id);
    if (!game || game.phase !== "night") {
      return interaction.reply({ content: "❌ Malam sudah berakhir, terlambat!", ephemeral: true });
    }

    const targetId = interaction.values[0];
    const actor    = game.players.get(interaction.user.id);
    if (!actor?.alive) return interaction.reply({ content: "❌ Kamu sudah mati!", ephemeral: true });

    // Serigala memilih korban
    if (customId.startsWith("ww_kill_")) {
      if (actor.role !== "WEREWOLF") return interaction.reply({ content: "❌ Bukan peranmu!", ephemeral: true });
      const target = game.players.get(targetId);
      game.nightActions.wwVotes.set(interaction.user.id, targetId);

      await interaction.update({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("🐺 Korban Dipilih!")
            .setDescription(`Kamu memilih **${target?.username}** sebagai korban malam ini.\n\n_Tunggu fajar tiba..._`)
        ],
        components: [],
      });

      // Cek apakah semua serigala sudah vote
      const wolves = require("./utils/werewolfManager").getPlayersByRole(game, "WEREWOLF");
      if (game.nightActions.wwVotes.size >= wolves.length) await checkAndEndNight(game, guild);
      return;
    }

    // Dokter melindungi
    if (customId.startsWith("ww_protect_")) {
      if (actor.role !== "DOCTOR") return interaction.reply({ content: "❌ Bukan peranmu!", ephemeral: true });
      const target = game.players.get(targetId);
      game.nightActions.doctorSave = targetId;

      await interaction.update({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("💉 Pasien Dilindungi!")
            .setDescription(`Kamu melindungi **${target?.username}** malam ini.\n\n_Semoga pilihanmu tepat..._`)
        ],
        components: [],
      });

      await checkAndEndNight(game, guild);
      return;
    }

    // Peramal mengintip
    if (customId.startsWith("ww_check_")) {
      if (actor.role !== "SEER") return interaction.reply({ content: "❌ Bukan peranmu!", ephemeral: true });
      const target = game.players.get(targetId);
      const isWolf = target?.role === "WEREWOLF";
      game.nightActions.seerResult = { checked: targetId, isWolf };

      await interaction.update({
        embeds: [
          new EmbedBuilder()
            .setColor(isWolf ? 0xed4245 : 0x57f287)
            .setTitle("🔮 Hasil Penglihatan!")
            .setDescription(
              isWolf
                ? `**${target?.username}** adalah 🐺 **SERIGALA**! Yakinkan warga untuk menyingkirkannya!`
                : `**${target?.username}** adalah 🧑 **WARGA** — bukan serigala. Aman!`
            )
        ],
        components: [],
      });

      await checkAndEndNight(game, guild);
      return;
    }
  }

  // ── NIKAH ────────────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("nikah_acc_")) {
    const nikah  = require("./commands/fun/nikah");
    const gameId = interaction.customId.slice("nikah_acc_".length);
    return nikah.handleAcc(interaction, gameId);
  }
  if (interaction.isButton() && interaction.customId.startsWith("nikah_tolak_")) {
    const nikah  = require("./commands/fun/nikah");
    const gameId = interaction.customId.slice("nikah_tolak_".length);
    return nikah.handleTolak(interaction, gameId);
  }

  // ── DUNGEON ───────────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("dg_join_")) {
    const dg     = require("./commands/games/dungeon");
    const gameId = interaction.customId.slice("dg_join_".length);
    return dg.handleJoin(interaction, gameId);
  }
  if (interaction.isButton() && interaction.customId.startsWith("dg_mulai_")) {
    const dg     = require("./commands/games/dungeon");
    const gameId = interaction.customId.slice("dg_mulai_".length);
    return dg.handleMulaiRaid(interaction, gameId);
  }
  if (interaction.isButton() && interaction.customId.startsWith("dg_serang_")) {
    const dg     = require("./commands/games/dungeon");
    const gameId = interaction.customId.slice("dg_serang_".length);
    return dg.handleSerang(interaction, gameId);
  }

  // ── DEBAT AI ──────────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("debat_argumen_")) {
    const debat  = require("./commands/fun/debat");
    const gameId = interaction.customId.slice("debat_argumen_".length);
    return debat.handleArgumen(interaction, gameId);
  }

  // ── DUEL ──────────────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("duel_acc_")) {
    const duel   = require("./commands/games/duel");
    const duelId = interaction.customId.slice("duel_acc_".length);
    return duel.handleAcc(interaction, duelId);
  }
  if (interaction.isButton() && interaction.customId.startsWith("duel_tolak_")) {
    const duel   = require("./commands/games/duel");
    const duelId = interaction.customId.slice("duel_tolak_".length);
    return duel.handleTolak(interaction, duelId);
  }

  // ── ROAST BATTLE ──────────────────────────────────────────────────────────
  if (interaction.isButton() && interaction.customId.startsWith("rb_acc_")) {
    const rb      = require("./commands/fun/roastbattle");
    const battleId = interaction.customId.slice("rb_acc_".length);
    return rb.handleAcc(interaction, battleId);
  }
  if (interaction.isButton() && interaction.customId.startsWith("rb_vote_")) {
    const rb    = require("./commands/fun/roastbattle");
    const parts = interaction.customId.split("_"); // rb_vote_<battleId>_<side>
    const side  = parts[parts.length-1];
    const battleId = parts.slice(2,-1).join("_");
    return rb.handleVote(interaction, battleId, side);
  }

  // ── Slash command biasa ───────────────────────────────────────────────────
  if (!interaction.isChatInputCommand()) return;
  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  // Cek channel khusus game
  if (GAME_COMMANDS.has(interaction.commandName)) {
    const gameChannel = getGameChannel(interaction.guild);
    if (gameChannel && interaction.channelId !== gameChannel.id) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("🎮 Salah Channel!")
            .setDescription(`Perintah game hanya bisa di ${gameChannel}! Pergi ke sana ya 😊`)
            .setFooter({ text: `/${interaction.commandName} • Khusus channel game` }),
        ],
        ephemeral: true,
      });
    }
  }

  // ── Hapus AFK saat user pakai slash command ──────────────────────────────
  if (interaction.commandName !== "afk") {
    try {
      const afkCmd = require("./commands/utility/afk");
      const uid = interaction.user.id;
      if (afkCmd.afkStore.has(uid)) {
        afkCmd.afkStore.delete(uid);
        const all = afkCmd.loadAfk();
        delete all[uid];
        afkCmd.saveAfk(all);
        await interaction.channel?.send({
          embeds: [new EmbedBuilder().setColor(0x57f287)
            .setDescription(`✅ ${interaction.user} selamat datang kembali! Status AFK kamu sudah dihapus.`)],
        }).then(m => setTimeout(() => m.delete().catch(() => {}), 5000)).catch(() => {});
      }
    } catch {}
  }

  // ── Safety net: patch interaction.reply agar tidak pernah timeout ─────────
  // Kalau command sudah defer, reply() otomatis jadi editReply()
  const _origReply = interaction.reply.bind(interaction);
  interaction.reply = async (opts) => {
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply(opts).catch(() => {});
    }
    return _origReply(opts);
  };

  // Auto-defer setelah 2 detik kalau command belum balas sama sekali
  const autoDefer = setTimeout(async () => {
    if (!interaction.replied && !interaction.deferred) {
      await interaction.deferReply().catch(() => {});
    }
  }, 2000);

  try {
    await command.execute(interaction, client);
    clearTimeout(autoDefer);
  } catch (error) {
    clearTimeout(autoDefer);
    console.error(`❌ Error /${interaction.commandName}:`, error.message);
    const msg = { content: "❌ Terjadi error, coba lagi ya!", flags: 64 };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(msg).catch(() => {});
    } else {
      await interaction.reply(msg).catch(() => {});
    }
  }
});

// Cek apakah semua aksi malam Werewolf selesai
async function checkAndEndNight(game, guild) {
  const { getPlayersByRole } = require("./utils/werewolfManager");
  const { endNight }         = require("./commands/games/werewolf");
  const wolves  = getPlayersByRole(game, "WEREWOLF");
  const doctors = getPlayersByRole(game, "DOCTOR");
  const seers   = getPlayersByRole(game, "SEER");

  const wolfDone   = wolves.length  === 0 || game.nightActions.wwVotes.size >= wolves.length;
  const doctorDone = doctors.length === 0 || game.nightActions.doctorSave !== null;
  const seerDone   = seers.length   === 0 || game.nightActions.seerResult !== null;

  if (wolfDone && doctorDone && seerDone) await endNight(game, guild);
}

// Cek apakah semua aksi malam Mafia selesai
async function mafiaCheckNight(game, guild) {
  const mf  = require("./utils/mafiaManager");
  const cmd = require("./commands/games/mafia");

  const mafias    = mf.getMafiaPlayers(game);
  const doctors   = mf.getPlayersByRole(game, "DOCTOR");
  const detectives = mf.getPlayersByRole(game, "DETECTIVE");

  const mafiaDone  = mafias.length     === 0 || game.nightActions.mafiaVotes.size >= mafias.length;
  const docDone    = doctors.length    === 0 || game.nightActions.doctorSave !== null;
  const detecDone  = detectives.length === 0 || game.nightActions.detectiveResult !== null;

  if (mafiaDone && docDone && detecDone) await cmd.endNight(game, guild);
}

// ─── Health-check HTTP server (untuk deployment) ─────────
const http = require("http");
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200);
  res.end("Rapp Bot is running!");
}).listen(PORT);

// ─── Login Bot ───────────────────────────────────────────
client.login(process.env.DISCORD_TOKEN);
