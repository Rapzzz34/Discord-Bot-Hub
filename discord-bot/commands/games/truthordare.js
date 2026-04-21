const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const TRUTH = [
  "Siapa yang paling kamu kagumi di server ini?","Apa rahasia terbesar kamu yang belum pernah diceritain?",
  "Pernah suka sama teman di server ini?","Apa hal paling memalukan yang pernah kamu lakuin?",
  "Kalau bisa tuker hidup sama seseorang di sini, sama siapa?","Apa kebohongan terbesar yang pernah kamu bilang?",
  "Siapa yang menurutmu paling lucu di server ini?","Pernah bohong sama orang tua soal apa?",
  "Apa hal yang paling kamu sesali dalam hidup?","Siapa yang paling ingin kamu hubungi tapi takut?",
  "Apa hal paling konyol yang pernah kamu lakuin karena suka seseorang?","Pernah nangis karena hal sepele?",
  "Apa hal yang paling kamu takutin?","Kalau bisa hapus satu kenangan, kenangan apa?",
  "Apa aplikasi yang paling sering kamu pakai tapi malu ngakuin?",
];

const DARE = [
  "Kirim foto selfie sekarang di channel ini!","Ketik 'aku anak baik' 10 kali berturut-turut",
  "Mention seseorang di sini dan bilang hal positif tentang mereka","Tag 3 orang dan bilang mereka keren",
  "Ceritakan lelucon (wajib ada yang ketawa)","Tulis lirik lagu favorit kamu sekarang",
  "Bikin kalimat dengan setiap huruf nama kamu","Kirim gif paling random yang ada di HP kamu",
  "Tiru gaya bicara seseorang di server ini (jangan kasih tau siapa)","Ketik semua dengan huruf kapital selama 2 menit",
  "Kirim emoji yang paling menggambarkan mood kamu sekarang + penjelasan",
  "Balas pesan seseorang dengan puisi singkat","Buat status Discord yang absurd dan screenshot",
  "Sebut 5 hal yang kamu syukuri hari ini","Ubah nickname kamu jadi nama hewan selama 5 menit",
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("truthordare")
    .setDescription("🎭 Truth or Dare bareng! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Game sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const game = { players, currentIdx: 0, round: 0 };
    activeGames.set(cid, game);

    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("tod_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("tod_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xe91e63).setTitle("🎭 TRUTH OR DARE")
      .setDescription(`Klik **✋ Ikut!** untuk bergabung!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Giliran bergilir — pilih Truth atau Dare!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "tod_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "tod_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        await btn.update({ embeds: [new EmbedBuilder().setColor(0xe91e63).setTitle("🎭 Game Dimulai!")
          .setDescription(players.map(id=>`<@${id}>`).join(" · "))], components: [] });
        await playTurn(cid, game, interaction.channel);
      }
    });
    col.on("end", async (_, r) => {
      if (r !== "started") {
        activeGames.delete(cid);
        await msg.edit({ components: [] }).catch(() => {});
      }
    });
  },
};

async function playTurn(cid, game, channel) {
  const MAX_ROUNDS = game.players.length * 2;
  if (game.round >= MAX_ROUNDS) {
    activeGames.delete(cid);
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xe91e63).setTitle("🎭 Game Selesai!").setDescription("Semua udah dapet giliran! GG 🎉")] });
  }

  const player = game.players[game.currentIdx];
  game.round++;

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("tod_truth").setLabel("🤔 Truth").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("tod_dare").setLabel("😈 Dare").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("tod_skip").setLabel("⏭️ Skip").setStyle(ButtonStyle.Secondary),
  );

  const turnMsg = await channel.send({
    embeds: [new EmbedBuilder().setColor(0xe91e63).setTitle(`🎭 Ronde ${game.round} — Giliran <@${player}>`)
      .setDescription(`<@${player}> pilih **Truth** atau **Dare**?\n\n⏰ 20 detik untuk memilih!`)],
    components: [row],
  });

  const rc = turnMsg.createMessageComponentCollector({ filter: m => m.user.id === player, time: 20_000 });

  rc.on("collect", async btn => {
    rc.stop("chosen");
    let content, color;
    if (btn.customId === "tod_truth") {
      content = TRUTH[Math.floor(Math.random() * TRUTH.length)];
      color = 0x5865f2;
      await btn.update({ embeds: [new EmbedBuilder().setColor(color).setTitle("🤔 TRUTH!")
        .setDescription(`<@${player}> harus jawab:\n\n**"${content}"**\n\n_Jawab jujur di chat!_`)], components: [] });
    } else if (btn.customId === "tod_dare") {
      content = DARE[Math.floor(Math.random() * DARE.length)];
      color = 0xed4245;
      await btn.update({ embeds: [new EmbedBuilder().setColor(color).setTitle("😈 DARE!")
        .setDescription(`<@${player}> harus:\n\n**${content}**\n\n_Lakukan sekarang!_`)], components: [] });
    } else {
      await btn.update({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⏭️ Skip!")
        .setDescription(`<@${player}> skip giliran ini.`)], components: [] });
    }
    game.currentIdx = (game.currentIdx + 1) % game.players.length;
    setTimeout(() => playTurn(cid, game, channel), 8000);
  });

  rc.on("end", async (_, r) => {
    if (r !== "chosen") {
      await turnMsg.edit({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⏰ Timeout!")
        .setDescription(`<@${player}> ga milih, skip otomatis!`)], components: [] });
      game.currentIdx = (game.currentIdx + 1) % game.players.length;
      setTimeout(() => playTurn(cid, game, channel), 4000);
    }
  });
}
