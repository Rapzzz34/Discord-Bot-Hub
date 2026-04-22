const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const KALIMAT = [
  "kucing makan nasi goreng di atas atap sambil main gitar",
  "saya suka makan bakso dengan kuah yang panas dan pedas sekali",
  "discord adalah aplikasi chat untuk para gamer dan komunitas online",
  "belajar coding membutuhkan kesabaran dan ketekunan yang tinggi",
  "indonesia memiliki ribuan pulau dan beragam budaya yang indah",
  "anime adalah animasi dari jepang yang disukai banyak orang",
  "tidur siang adalah hal yang paling menyenangkan di dunia",
  "pizza dengan topping keju dan pepperoni adalah favoritku",
  "kupu-kupu yang cantik terbang di taman bunga yang indah",
  "main game bersama teman membuat hari jadi lebih menyenangkan",
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("balapketik")
    .setDescription("⌨️ Balap Ketik — siapa paling cepat? Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("bk_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("bk_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x00b4d8).setTitle("⌨️ BALAP KETIK")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Ketik kalimat yang muncul secepat mungkin!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "bk_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "bk_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        await btn.deferUpdate();

        const scores = Object.fromEntries(players.map(id => [id, { wins: 0, totalMs: 0 }]));
        activeGames.set(cid, { players: [...players], scores });
        await playRace(cid, interaction.channel, 1);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playRace(cid, channel, round) {
  const game = activeGames.get(cid);
  if (!game || round > 5) {
    activeGames.delete(cid);
    const sorted = Object.entries(game?.scores || {}).sort(([,a],[,b]) => b.wins - a.wins || a.totalMs - b.totalMs);
    const REWARDS = [100, 50, 25];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x00b4d8).setTitle("🏁 Balap Ketik Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s.wins} ronde menang**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  const kalimat = KALIMAT[Math.floor(Math.random() * KALIMAT.length)];
  const finished = new Map();

  await channel.send({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle(`⌨️ Round ${round}/5 — Siap-siap...`)
    .setDescription("Bersiap! Kalimat akan muncul dalam **3 detik!**")] });

  await new Promise(r => setTimeout(r, 3000));

  const startTime = Date.now();
  const raceMsg = await channel.send({ embeds: [new EmbedBuilder().setColor(0x00b4d8).setTitle(`⌨️ Round ${round}/5 — KETIK SEKARANG!`)
    .setDescription(`**\`${kalimat}\`**\n\nKetik kalimat di atas dengan tepat!`)
    .setFooter({ text: "⏰ 30 detik!" })] });

  const mc = channel.createMessageCollector({ filter: m => game.players.includes(m.author.id) && !m.author.bot, time: 30_000 });

  mc.on("collect", async msg => {
    if (msg.content.toLowerCase().trim() === kalimat && !finished.has(msg.author.id)) {
      const elapsed = Date.now() - startTime;
      finished.set(msg.author.id, elapsed);
      const pos = finished.size;
      game.scores[msg.author.id].totalMs += elapsed;
      if (pos === 1) game.scores[msg.author.id].wins++;
      await msg.react(pos === 1 ? "🥇" : pos === 2 ? "🥈" : "🥉");
      if (finished.size >= game.players.length) mc.stop("all_done");
    }
  });

  mc.on("end", async () => {
    const results = [...finished.entries()].sort(([,a],[,b]) => a-b);
    const desc = results.length > 0
      ? results.map(([id, ms], i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${(ms/1000).toFixed(2)}s**`).join("\n")
      : "Tidak ada yang berhasil mengetik dengan benar!";
    await raceMsg.edit({ embeds: [new EmbedBuilder().setColor(0x00b4d8).setTitle(`✅ Round ${round} Selesai!`)
      .setDescription(`**Kalimat:** \`${kalimat}\`\n\n${desc}`)] });
    setTimeout(() => playRace(cid, channel, round + 1), 4000);
  });
}
