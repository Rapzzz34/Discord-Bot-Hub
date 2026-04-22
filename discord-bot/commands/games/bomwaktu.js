const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const TANTANGAN = [
  "Sebut 5 nama hewan laut","Ceritakan hari ini dalam 1 kalimat","Sebut 3 lagu Indonesia",
  "Sebutkan 4 buah yang warnanya merah","Sebut nama 3 presiden Indonesia","Sebutkan 5 kota di Jawa",
  "Ceritakan satu hal lucu yang pernah terjadi","Sebut 3 tokoh anime","Sebutkan 5 warna",
  "Sebut 3 makanan khas Indonesia","Sebutkan hari-hari dalam seminggu","Sebut 3 film horor Indonesia",
];

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bomwaktu")
    .setDescription("💣 Bom Waktu — oper bom sebelum meledak! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("bom_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("bom_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xff4500).setTitle("💣 BOM WAKTU!")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Oper bom ke orang lain sebelum meledak! Yang pegang saat meledak = kena!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "bom_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "bom_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        await btn.deferUpdate();
        activeGames.set(cid, { players: [...players], eliminated: new Set(), alive: [...players] });
        await playBomb(cid, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playBomb(cid, channel) {
  const game = activeGames.get(cid);
  if (!game || game.alive.length < 2) {
    const winner = game?.alive[0];
    activeGames.delete(cid);
    if (winner) {
      const fs = require("fs"), path = require("path");
      const EDATA = path.join(__dirname, "../../data/economy.json");
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
      if (!econ[winner]) econ[winner] = { coins: 0 };
      econ[winner].coins = (econ[winner].coins||0) + 75;
      fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    }
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("🏆 Selamat!")
      .setDescription(winner ? `<@${winner}> **MENANG!** Berhasil selamat dari bom! 🎉\n\n💰 +75 koin!` : "Game selesai!")] });
  }

  const tantangan = TANTANGAN[Math.floor(Math.random() * TANTANGAN.length)];
  const fuseTime = 15000 + Math.random() * 20000; // 15-35 detik
  let holder = game.alive[Math.floor(Math.random() * game.alive.length)];

  const passRow = (currentHolder) => new ActionRowBuilder().addComponents(
    game.alive.filter(id => id !== currentHolder).slice(0,5).map(id =>
      new ButtonBuilder().setCustomId(`bom_pass_${id}`).setLabel(`💨 Oper ke @${id.slice(-4)}`).setStyle(ButtonStyle.Danger)
    )
  );

  const bombEmbed = (h, secondsLeft) => new EmbedBuilder().setColor(0xff4500)
    .setTitle("💣 BOM WAKTU!")
    .setDescription(`**Tantangan:** ${tantangan}\n\n💣 Bom ada di tangan **<@${h}>**!\nOper ke orang lain sebelum meledak!\n\n⏱️ Sekitar **${Math.ceil(secondsLeft/1000)} detik** tersisa`)
    .setFooter({ text: `Pemain aktif: ${game.alive.length}` });

  let secondsLeft = fuseTime;
  const bombMsg = await channel.send({ embeds: [bombEmbed(holder, secondsLeft)], components: [passRow(holder)] });

  const interval = setInterval(() => {
    secondsLeft -= 5000;
    bombMsg.edit({ embeds: [bombEmbed(holder, secondsLeft)], components: [passRow(holder)] }).catch(()=>{});
  }, 5000);

  const rc = bombMsg.createMessageComponentCollector({ filter: m => m.user.id === holder, time: fuseTime });

  rc.on("collect", async btn => {
    const target = btn.customId.replace("bom_pass_", "");
    holder = target;
    await btn.update({ embeds: [bombEmbed(holder, secondsLeft)], components: [passRow(holder)] });
  });

  rc.on("end", async () => {
    clearInterval(interval);
    game.alive = game.alive.filter(id => id !== holder);
    await bombMsg.edit({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("💥 BOM MELEDAK!")
      .setDescription(`**<@${holder}> kena bom!** 💀\n\n_Tantangan tadi: ${tantangan}_\n\nPemain tersisa: ${game.alive.map(id=>`<@${id}>`).join(", ")}`)], components: [] });
    setTimeout(() => playBomb(cid, channel), 4000);
  });
}
