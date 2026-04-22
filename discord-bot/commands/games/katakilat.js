const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const KATEGORI = [
  { nama:"🐾 Hewan", contoh:["Kucing","Anjing","Sapi"], validate: w => w.length > 1 },
  { nama:"🌆 Kota Indonesia", contoh:["Jakarta","Bandung","Surabaya"], validate: w => w.length > 2 },
  { nama:"🍎 Buah-buahan", contoh:["Apel","Mangga","Pisang"], validate: w => w.length > 2 },
  { nama:"⚽ Pemain Bola", contoh:["Messi","Ronaldo","Neymar"], validate: w => w.length > 2 },
  { nama:"🎵 Nama Penyanyi", contoh:["Raisa","Dewa","Rizky Febian"], validate: w => w.length > 2 },
  { nama:"🎮 Nama Game", contoh:["Minecraft","PUBG","Valorant"], validate: w => w.length > 2 },
  { nama:"📚 Mata Pelajaran", contoh:["Matematika","Fisika","Sejarah"], validate: w => w.length > 2 },
  { nama:"🍜 Makanan Indonesia", contoh:["Nasi goreng","Rendang","Soto"], validate: w => w.length > 2 },
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("katakilat")
    .setDescription("⚡ Kata Kilat — sebut kata sesuai kategori secepat mungkin! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("kk_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("kk_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xe67e22).setTitle("⚡ KATA KILAT")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Sebut kata sesuai kategori! Kata yang sudah disebutkan tidak boleh diulang!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "kk_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "kk_start") {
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
  if (!game || round > 5) {
    activeGames.delete(cid);
    const sorted = Object.entries(game?.scores || {}).sort(([,a],[,b]) => b-a);
    const REWARDS = [80, 40, 20];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xe67e22).setTitle("⚡ Kata Kilat Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} poin**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  const kategori = KATEGORI[Math.floor(Math.random() * KATEGORI.length)];
  const used = new Set();
  const scores_this_round = {};

  const roundMsg = await channel.send({ embeds: [new EmbedBuilder().setColor(0xe67e22)
    .setTitle(`⚡ Round ${round}/5 — Kategori: ${kategori.nama}`)
    .setDescription(`Sebut kata yang termasuk **${kategori.nama}**!\nContoh: ${kategori.contoh.join(", ")}\n\n⏰ 25 detik! Kata yang sudah disebut tidak bisa dipakai lagi!`)
    .setFooter({ text: "Ketik di chat — 1 kata per pesan!" })] });

  const mc = channel.createMessageCollector({ filter: m => game.players.includes(m.author.id) && !m.author.bot, time: 25_000 });

  mc.on("collect", async msg => {
    const word = msg.content.trim();
    if (word.length < 2) return;
    const wordLower = word.toLowerCase();
    if (used.has(wordLower)) {
      await msg.react("❌");
    } else {
      used.add(wordLower);
      game.scores[msg.author.id]++;
      scores_this_round[msg.author.id] = (scores_this_round[msg.author.id]||0) + 1;
      await msg.react("✅");
    }
  });

  mc.on("end", async () => {
    const top = Object.entries(scores_this_round).sort(([,a],[,b])=>b-a)[0];
    await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0xe67e22)
      .setTitle(`✅ Round ${round} Selesai!`)
      .setDescription(`**${used.size}** kata berhasil disebutkan!\n${top ? `Top ronde ini: <@${top[0]}> dengan ${top[1]} kata!` : ""}\n\nSkor total: ${Object.entries(game.scores).sort(([,a],[,b])=>b-a).map(([id,s])=>`<@${id}>: ${s}`).join(" | ")}`)] });
    setTimeout(() => playRound(cid, channel, round + 1), 4000);
  });
}
