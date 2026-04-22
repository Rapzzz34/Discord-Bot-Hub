const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const KATA = [
  "KUCING","GAJAH","NANAS","BURUNG","MOBIL","BUKU","PISANG","MANGGA","SAWAH","JEMBATAN",
  "KOMPUTER","HUJAN","BINTANG","LAUTAN","GUNUNG","KEMBANG","POHON","KAMERA","SEPEDA","PASAR",
];

function acak(str) {
  const arr = str.split("");
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const result = arr.join("");
  return result === str ? acak(str) : result;
}

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("susunkata")
    .setDescription("🔀 Susun Kata — susun huruf acak jadi kata yang benar! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("sk2_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("sk2_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x9b59b6).setTitle("🔀 SUSUN KATA")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Susun huruf-huruf acak jadi kata yang benar! Paling cepat menang!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "sk2_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "sk2_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        const scores = Object.fromEntries(players.map(id => [id, 0]));
        activeGames.set(cid, { players: [...players], scores, used: new Set() });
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
    const REWARDS = [80, 40, 20];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x9b59b6).setTitle("🏆 Susun Kata Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  let kata;
  do { kata = KATA[Math.floor(Math.random() * KATA.length)]; } while (game.used.has(kata));
  game.used.add(kata);
  const acakan = acak(kata);

  const roundMsg = await channel.send({ embeds: [new EmbedBuilder().setColor(0x9b59b6)
    .setTitle(`🔀 Round ${round}/7`)
    .setDescription(`Susun huruf ini jadi kata yang benar:\n\n# \`${acakan.split("").join(" ")}\`\n\nKetik jawaban kamu!`)
    .setFooter({ text: "20 detik • Paling cepat menang!" })] });

  const mc = channel.createMessageCollector({ filter: m => game.players.includes(m.author.id) && !m.author.bot, time: 20_000 });
  let answered = false;

  mc.on("collect", async msg => {
    if (answered) return;
    if (msg.content.toUpperCase().trim() === kata) {
      answered = true; mc.stop();
      game.scores[msg.author.id]++;
      await msg.react("✅");
      await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0x57f287)
        .setTitle(`✅ Round ${round} — Benar!`)
        .setDescription(`<@${msg.author.id}> paling cepat!\n**${acakan}** → **${kata}**\n\n${Object.entries(game.scores).map(([id,s])=>`<@${id}>: ${s} poin`).join(" | ")}`)] });
      setTimeout(() => playRound(cid, channel, round + 1), 3000);
    }
  });

  mc.on("end", async (_, r) => {
    if (r !== "stop" && !answered) {
      await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0xed4245)
        .setTitle(`⏰ Round ${round} — Tidak ada yang tahu!`)
        .setDescription(`Jawabannya: **${kata}** (dari \`${acakan}\`)`)] });
      setTimeout(() => playRound(cid, channel, round + 1), 3000);
    }
  });
}
