const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rebut")
    .setDescription("⚡ Rebut Koin — siapa paling cepat klik? Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("rb_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("rb_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xf39c12).setTitle("⚡ REBUT KOIN")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Tombol hijau muncul → klik secepat mungkin! Yang paling cepat menang!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "rb_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "rb_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        const scores = Object.fromEntries(players.map(id => [id, 0]));
        activeGames.set(cid, { players: [...players], scores });
        await btn.deferUpdate();
        await playRound(cid, interaction.channel, 1);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playRound(cid, channel, round) {
  const game = activeGames.get(cid);
  if (!game || round > 7) {
    activeGames.delete(cid);
    const sorted = Object.entries(game?.scores || {}).sort(([,a],[,b]) => b-a);
    const REWARDS = [90, 45, 20];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xf39c12).setTitle("🏆 Rebut Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} klik** tercepat${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  const delay = 3000 + Math.random() * 5000;

  await channel.send({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle(`⚡ Round ${round}/7`)
    .setDescription("⏳ Bersiap... tombol akan muncul sebentar lagi!\n\n**JANGAN KLIK SEBELUM TOMBOL HIJAU MUNCUL!**")] });

  await new Promise(r => setTimeout(r, delay));

  const startTime = Date.now();
  const grabRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("rb_grab").setLabel("💰 REBUT SEKARANG!").setStyle(ButtonStyle.Success),
  );

  const grabMsg = await channel.send({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("💰 REBUT SEKARANG!")
    .setDescription("**KLIK! KLIK! KLIK!**\n\nSiapa yang paling cepat?!")], components: [grabRow] });

  const winner = await new Promise(resolve => {
    const rc = grabMsg.createMessageComponentCollector({ filter: m => game.players.includes(m.user.id), max: 1, time: 10_000 });
    rc.on("collect", btn => { btn.deferUpdate(); resolve({ id: btn.user.id, ms: Date.now() - startTime }); });
    rc.on("end", (col) => { if (!col.size) resolve(null); });
  });

  if (winner) {
    game.scores[winner.id]++;
    await grabMsg.edit({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle(`⚡ Round ${round} — Rebut!`)
      .setDescription(`**<@${winner.id}>** paling cepat! (**${winner.ms}ms**) +1 poin\n\n${Object.entries(game.scores).map(([id,s])=>`<@${id}>: ${s} poin`).join(" | ")}`)], components: [] });
  } else {
    await grabMsg.edit({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("⏰ Tidak ada yang klik!")], components: [] });
  }

  setTimeout(() => playRound(cid, channel, round + 1), 3000);
}
