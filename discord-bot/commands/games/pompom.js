const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("pompom")
    .setDescription("🔢 Pom Pom — jangan sebut kelipatan 3, ganti dengan POM! Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("pp_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("pp_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xe74c3c).setTitle("🔢 POM POM!")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Hitung 1, 2, POM, 4, 5, POM... Kelipatan 3 = POM! Salah = gugur!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "pp_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "pp_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");
        const game = { players: [...players], alive: [...players], idx: 0, count: 0 };
        activeGames.set(cid, game);
        await btn.update({ embeds: [new EmbedBuilder().setColor(0xe74c3c).setTitle("🔢 Pom Pom Dimulai!")
          .setDescription(`**Aturan:** Hitung berurutan. Kelipatan 3 wajib bilang **"POM"** bukan angkanya!\n\n<@${game.alive[0]}> mulai dari **1**!`)], components: [] });
        await playPom(cid, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playPom(cid, channel) {
  const game = activeGames.get(cid);
  if (!game) return;

  if (game.alive.length < 2) {
    const winner = game.alive[0];
    activeGames.delete(cid);
    if (winner) {
      const fs = require("fs"), path = require("path");
      const EDATA = path.join(__dirname, "../../data/economy.json");
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
      if (!econ[winner]) econ[winner] = { coins: 0 };
      econ[winner].coins = (econ[winner].coins||0) + 75;
      fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    }
    return channel.send({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("🏆 Pemenang!")
      .setDescription(`<@${winner}> **MENANG!** Berhasil melewati semua rintangan POM! 🎉\n\n💰 +75 koin!`)] });
  }

  const current = game.alive[game.idx];
  game.count++;
  const expected = game.count % 3 === 0 ? "pom" : `${game.count}`;

  await channel.send({ embeds: [new EmbedBuilder().setColor(0xe74c3c)
    .setTitle("🔢 Pom Pom")
    .setDescription(`Hitungan: **${game.count}** | Giliran: <@${current}>\n\n${game.count % 3 === 0 ? "⚠️ **KELIPATAN 3 — harus bilang POM!**" : `Sebutkan angka **${game.count}**`}\n\nPemain aktif: ${game.alive.map(id=>`<@${id}>`).join(", ")}`)
    .setFooter({ text: "15 detik untuk menjawab!" })] });

  const mc = channel.createMessageCollector({ filter: m => m.author.id === current && !m.author.bot, time: 15_000, max: 1 });

  mc.on("collect", async msg => {
    const ans = msg.content.toLowerCase().trim();
    if (ans === expected) {
      await msg.react("✅");
      game.idx = (game.idx + 1) % game.alive.length;
      setTimeout(() => playPom(cid, channel), 1500);
    } else {
      await msg.react("❌");
      game.alive = game.alive.filter(id => id !== current);
      game.idx = game.idx % game.alive.length;
      game.count--;
      await channel.send({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("💀 Salah!")
        .setDescription(`<@${current}> salah! Harusnya **"${expected}"** bukan "${ans}"\n\n**<@${current}> gugur!** 💀`)] });
      setTimeout(() => playPom(cid, channel), 3000);
    }
  });

  mc.on("end", async (col) => {
    if (col.size === 0) {
      game.alive = game.alive.filter(id => id !== current);
      game.idx = game.idx % game.alive.length;
      game.count--;
      await channel.send({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("⏰ Timeout!")
        .setDescription(`<@${current}> timeout — gugur!`)] });
      setTimeout(() => playPom(cid, channel), 2000);
    }
  });
}
