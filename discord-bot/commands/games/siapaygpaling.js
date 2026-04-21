const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const PERTANYAAN = [
  "Paling sering telat","Paling lebay kalau cerita","Paling susah dibangunin pagi",
  "Paling banyak makan","Paling rajin di antara kalian","Paling sering ghosting",
  "Paling drama kalau ada masalah kecil","Paling gampang baper","Paling sering typo",
  "Paling susah move on","Paling hobi stalking medsos orang","Paling kocak",
  "Paling jago tipu-tipu","Paling sering ngeluh","Paling rajin olahraga",
  "Paling susah dimintain tolong","Paling sering berubah mood","Paling pintar",
  "Paling sering bikin ketawa","Paling cocok jadi ketua",
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("siapaygpaling")
    .setDescription("👆 Siapa yang paling...? Vote bareng! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = new Set([interaction.user.id]);
    const totalScore = {};

    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("syp_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("syp_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xff6b6b).setTitle("👆 SIAPA YANG PALING...?")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.size}):**\n${[...players].map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Vote siapa yang paling... sesuai pertanyaan!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "syp_join") {
        players.add(btn.user.id); totalScore[btn.user.id] = totalScore[btn.user.id] ?? 0;
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "syp_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.size < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        await btn.deferUpdate();
        await playRound(cid, [...players], totalScore, interaction.channel, 1);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playRound(cid, players, totalScore, channel, round) {
  if (round > 6) {
    activeGames.delete(cid);
    const sorted = Object.entries(totalScore).sort(([,a],[,b]) => b-a);
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xff6b6b).setTitle("🏆 Hasil Akhir!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — divote **${s}x**`).join("\n"))] });
  }

  const q = PERTANYAAN[Math.floor(Math.random() * PERTANYAAN.length)];
  const votes = {};

  const voteButtons = () => {
    const rows = [];
    const chunks = [];
    for (let i = 0; i < players.length; i += 5) chunks.push(players.slice(i, i+5));
    for (const chunk of chunks.slice(0,5)) {
      rows.push(new ActionRowBuilder().addComponents(
        chunk.map(id => new ButtonBuilder().setCustomId(`syp_vote_${id}`).setLabel(`@${id.slice(-4)}`).setStyle(ButtonStyle.Secondary))
      ));
    }
    return rows;
  };

  const embed = () => new EmbedBuilder().setColor(0xff6b6b)
    .setTitle(`👆 Round ${round}/6 — Siapa yang paling...`)
    .setDescription(`**"${q}"**\n\n${Object.entries(votes).length > 0 ? Object.entries(votes).map(([id,c])=>`<@${id}>: **${c} vote**`).join("\n") : "Belum ada vote"}`)
    .setFooter({ text: `${Object.values(votes).reduce((a,b)=>a+b,0)}/${players.length} vote` });

  const roundMsg = await channel.send({ embeds: [embed()], components: voteButtons() });
  const rc = roundMsg.createMessageComponentCollector({ filter: m => players.includes(m.user.id), time: 25_000 });
  const voted = new Set();

  rc.on("collect", async btn => {
    const target = btn.customId.replace("syp_vote_", "");
    if (target === btn.user.id) return btn.reply({ content: "❌ Ga bisa vote diri sendiri!", ephemeral: true });
    voted.add(btn.user.id);
    votes[target] = (votes[target]||0) + 1;
    totalScore[target] = (totalScore[target]||0) + 1;
    await btn.update({ embeds: [embed()], components: voteButtons() });
    if (voted.size >= players.length) rc.stop("done");
  });

  rc.on("end", async () => {
    const winner = Object.entries(votes).sort(([,a],[,b])=>b-a)[0];
    await roundMsg.edit({ embeds: [embed().setFooter({ text: winner ? `Yang paling ${q}: @${winner[0].slice(-4)}` : "Ga ada yang vote" })], components: [] });
    setTimeout(() => playRound(cid, players, totalScore, channel, round+1), 4000);
  });
}
