const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

function calcShip(id1, id2) {
  const str = [id1, id2].sort().join("");
  let hash = 0;
  for (const c of str) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return hash % 101;
}

function shipBar(pct) {
  const filled = Math.round(pct / 10);
  return "❤️".repeat(filled) + "🖤".repeat(10 - filled);
}

function shipLabel(pct) {
  if (pct >= 95) return "👰 JODOH BANGET! Nikah aja sekarang!";
  if (pct >= 80) return "😍 Cocok banget, pasti bahagia!";
  if (pct >= 65) return "🥰 Ada chemistry nih, kejar terus!";
  if (pct >= 50) return "🙂 Lumayan, butuh usaha sedikit";
  if (pct >= 35) return "😅 Agak susah, tapi nggak mustahil";
  if (pct >= 20) return "😬 Hmm... kayaknya nggak cocok deh";
  return "💀 Maaf, ini nggak akan berhasil 😂";
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ship")
    .setDescription("💘 Hitung kecocokan dua orang!")
    .addUserOption(o => o.setName("user1").setDescription("User pertama").setRequired(true))
    .addUserOption(o => o.setName("user2").setDescription("User kedua (opsional — default: kamu)"))  ,

  async execute(interaction) {
    const u1  = interaction.options.getUser("user1");
    const u2  = interaction.options.getUser("user2") || interaction.user;
    const pct = calcShip(u1.id, u2.id);

    const nama = `${u1.username.slice(0, Math.floor(u1.username.length/2))}${u2.username.slice(Math.floor(u2.username.length/2))}`;

    await interaction.reply({ embeds: [new EmbedBuilder()
      .setColor(pct >= 70 ? 0xff6b9d : pct >= 40 ? 0xfee75c : 0x5865f2)
      .setTitle("💘 SHIP METER")
      .setDescription(`**${u1.username}** 💕 **${u2.username}**\n\nNama ship: **${nama}**\n\n${shipBar(pct)}\n\n**${pct}%** — ${shipLabel(pct)}`)
      .setFooter({ text: "Hasil ini konsisten — ID yang sama selalu dapat % yang sama!" })] });
  },
};
