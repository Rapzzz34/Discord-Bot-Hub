const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const SOAL = [
  { emoji:"🦁👑🌿", jawaban:["lion king","lion king the movie","the lion king"], hint:"Film animasi Disney tentang singa" },
  { emoji:"🧙‍♂️💍🌋", jawaban:["lord of the rings","lotr","cincin kuasa"], hint:"Trilogi fantasi karya Tolkien" },
  { emoji:"🦸‍♂️🕷️🏙️", jawaban:["spiderman","spider man","spider-man"], hint:"Superhero yang bisa melempar jaring" },
  { emoji:"🧊❄️👸", jawaban:["frozen","frozen movie"], hint:"Animasi Disney dengan lagu 'Let It Go'" },
  { emoji:"🤖👦🎦", jawaban:["wall-e","wall e","walle"], hint:"Robot kecil yang membersihkan bumi" },
  { emoji:"🐠🐙🌊", jawaban:["finding nemo","finding dory","nemo"], hint:"Ikan clown mencari anaknya" },
  { emoji:"⚡🧙‍♂️🏰", jawaban:["harry potter"], hint:"Penyihir dengan bekas luka petir" },
  { emoji:"🦸‍♀️🤩💥", jawaban:["wonder woman"], hint:"Superhero wanita dari Themyscira" },
  { emoji:"🐝🎬😂", jawaban:["bee movie"], hint:"Film animasi DreamWorks tentang lebah" },
  { emoji:"👹🏮🐉🇯🇵", jawaban:["demon slayer","kimetsu no yaiba","kny"], hint:"Anime tentang pemburu iblis" },
  { emoji:"🍥🦊🍃", jawaban:["naruto","naruto shippuden"], hint:"Ninja dengan rubah ekor sembilan" },
  { emoji:"⚓🏴‍☠️🌊", jawaban:["one piece"], hint:"Bajak laut mencari harta tertinggi" },
  { emoji:"🏋️⚡💥🇯🇵", jawaban:["one punch man"], hint:"Pahlawan yang menang dengan 1 pukulan" },
  { emoji:"🎓👁️💀🌊", jawaban:["jujutsu kaisen","jjk"], hint:"Anime tentang penggunaan kutukan" },
  { emoji:"🧹🧙‍♀️🏫", jawaban:["little witch academia","kiki's delivery service","kiki"], hint:"Penyihir muda dengan sapu terbang" },
  { emoji:"🐉⚔️🔥🏔️", jawaban:["dragon ball","dragonball z","dbz"], hint:"Anime legendaris tentang Goku" },
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tebakfilm")
    .setDescription("🎬 Tebak Film/Anime — tebak dari emoji! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("tf_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("tf_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xe50914).setTitle("🎬 TEBAK FILM / ANIME")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Tebak judul film/anime dari emoji! Paling cepat menang!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "tf_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "tf_start") {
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
    const REWARDS = [80, 40, 20];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xe50914).setTitle("🎬 Tebak Film Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} benar**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  let soal;
  do { soal = SOAL[Math.floor(Math.random() * SOAL.length)]; } while (game.used.has(soal.emoji) && game.used.size < SOAL.length);
  game.used.add(soal.emoji);

  let hintShown = false;
  const qMsg = await channel.send({ embeds: [new EmbedBuilder().setColor(0xe50914)
    .setTitle(`🎬 Round ${round}/8 — Film/Anime apa ini?`)
    .setDescription(`# ${soal.emoji}\n\nKetik jawabanmu! ⏱️ 20 detik`)
    .setFooter({ text: "Tidak perlu tepat 100% — nama dasar cukup!" })],
    components: [new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("tf_hint").setLabel("💡 Hint (-1 poin)").setStyle(ButtonStyle.Secondary)
    )] });

  const mc = channel.createMessageCollector({ filter: m => game.players.includes(m.author.id) && !m.author.bot, time: 20_000 });
  const bc = qMsg.createMessageComponentCollector({ filter: m => game.players.includes(m.user.id), time: 20_000 });
  let answered = false;

  bc.on("collect", async btn => {
    if (!hintShown) {
      hintShown = true;
      game.scores[btn.user.id] = Math.max(0, (game.scores[btn.user.id]||0) - 1);
      await btn.update({ embeds: [new EmbedBuilder().setColor(0xe50914)
        .setTitle(`🎬 Round ${round}/8 — Film/Anime apa ini?`)
        .setDescription(`# ${soal.emoji}\n\n💡 Hint: _${soal.hint}_\n\nKetik jawabanmu!`)], components: [] });
    } else btn.deferUpdate();
  });

  mc.on("collect", async msg => {
    if (answered) return;
    const ans = msg.content.toLowerCase().trim();
    if (soal.jawaban.some(j => ans.includes(j) || j.includes(ans))) {
      answered = true; mc.stop(); bc.stop();
      game.scores[msg.author.id]++;
      await msg.react("✅");
      await qMsg.edit({ embeds: [new EmbedBuilder().setColor(0x57f287)
        .setTitle(`✅ Round ${round} — Benar!`)
        .setDescription(`<@${msg.author.id}> tahu jawabannya!\n**${soal.emoji}** = **${soal.jawaban[0].toUpperCase()}**`)], components: [] });
      setTimeout(() => playRound(cid, channel, round + 1), 3000);
    }
  });

  mc.on("end", async (_, r) => {
    if (r !== "stop" && !answered) {
      bc.stop();
      await qMsg.edit({ embeds: [new EmbedBuilder().setColor(0xed4245)
        .setTitle(`⏰ Round ${round} — Tidak ada yang tahu!`)
        .setDescription(`**${soal.emoji}** = **${soal.jawaban[0].toUpperCase()}**\n_${soal.hint}_`)], components: [] });
      setTimeout(() => playRound(cid, channel, round + 1), 3000);
    }
  });
}
