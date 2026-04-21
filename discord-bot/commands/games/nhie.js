const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const PERTANYAAN = [
  "Pernah pura-pura tidur biar ga disuruh kerja","Pernah ngirim pesan ke orang yang salah",
  "Pernah nonton film horror sendirian dan ketakutan","Pernah stalking mantan di sosmed",
  "Pernah nangis gara-gara game","Pernah bohong soal usia","Pernah makan makanan yang jatuh ke lantai",
  "Pernah sengaja ignore notif dari seseorang","Pernah nyanyi di kamar mandi sekenceng-kencengnya",
  "Pernah blokir orang di medsos karena ga mau ngobrol","Pernah ketawa di situasi yang ga lucu",
  "Pernah pura-pura ga kenal teman di tempat umum","Pernah baca chat orang tanpa bilang",
  "Pernah ghosting orang","Pernah screenshot chat orang buat dikirim ke teman lain",
  "Pernah pake baju yang sama 2 hari berturut-turut","Pernah cemburu sama teman sendiri",
  "Pernah ga mandi lebih dari sehari","Pernah bohong soal kesibukan biar ga diajak keluar",
  "Pernah ngintip notif HP orang lain","Pernah nangis karena drakor/anime",
  "Pernah ngirim voice note padahal bisa ketik","Pernah ketiduran pas video call",
  "Pernah beli sesuatu yang ga perlu karena FOMO","Pernah pura-pura ga baca pesan seseorang",
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("nhie")
    .setDescription("🙋 Never Have I Ever — akui atau malu! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Game sudah aktif!", ephemeral: true });

    const players = new Set([interaction.user.id]);
    const scores = {};

    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("nhie_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("nhie_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x9b59b6).setTitle("🙋 NEVER HAVE I EVER")
      .setDescription(`Klik **✋ Ikut!** untuk bergabung!\n\n**Pemain (${players.size}):**\n${[...players].map(id => `<@${id}>`).join(" ")}`)
      .setFooter({ text: "Yang pernah = klik ✅ | Yang belum = klik ❌" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    activeGames.set(cid, { players, scores, round: 0, msg });

    let started = false;
    const startGame = async (btn) => {
      if (started) return;
      if (players.size < 2) return btn?.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
      started = true;
      col.stop("started");
      await playRound(cid, msg, players, scores, interaction.channel);
    };

    col.on("collect", async btn => {
      if (btn.customId === "nhie_join") {
        players.add(btn.user.id); scores[btn.user.id] = scores[btn.user.id] ?? 0;
        await btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      } else if (btn.customId === "nhie_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        await btn.deferUpdate();
        await startGame(btn);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") await startGame(null); });
  },
};

async function playRound(cid, msg, players, scores, channel) {
  const MAX_ROUNDS = 8;
  const used = new Set();

  const nextRound = async (round) => {
    if (round > MAX_ROUNDS) {
      activeGames.delete(cid);
      const top = Object.entries(scores).sort(([,a],[,b]) => b-a);
      await channel.send({ embeds: [new EmbedBuilder().setColor(0x9b59b6).setTitle("🏁 NHIE Selesai!")
        .setDescription(top.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — pernah **${s}x**`).join("\n") || "Semua masih murni 😇")] });
      return;
    }

    let q; do { q = PERTANYAAN[Math.floor(Math.random() * PERTANYAAN.length)]; } while (used.has(q));
    used.add(q);
    const votes = { yes: new Set(), no: new Set() };

    const voteRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("nhie_yes").setLabel("✅ Pernah").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("nhie_no").setLabel("❌ Belum Pernah").setStyle(ButtonStyle.Danger),
    );

    const roundEmbed = (done = false) => new EmbedBuilder().setColor(0x9b59b6)
      .setTitle(`🙋 Round ${round}/${MAX_ROUNDS}`)
      .setDescription(`**"Never Have I Ever...\n${q}"**\n\n✅ Pernah: ${votes.yes.size} orang\n❌ Belum: ${votes.no.size} orang`)
      .setFooter({ text: done ? "Hasil akhir ronde ini!" : `${votes.yes.size + votes.no.size}/${players.size} sudah vote` });

    const roundMsg = await channel.send({ embeds: [roundEmbed()], components: [voteRow] });
    const rc = roundMsg.createMessageComponentCollector({ filter: m => players.has(m.user.id), time: 25_000 });

    rc.on("collect", async btn => {
      votes.yes.delete(btn.user.id); votes.no.delete(btn.user.id);
      if (btn.customId === "nhie_yes") { votes.yes.add(btn.user.id); scores[btn.user.id] = (scores[btn.user.id]||0)+1; }
      else votes.no.add(btn.user.id);
      await btn.update({ embeds: [roundEmbed()], components: [voteRow] });
      if (votes.yes.size + votes.no.size >= players.size) rc.stop("done");
    });

    rc.on("end", async () => {
      await roundMsg.edit({ embeds: [roundEmbed(true)], components: [] });
      setTimeout(() => nextRound(round + 1), 3000);
    });
  };

  await nextRound(1);
}
