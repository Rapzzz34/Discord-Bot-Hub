const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const SOAL = [
  { q:"Ibukota Indonesia?", opts:["Jakarta","Bandung","Surabaya","Medan"], ans:0 },
  { q:"Berapa jumlah planet di tata surya?", opts:["7","8","9","10"], ans:1 },
  { q:"Siapa penemu bola lampu?", opts:["Newton","Tesla","Edison","Einstein"], ans:2 },
  { q:"Bahasa resmi Brasil?", opts:["Spanyol","Portugis","Inggris","Prancis"], ans:1 },
  { q:"Hewan terbesar di dunia?", opts:["Gajah Afrika","Paus Biru","Hiu Paus","Badak"], ans:1 },
  { q:"Tahun berapa Indonesia merdeka?", opts:["1944","1945","1946","1947"], ans:1 },
  { q:"Rumus air?", opts:["CO2","H2O2","H2O","O2"], ans:2 },
  { q:"Film Avengers: Endgame rilis tahun?", opts:["2017","2018","2019","2020"], ans:2 },
  { q:"Anime Naruto, nama desa utama?", opts:["Desa Daun","Desa Pasir","Desa Awan","Desa Batu"], ans:0 },
  { q:"Satu lusin = berapa?", opts:["10","11","12","13"], ans:2 },
  { q:"Kota paling padat di dunia?", opts:["Tokyo","Shanghai","Mumbai","Dhaka"], ans:0 },
  { q:"Mata uang Jepang?", opts:["Yuan","Won","Yen","Bath"], ans:2 },
  { q:"Gunung tertinggi di Indonesia?", opts:["Rinjani","Semeru","Puncak Jaya","Bromo"], ans:2 },
  { q:"Siapa pencipta Mickey Mouse?", opts:["Walt Disney","Steven Spielberg","Jim Henson","Chuck Jones"], ans:0 },
  { q:"Berapa sisi segitiga?", opts:["2","3","4","5"], ans:1 },
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("triviabattle")
    .setDescription("🧠 Trivia Battle — siapa paling pintar? Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("tb_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("tb_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x3498db).setTitle("🧠 TRIVIA BATTLE")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "10 pertanyaan — jawab paling cepat dengan tombol!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "tb_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "tb_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        const scores = Object.fromEntries(players.map(id => [id, 0]));
        activeGames.set(cid, { players: [...players], scores, used: new Set() });
        await btn.deferUpdate();
        await playQ(cid, interaction.channel, 1);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playQ(cid, channel, round) {
  const game = activeGames.get(cid);
  if (!game || round > 10) {
    activeGames.delete(cid);
    const sorted = Object.entries(game?.scores || {}).sort(([,a],[,b]) => b-a);
    const REWARDS = [80, 40, 20];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x3498db).setTitle("🧠 Trivia Battle Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} poin**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  let soal;
  do { soal = SOAL[Math.floor(Math.random() * SOAL.length)]; } while (game.used.has(soal.q) && game.used.size < SOAL.length);
  game.used.add(soal.q);

  const optRow = new ActionRowBuilder().addComponents(
    soal.opts.map((opt, i) =>
      new ButtonBuilder().setCustomId(`tb_ans_${i}`).setLabel(`${["A","B","C","D"][i]}. ${opt}`).setStyle(ButtonStyle.Secondary)
    )
  );

  const qMsg = await channel.send({
    embeds: [new EmbedBuilder().setColor(0x3498db).setTitle(`🧠 Soal ${round}/10`)
      .setDescription(`**${soal.q}**`)
      .setFooter({ text: "15 detik! Paling cepat dan benar dapat poin!" })],
    components: [optRow],
  });

  const startTime = Date.now();
  const answered = new Set();
  const rc = qMsg.createMessageComponentCollector({ filter: m => game.players.includes(m.user.id), time: 15_000 });

  rc.on("collect", async btn => {
    if (answered.has(btn.user.id)) return btn.reply({ content: "Sudah jawab!", ephemeral: true });
    answered.add(btn.user.id);
    const choice = parseInt(btn.customId.replace("tb_ans_", ""));
    if (choice === soal.ans) {
      const speed = Math.max(1, 5 - Math.floor((Date.now() - startTime) / 3000));
      game.scores[btn.user.id] += speed;
      await btn.reply({ content: `✅ Benar! +${speed} poin!`, ephemeral: true });
    } else {
      await btn.reply({ content: `❌ Salah! Jawaban: **${soal.opts[soal.ans]}**`, ephemeral: true });
    }
    if (answered.size >= game.players.length) rc.stop("all");
  });

  rc.on("end", async () => {
    await qMsg.edit({
      embeds: [new EmbedBuilder().setColor(0x3498db).setTitle(`✅ Soal ${round}/10 — Jawaban: **${soal.opts[soal.ans]}**`)
        .setDescription(`**${soal.q}**\n\nSkor: ${Object.entries(game.scores).sort(([,a],[,b])=>b-a).map(([id,s])=>`<@${id}>: ${s}`).join(" | ")}`)],
      components: [],
    });
    setTimeout(() => playQ(cid, channel, round + 1), 3000);
  });
}
