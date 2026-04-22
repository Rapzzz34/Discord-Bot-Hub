const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("akordkata")
    .setDescription("🔗 Akord Kata — hubungkan kata satu sama lain! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const STARTERS = ["LAUT","API","POHON","RUMAH","BULAN","BUKU","KUCING","MAKAN","TIDUR","JALAN"];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("ak_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("ak_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x6c5ce7).setTitle("🔗 AKORD KATA")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Sambung kata yang berhubungan secara logis dengan kata sebelumnya!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "ak_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "ak_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        const first = STARTERS[Math.floor(Math.random() * STARTERS.length)];
        const game = { players: [...players], scores: {}, idx: 0, chain: [first], round: 0 };
        activeGames.set(cid, game);
        await btn.update({ embeds: [new EmbedBuilder().setColor(0x6c5ce7).setTitle("🔗 Akord Kata Dimulai!")
          .setDescription(`Kata pertama: **${first}**\n\n✏️ <@${game.players[0]}> berikan kata yang berhubungan dengan **"${first}"**!`)], components: [] });
        await playTurn(cid, game, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playTurn(cid, game, channel) {
  const MAX = game.players.length * 4;
  if (game.round >= MAX) {
    activeGames.delete(cid);
    const sorted = Object.entries(game.scores).sort(([,a],[,b]) => b-a);
    const REWARDS = [70, 35, 15];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x6c5ce7).setTitle("🏆 Akord Kata Selesai!")
      .setDescription(`**Rantai kata:** ${game.chain.join(" → ")}\n\n${sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} poin**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n")}`)] });
  }

  const current = game.players[game.idx];
  const lastWord = game.chain[game.chain.length - 1];
  game.round++;

  await channel.send({ embeds: [new EmbedBuilder().setColor(0x6c5ce7)
    .setTitle(`🔗 Giliran <@${current}>`)
    .setDescription(`Kata terakhir: **${lastWord}**\n\nKetik 1 kata yang **berhubungan** dengan **"${lastWord}"**!\n\n_Rantai: ${game.chain.slice(-5).join(" → ")}_`)
    .setFooter({ text: "20 detik untuk menjawab!" })] });

  const mc = channel.createMessageCollector({ filter: m => m.author.id === current && !m.author.bot, time: 20_000, max: 1 });

  mc.on("collect", async msg => {
    const word = msg.content.trim().toUpperCase().split(" ")[0];
    if (word.length < 2) return;
    game.chain.push(word);
    game.scores[current] = (game.scores[current]||0) + 1;
    await msg.react("✅");
    game.idx = (game.idx + 1) % game.players.length;
    setTimeout(() => playTurn(cid, game, channel), 1500);
  });

  mc.on("end", async (col) => {
    if (col.size === 0) {
      await channel.send({ content: `⏰ <@${current}> timeout!` });
      game.chain.push("_(???)_");
      game.idx = (game.idx + 1) % game.players.length;
      setTimeout(() => playTurn(cid, game, channel), 2000);
    }
  });
}
