const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const TEMA = [
  "Di sebuah hutan misterius, seorang anak menemukan pintu ajaib...",
  "Tiba-tiba lampu mati dan semua orang di Discord saling tatap...",
  "Seekor kucing berbicara kepada pemiliknya dan berkata...",
  "Di hari yang cerah, seekor naga mendarat di tengah kota...",
  "Seorang siswa menemukan buku pelajaran yang bisa menjawab semua soal...",
  "Di planet yang jauh, robot pertama kali merasakan rindu...",
  "Seorang chef membuat masakan yang bisa membuat orang tertawa terus...",
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ceritaberantai")
    .setDescription("📖 Cerita Berantai — sambung cerita bergantian! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("cb_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("cb_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x2ecc71).setTitle("📖 CERITA BERANTAI")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Sambung cerita bergantian — 1 kalimat per giliran!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "cb_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "cb_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");

        const tema = TEMA[Math.floor(Math.random() * TEMA.length)];
        const game = { players: [...players], idx: 0, story: [tema], round: 0, maxRounds: players.length * 3 };
        activeGames.set(cid, game);

        await btn.update({
          embeds: [new EmbedBuilder().setColor(0x2ecc71).setTitle("📖 Cerita Dimulai!")
            .setDescription(`**Pembuka:**\n_${tema}_\n\n✏️ <@${game.players[0]}> lanjutkan dengan **1 kalimat**!`)
            .setFooter({ text: "Kirim kalimat lanjutan di chat! (max 200 karakter)" })],
          components: [],
        });
        await playTurn(cid, game, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playTurn(cid, game, channel) {
  if (game.round >= game.maxRounds) {
    activeGames.delete(cid);
    const full = game.story.join(" ");
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x2ecc71).setTitle("📖 Cerita Selesai!")
      .setDescription(`**${full.slice(0, 2000)}**`)
      .setFooter({ text: "Itulah cerita kalian bersama! 🎉" })] });
  }

  const current = game.players[game.idx];
  game.round++;

  await channel.send({ embeds: [new EmbedBuilder().setColor(0x2ecc71)
    .setTitle(`📖 Giliran <@${current}> — Ronde ${game.round}/${game.maxRounds}`)
    .setDescription(`**Cerita sejauh ini:**\n_${game.story.slice(-3).join(" ")}..._\n\n✏️ <@${current}> lanjutkan!`)
    .setFooter({ text: "30 detik · 1 kalimat saja · max 200 karakter" })] });

  const mc = channel.createMessageCollector({ filter: m => m.author.id === current && !m.author.bot, time: 30_000, max: 1 });

  mc.on("collect", async msg => {
    const sentence = msg.content.slice(0, 200).trim();
    if (sentence.length < 3) return;
    game.story.push(sentence);
    await msg.react("✅");
    game.idx = (game.idx + 1) % game.players.length;
    setTimeout(() => playTurn(cid, game, channel), 2000);
  });

  mc.on("end", async (collected) => {
    if (collected.size === 0) {
      await channel.send({ content: `⏰ <@${current}> timeout — skip giliran!` });
      game.story.push("_(diam seribu bahasa...)_");
      game.idx = (game.idx + 1) % game.players.length;
      setTimeout(() => playTurn(cid, game, channel), 2000);
    }
  });
}
