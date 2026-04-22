const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const SNAKES = { 99:4, 87:24, 62:19, 54:34, 17:7 };
const LADDERS = { 4:14, 9:31, 20:38, 28:84, 40:59, 51:67, 63:81, 71:91 };

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ulartangga")
    .setDescription("🎲 Ular Tangga — siapa yang duluan sampai 100? Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("ut_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("ut_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x27ae60).setTitle("🎲 ULAR TANGGA")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Lempar dadu bergantian, pertama capai 100 menang!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "ut_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "ut_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        const positions = Object.fromEntries(players.map(id => [id, 0]));
        activeGames.set(cid, { players: [...players], positions, idx: 0 });
        await btn.deferUpdate();
        await playTurn(cid, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playTurn(cid, channel) {
  const game = activeGames.get(cid);
  if (!game) return;

  const current = game.players[game.idx];
  const pos = game.positions[current];

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("ut_roll").setLabel("🎲 Lempar Dadu!").setStyle(ButtonStyle.Primary),
  );

  const boardDesc = () => game.players.map(id => {
    const p = game.positions[id];
    return `${id === current ? "🎯" : "•"} <@${id}> — kotak **${p}**`;
  }).join("\n");

  const turnMsg = await channel.send({
    embeds: [new EmbedBuilder().setColor(0x27ae60).setTitle("🎲 Ular Tangga")
      .setDescription(`Giliran <@${current}>!\n\n${boardDesc()}\n\nKlik tombol untuk lempar dadu!`)
      .setFooter({ text: `🐍 Ular: 99→4, 87→24, 62→19 | 🪜 Tangga: 4→14, 9→31, 20→38, 28→84` })],
    components: [row],
  });

  const rc = turnMsg.createMessageComponentCollector({ filter: m => m.user.id === current, time: 30_000, max: 1 });

  rc.on("collect", async btn => {
    const dice = Math.floor(Math.random() * 6) + 1;
    let newPos = pos + dice;
    let extra = "";

    if (newPos > 100) { newPos = pos; extra = " (terlalu jauh, tetap di tempat)"; }
    else if (SNAKES[newPos]) { extra = ` → 🐍 Kena ular! Turun ke **${SNAKES[newPos]}**`; newPos = SNAKES[newPos]; }
    else if (LADDERS[newPos]) { extra = ` → 🪜 Naik tangga! Lompat ke **${LADDERS[newPos]}**`; newPos = LADDERS[newPos]; }

    game.positions[current] = newPos;

    await btn.update({
      embeds: [new EmbedBuilder().setColor(0x27ae60).setTitle("🎲 Ular Tangga")
        .setDescription(`<@${current}> lempar **${dice}** 🎲\nPosisi: **${pos}** → **${newPos}**${extra}\n\n${boardDesc()}`)],
      components: [],
    });

    if (newPos >= 100) {
      activeGames.delete(cid);
      const fs = require("fs"), path = require("path");
      const EDATA = path.join(__dirname, "../../data/economy.json");
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
      if (!econ[current]) econ[current] = { coins: 0 };
      econ[current].coins = (econ[current].coins||0) + 80;
      fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
      return channel.send({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("🏆 MENANG!")
        .setDescription(`<@${current}> **MENANG!** Berhasil sampai kotak 100! 🎉\n\n💰 +80 koin!`)] });
    }

    game.idx = (game.idx + 1) % game.players.length;
    setTimeout(() => playTurn(cid, channel), 3000);
  });

  rc.on("end", async (col) => {
    if (col.size === 0) {
      await turnMsg.edit({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⏰ Timeout!")
        .setDescription(`<@${current}> tidak lempar dadu, skip giliran!`)], components: [] });
      game.idx = (game.idx + 1) % game.players.length;
      setTimeout(() => playTurn(cid, channel), 2000);
    }
  });
}
