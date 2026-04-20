const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const QUOTES = [
  "Lebih baik terlambat daripada tidak sama sekali",
  "Hidup ini singkat, jadi nikmati saja",
  "Kegagalan adalah awal dari kesuksesan",
  "Tidak ada yang mustahil jika kamu mau berusaha",
  "Jangan pernah menyerah sebelum mencoba",
  "Bersyukurlah dengan apa yang kamu punya",
  "Setiap hari adalah kesempatan baru",
  "Orang yang sukses adalah orang yang pernah gagal berkali-kali",
  "Lebih baik jujur menyakitkan daripada bohong menyenangkan",
  "Teman sejati ada di saat susah, bukan hanya senang",
  "Waktu adalah uang, jangan sia-siakan",
  "Maju terus, pantang mundur",
  "Kesuksesan bukan tentang seberapa cepat, tapi seberapa kuat",
  "Jadilah dirimu sendiri, karena orang lain sudah ada yang jadi",
  "Mimpi besar dimulai dari langkah kecil",
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("quotebattle")
    .setDescription("📜 Dua quote bertarung! Vote mana yang paling relatable~"),

  async execute(interaction) {
    const shuffled = [...QUOTES].sort(()=>Math.random()-0.5);
    const q1 = shuffled[0], q2 = shuffled[1];
    const votes = { "1":new Set(), "2":new Set() };

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("qb_1").setLabel("📜 Quote 1").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("qb_2").setLabel("📜 Quote 2").setStyle(ButtonStyle.Secondary),
    );

    const msg = await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("📜 QUOTE BATTLE!")
      .addFields(
        { name:"📜 Quote 1", value:`*"${q1}"*`, inline:false },
        { name:"📜 Quote 2", value:`*"${q2}"*`, inline:false },
      ).setDescription("Vote mana yang lebih relatable! (30 detik)")], components:[row], fetchReply:true });

    const col = msg.createMessageComponentCollector({ time:30_000 });
    col.on("collect", async i => {
      const side = i.customId==="qb_1"?"1":"2";
      if (votes["1"].has(i.user.id)||votes["2"].has(i.user.id)) return i.reply({ content:"❌ Sudah vote!", ephemeral:true });
      votes[side].add(i.user.id);
      await i.reply({ content:`✅ Vote masuk untuk Quote ${side}! | ${votes["1"].size}:${votes["2"].size}`, ephemeral:true });
    });

    col.on("end", async () => {
      const v1=votes["1"].size, v2=votes["2"].size;
      const winner = v1>v2?q1:v2>v1?q2:"Seri!";
      const winNum = v1>v2?"1":v2>v1?"2":"";
      await msg.edit({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("📜 Hasil Quote Battle!")
        .setDescription(winNum?`🏆 **Quote ${winNum} Menang!** (${v1}:${v2})\n\n*"${winner}"*`:`🤝 Seri! ${v1}:${v2}`)], components:[] });
    });
  },
};
