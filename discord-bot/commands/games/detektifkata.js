const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const KELOMPOK = [
  { tema:"Buah", kata:["Apel","Mangga","Pisang","Jeruk","Anggur"], beda:["Wortel","Kentang","Bayam","Bawang"] },
  { tema:"Hewan Laut", kata:["Ikan","Lumba-lumba","Paus","Hiu","Ubur-ubur"], beda:["Harimau","Kuda","Gajah","Singa"] },
  { tema:"Kendaraan", kata:["Mobil","Motor","Bus","Truk","Taksi"], beda:["Sofa","Meja","Lemari","Bantal"] },
  { tema:"Warna", kata:["Merah","Biru","Hijau","Kuning","Ungu"], beda:["Besar","Kecil","Panjang","Pendek"] },
  { tema:"Profesi", kata:["Dokter","Guru","Polisi","Arsitek","Chef"], beda:["Bola","Pensil","Buku","Piring"] },
  { tema:"Alat Musik", kata:["Gitar","Piano","Drum","Biola","Seruling"], beda:["Roti","Nasi","Mie","Bubur"] },
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("detektifkata")
    .setDescription("🕵️ Detektif Kata — cari siapa yang dapat kata berbeda! Min 3 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("dk_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("dk_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0x8e44ad).setTitle("🕵️ DETEKTIF KATA")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Semua dapat 1 kata dari tema yang sama — tapi 1 orang dapat kata BERBEDA! Temukan siapa!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "dk_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "dk_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 3) return btn.reply({ content: "❌ Min 3 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");

        const kelompok = KELOMPOK[Math.floor(Math.random() * KELOMPOK.length)];
        const spy = players[Math.floor(Math.random() * players.length)];
        const game = { players: [...players], spy, kelompok, votes: new Map(), round: 1 };
        activeGames.set(cid, game);

        // DM kata ke tiap pemain
        const guild = interaction.guild;
        for (const pid of players) {
          try {
            const member = await guild.members.fetch(pid);
            const isSpy = pid === spy;
            const kata = isSpy
              ? kelompok.beda[Math.floor(Math.random() * kelompok.beda.length)]
              : kelompok.kata[Math.floor(Math.random() * kelompok.kata.length)];
            await member.send({ embeds: [new EmbedBuilder().setColor(isSpy ? 0xed4245 : 0x8e44ad)
              .setTitle(isSpy ? "🕵️ Kamu BERBEDA!" : "👥 Kata Kamu:")
              .setDescription(`Kata kamu: **${kata}**\n\n${isSpy ? "⚠️ Kamu mungkin **orang asing**! Jangan ketahuan!" : `Tema: **${kelompok.tema}** — jangan sebut temanya langsung!`}`)
              .setFooter({ text: "Berikan petunjuk kata kamu tanpa langsung menyebutnya!" })] });
          } catch {}
        }

        await btn.update({
          embeds: [new EmbedBuilder().setColor(0x8e44ad).setTitle("🕵️ Detektif Kata Dimulai!")
            .setDescription(`📩 Cek DM kalian!\n\nSetiap orang berikan **1 petunjuk** tentang kata mereka secara bergiliran.\nSetelah semua berikan petunjuk, vote siapa yang kata-nya BERBEDA!\n\n**Pemain:** ${players.map(id=>`<@${id}>`).join(", ")}`)],
          components: [],
        });

        await playClues(cid, game, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playClues(cid, game, channel) {
  await channel.send({ embeds: [new EmbedBuilder().setColor(0x8e44ad).setTitle("🗣️ Giliran Memberi Petunjuk!")
    .setDescription(`Tiap orang berikan **1 kalimat petunjuk** tentang kata kalian!\n\nUrutan: ${game.players.map(id=>`<@${id}>`).join(" → ")}\n\n_Jangan sebut kata langsungnya!_\n\n⏰ Masing-masing 20 detik`) ] });

  for (const pid of game.players) {
    await channel.send({ content: `🗣️ Giliran <@${pid}> — berikan petunjukmu! (20 detik)` });
    await new Promise(resolve => {
      const mc = channel.createMessageCollector({ filter: m => m.author.id === pid && !m.author.bot, time: 20_000, max: 1 });
      mc.on("collect", () => resolve());
      mc.on("end", () => resolve());
    });
  }

  // Voting
  const voteButtons = () => new ActionRowBuilder().addComponents(
    game.players.slice(0, 5).map(id =>
      new ButtonBuilder().setCustomId(`dk_vote_${id}`).setLabel(`Vote @${id.slice(-4)}`).setStyle(ButtonStyle.Danger)
    )
  );

  const voteMsg = await channel.send({
    embeds: [new EmbedBuilder().setColor(0x8e44ad).setTitle("🗳️ VOTE — Siapa yang berbeda?")
      .setDescription("Semua sudah beri petunjuk! Sekarang vote siapa yang menurutmu kata-nya **BERBEDA** dari yang lain!\n\n⏰ 30 detik!")],
    components: [voteButtons()],
  });

  const voted = new Set();
  const voteCount = new Map();

  const rc = voteMsg.createMessageComponentCollector({ filter: m => game.players.includes(m.user.id), time: 30_000 });
  rc.on("collect", async btn => {
    const target = btn.customId.replace("dk_vote_", "");
    if (target === btn.user.id) return btn.reply({ content: "❌ Ga bisa vote diri sendiri!", ephemeral: true });
    voted.add(btn.user.id);
    voteCount.set(target, (voteCount.get(target)||0) + 1);
    await btn.update({ embeds: [new EmbedBuilder().setColor(0x8e44ad).setTitle("🗳️ Vote berlangsung...")
      .setDescription(`${voted.size}/${game.players.length} sudah vote`)], components: [voteButtons()] });
    if (voted.size >= game.players.length) rc.stop("done");
  });

  rc.on("end", async () => {
    activeGames.delete(cid);
    const sorted = [...voteCount.entries()].sort(([,a],[,b]) => b-a);
    const voted1 = sorted[0]?.[0];
    const correct = voted1 === game.spy;
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    let koinInfo = "";
    if (correct) {
      // Warga menang: semua warga dapat 25 koin
      game.players.filter(id => id !== game.spy).forEach(id => {
        if (!econ[id]) econ[id] = { coins: 0 };
        econ[id].coins = (econ[id].coins||0) + 25;
      });
      koinInfo = "\n\n💰 Semua warga dapat **+25 koin**!";
    } else {
      // Spy menang: spy dapat 60 koin
      if (!econ[game.spy]) econ[game.spy] = { coins: 0 };
      econ[game.spy].coins = (econ[game.spy].coins||0) + 60;
      koinInfo = `\n\n💰 <@${game.spy}> dapat **+60 koin** karena berhasil menyamar!`;
    }
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    await voteMsg.edit({ embeds: [new EmbedBuilder().setColor(correct ? 0x57f287 : 0xed4245)
      .setTitle(correct ? "✅ Detektif berhasil!" : "🕵️ Orang asing lolos!")
      .setDescription(`Hasil vote: <@${voted1}>\nOrang asing sebenarnya: <@${game.spy}>\n\n${correct ? "Warga berhasil menemukan orang asing! 🎉" : "Orang asing berhasil menyamar! 😈"}\n\nTema: **${game.kelompok.tema}**${koinInfo}`)], components: [] });
  });
}
