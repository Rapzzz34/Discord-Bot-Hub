const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const KARTU = [
  { kata: "KUCING", tabu: ["hewan","bulu","meong","peliharaan","cakar"] },
  { kata: "SEKOLAH", tabu: ["belajar","guru","murid","kelas","pelajaran"] },
  { kata: "PIZZA", tabu: ["makanan","Italia","keju","bulat","topping"] },
  { kata: "GUNUNG", tabu: ["tinggi","mendaki","alam","puncak","vulkan"] },
  { kata: "HUJAN", tabu: ["air","basah","payung","turun","awan"] },
  { kata: "KUPU-KUPU", tabu: ["serangga","terbang","sayap","ulat","bunga"] },
  { kata: "SMARTPHONE", tabu: ["hp","telepon","layar","aplikasi","internet"] },
  { kata: "SEPEDA", tabu: ["kendaraan","kayuh","roda","ban","gowes"] },
  { kata: "DOKTER", tabu: ["sakit","rumahsakit","obat","periksa","medis"] },
  { kata: "PANTAI", tabu: ["laut","pasir","ombak","gelombang","liburan"] },
  { kata: "NASI GORENG", tabu: ["nasi","goreng","makanan","Indonesia","kecap"] },
  { kata: "BINTANG", tabu: ["langit","malam","bersinar","planet","astronomi"] },
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("katatabu")
    .setDescription("🚫 Kata Tabu — jelaskan tanpa pakai kata terlarang! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("kt_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("kt_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xff9f43).setTitle("🚫 KATA TABU")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Jelaskan kata rahasia tanpa menyebut kata-kata terlarang!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "kt_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "kt_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        const scores = Object.fromEntries(players.map(id => [id, 0]));
        activeGames.set(cid, { players: [...players], scores, idx: 0, round: 0 });
        await btn.deferUpdate();
        await playKataTabu(cid, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playKataTabu(cid, channel) {
  const game = activeGames.get(cid);
  if (!game || game.round >= game.players.length * 2) {
    activeGames.delete(cid);
    const sorted = Object.entries(game?.scores || {}).sort(([,a],[,b]) => b-a);
    const REWARDS = [80, 40, 20];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xff9f43).setTitle("🏆 Kata Tabu Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} poin**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  const explainer = game.players[game.idx];
  const guessers = game.players.filter(id => id !== explainer);
  const kartu = KARTU[Math.floor(Math.random() * KARTU.length)];
  game.round++;

  // Kirim DM ke yang menjelaskan
  try {
    const guild = channel.guild;
    const member = await guild.members.fetch(explainer);
    await member.send({ embeds: [new EmbedBuilder().setColor(0xff9f43).setTitle("🚫 Kartu Kamu!")
      .setDescription(`**Kata yang harus dijelaskan:** \`${kartu.kata}\`\n\n**KATA TABU (JANGAN DISEBUT):**\n${kartu.tabu.map(t=>`❌ \`${t}\``).join("\n")}`)
      .setFooter({ text: "Jelaskan ke teman-teman di channel!" })] });
  } catch {}

  const actionRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("kt_correct").setLabel("✅ Benar!").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId("kt_tabu").setLabel("🚫 Kata Tabu!").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("kt_skip").setLabel("⏭️ Skip").setStyle(ButtonStyle.Secondary),
  );

  const roundMsg = await channel.send({
    embeds: [new EmbedBuilder().setColor(0xff9f43)
      .setTitle(`🚫 Kata Tabu — Ronde ${game.round}`)
      .setDescription(`**<@${explainer}> menjelaskan sebuah kata!**\n\n📩 <@${explainer}> cek DM kamu!\n\nYang lain tebak kata yang dimaksud di chat!\n_Gunakan tombol di bawah jika benar/tabu_`)
      .setFooter({ text: `30 detik · Tebak: ${guessers.map(id=>`@${id.slice(-4)}`).join(", ")}` })],
    components: [actionRow],
  });

  const mc = channel.createMessageCollector({ filter: m => guessers.includes(m.author.id) && !m.author.bot, time: 30_000 });
  const bc = roundMsg.createMessageComponentCollector({ filter: m => [explainer, ...guessers].includes(m.user.id), time: 30_000 });

  let ended = false;
  const finish = async (result, guesser = null) => {
    if (ended) return;
    ended = true;
    mc.stop(); bc.stop();
    if (result === "correct" && guesser) {
      game.scores[explainer] = (game.scores[explainer]||0) + 1;
      game.scores[guesser] = (game.scores[guesser]||0) + 1;
      await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("✅ BENAR!")
        .setDescription(`**<@${guesser}> berhasil menebak!** Kata: \`${kartu.kata}\`\n\n<@${explainer}> dan <@${guesser}> masing-masing +1 poin`)], components: [] });
    } else if (result === "tabu") {
      game.scores[explainer] = Math.max(0, (game.scores[explainer]||0) - 1);
      await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("🚫 KATA TABU!")
        .setDescription(`<@${explainer}> menyebut kata tabu! -1 poin\n\nKata yang harus ditebak: \`${kartu.kata}\``)], components: [] });
    } else {
      await roundMsg.edit({ embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle("⏰ Skip!")
        .setDescription(`Ronde dilewati. Kata: \`${kartu.kata}\``)], components: [] });
    }
    game.idx = (game.idx + 1) % game.players.length;
    setTimeout(() => playKataTabu(cid, channel), 4000);
  };

  mc.on("collect", async msg => {
    if (msg.content.toLowerCase().includes(kartu.kata.toLowerCase())) {
      await msg.react("✅");
      finish("correct", msg.author.id);
    }
  });

  bc.on("collect", async btn => {
    if (btn.customId === "kt_correct") { await btn.deferUpdate(); finish("correct", guessers[0]); }
    else if (btn.customId === "kt_tabu") { await btn.deferUpdate(); finish("tabu"); }
    else if (btn.customId === "kt_skip") { await btn.deferUpdate(); finish("skip"); }
  });

  mc.on("end", (_, r) => { if (r !== "stop") finish("skip"); });
}
