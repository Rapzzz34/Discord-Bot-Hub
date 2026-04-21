const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const QUESTIONS = [
  "🤔 Kalau kamu bisa punya 1 kekuatan super, apa pilihanmu?",
  "😂 Ceritakan momen paling memalukan yang mau kamu akui!",
  "🌍 Kalau bisa pergi ke mana saja sekarang, kamu mau ke mana?",
  "🍕 Makanan apa yang bisa kamu makan setiap hari?",
  "🎵 Lagu apa yang lagi sering kamu dengerin?",
  "🎮 Game apa yang paling banyak makan waktu kamu?",
  "💭 Apa hal random yang sering kamu pikirkan sebelum tidur?",
  "🌙 Pilih: tidur 12 jam atau tidak tidur 24 jam?",
  "🔮 Kalau bisa lihat masa depan, mau lihat apa?",
  "🐾 Pilih peliharaan: kucing, anjing, atau reptil?",
  "💸 Kalau dikasih 10 juta sekarang, buat apa?",
  "🎭 Ceritakan hal paling konyol yang pernah kamu lakuin!",
  "⚡ Pilih: bisa terbang atau bisa menghilang?",
  "🌈 Warna favorit kamu dan alasannya?",
  "🤝 Sebutkan 1 hal yang kamu kagumi dari orang di sebelah kamu!",
  "🎯 Apa resolusi/tujuan hidupmu tahun ini?",
  "😴 Berapa jam idealnya kamu tidur?",
  "🍦 Rasa es krim favorit?",
  "📱 App apa yang paling sering kamu buka hari ini?",
  "🌟 Kalau kamu bisa jadi tokoh fiksi manapun, kamu pilih siapa?",
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rolet")
    .setDescription("🎡 Rolet Pertanyaan — spin roda, jawab pertanyaan acak! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("rl_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("rl_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xf1c40f).setTitle("🎡 ROLET PERTANYAAN")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Giliran bergilir — spin roda dan jawab pertanyaan!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "rl_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "rl_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        activeGames.set(cid, { players: [...players], idx: 0, round: 0 });
        await btn.deferUpdate();
        await playTurn(cid, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playTurn(cid, channel) {
  const game = activeGames.get(cid);
  if (!game || game.round >= game.players.length * 2) {
    activeGames.delete(cid);
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xf1c40f).setTitle("🎡 Rolet Selesai!")
      .setDescription("Seru banget! Terima kasih sudah main 🎉")] });
  }

  const current = game.players[game.idx];
  game.round++;

  const spinRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("rl_spin").setLabel("🎡 Putar Roda!").setStyle(ButtonStyle.Primary),
  );

  const turnMsg = await channel.send({
    embeds: [new EmbedBuilder().setColor(0xf1c40f).setTitle(`🎡 Giliran <@${current}>`)
      .setDescription(`<@${current}> klik tombol untuk spin roda!`)],
    components: [spinRow],
  });

  const rc = turnMsg.createMessageComponentCollector({ filter: m => m.user.id === current, time: 20_000, max: 1 });

  rc.on("collect", async btn => {
    const q = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
    await btn.update({
      embeds: [new EmbedBuilder().setColor(0xf1c40f).setTitle(`🎡 Ronde ${game.round}`)
        .setDescription(`**<@${current}> dapat pertanyaan:**\n\n${q}\n\n_Jawab di chat!_`)
        .setFooter({ text: "Tidak wajib jawab panjang, santai aja 😊" })],
      components: [],
    });
    game.idx = (game.idx + 1) % game.players.length;
    setTimeout(() => playTurn(cid, channel), 20_000);
  });

  rc.on("end", async (col) => {
    if (col.size === 0) {
      await turnMsg.edit({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⏰ Timeout!")
        .setDescription(`<@${current}> tidak spin, skip!`)], components: [] });
      game.idx = (game.idx + 1) % game.players.length;
      setTimeout(() => playTurn(cid, channel), 2000);
    }
  });
}
