const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const SOAL = [
  { suara:"🐶 Guk guk!", jawaban:["anjing","dog","guguk"] },
  { suara:"🐱 Meow meow!", jawaban:["kucing","cat","meong"] },
  { suara:"🐸 Koak koak!", jawaban:["katak","kodok","frog"] },
  { suara:"🦆 Kwek kwek!", jawaban:["bebek","itik","duck"] },
  { suara:"🐄 Mooo...", jawaban:["sapi","lembu","cow"] },
  { suara:"🐔 Kukuruyuk!", jawaban:["ayam","jago","rooster","chicken"] },
  { suara:"🐑 Mbeek mbeek!", jawaban:["kambing","domba","sheep","goat"] },
  { suara:"🐷 Oink oink!", jawaban:["babi","pig"] },
  { suara:"🦁 Grrroaarrr!!!", jawaban:["singa","lion"] },
  { suara:"🐘 Prreeeet!", jawaban:["gajah","elephant"] },
  { suara:"🦊 Yip yip!", jawaban:["rubah","fox"] },
  { suara:"🐺 Auuuwooo!!!", jawaban:["serigala","wolf","srigala"] },
  { suara:"🐝 Bzzz bzzz!", jawaban:["lebah","tawon","bee"] },
  { suara:"🐢 ...(diam)", jawaban:["kura-kura","penyu","turtle"] },
  { suara:"🦜 Halo! Halo!", jawaban:["burung beo","parrot","beo"] },
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tebaksuara")
    .setDescription("🔊 Tebak Suara Hewan — tebak dari suaranya! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("ts_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("ts_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x1abc9c).setTitle("🔊 TEBAK SUARA HEWAN")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Bot tiru suara hewan, siapa yang paling cepat nebak?" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "ts_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "ts_start") {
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
  if (!game || round > 8) {
    activeGames.delete(cid);
    const sorted = Object.entries(game?.scores || {}).sort(([,a],[,b]) => b-a);
    const REWARDS = [70, 35, 15];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x1abc9c).setTitle("🏆 Tebak Suara Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  let soal;
  do { soal = SOAL[Math.floor(Math.random() * SOAL.length)]; } while (game.used.has(soal.suara) && game.used.size < SOAL.length);
  game.used.add(soal.suara);

  const roundMsg = await channel.send({ embeds: [new EmbedBuilder().setColor(0x1abc9c)
    .setTitle(`🔊 Round ${round}/8 — Hewan apa ini?`)
    .setDescription(`**${soal.suara}**\n\nKetik nama hewannya sekarang! ⏱️ 15 detik`)
    .setFooter({ text: `Skor: ${Object.entries(game.scores).map(([id,s])=>`@${id.slice(-4)}:${s}`).join(" | ")}` })] });

  const mc = channel.createMessageCollector({ filter: m => game.players.includes(m.author.id) && !m.author.bot, time: 15_000 });
  let answered = false;

  mc.on("collect", async msg => {
    if (answered) return;
    const ans = msg.content.toLowerCase().trim();
    if (soal.jawaban.some(j => ans.includes(j))) {
      answered = true;
      mc.stop();
      game.scores[msg.author.id]++;
      await msg.react("✅");
      await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0x57f287)
        .setTitle(`✅ Round ${round} — ${soal.jawaban[0].toUpperCase()}!`)
        .setDescription(`<@${msg.author.id}> paling cepat! Jawabannya **${soal.jawaban[0]}** ${soal.suara}`)
        .setFooter({ text: `Skor: ${Object.entries(game.scores).map(([id,s])=>`@${id.slice(-4)}:${s}`).join(" | ")}` })] });
      setTimeout(() => playRound(cid, channel, round + 1), 3000);
    }
  });

  mc.on("end", async (_, r) => {
    if (r !== "stop" && !answered) {
      await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0xed4245)
        .setTitle(`⏰ Round ${round} — Tidak ada yang tahu!`)
        .setDescription(`Jawabannya: **${soal.jawaban[0]}** ${soal.suara}`)] });
      setTimeout(() => playRound(cid, channel, round + 1), 3000);
    }
  });
}
