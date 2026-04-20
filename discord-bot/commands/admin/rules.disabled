const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rules")
    .setDescription("📋 Kirim peraturan server ke channel ini")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    await interaction.reply({ content: "✅ Mengirim rules...", ephemeral: true });

    await interaction.channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("📋 Peraturan Server — With Friends")
          .setDescription("Baca dan ikuti semua aturan di bawah ya! Demi kenyamanan kita semua 🙏")
          .addFields(
            {
              name: "1️⃣ Saling Menghormati",
              value: "Hormati semua member tanpa terkecuali. Tidak ada tempat untuk bully, menghina, atau merendahkan orang lain — dalam bentuk apapun.",
            },
            {
              name: "2️⃣ Dilarang Spam",
              value: "Jangan kirim pesan berulang, emoji berlebihan, atau mention orang tanpa alasan jelas. Bikin orang lain terganggu.",
            },
            {
              name: "3️⃣ Dilarang Konten NSFW",
              value: "Dilarang keras mengirim gambar, video, atau teks yang bersifat vulgar/dewasa. Server ini untuk semua umur.",
            },
            {
              name: "4️⃣ Dilarang Promosi & Iklan",
              value: "Jangan promosiin server lain, produk, atau link mencurigakan tanpa izin admin. Bisa langsung di-kick.",
            },
            {
              name: "5️⃣ Pakai Channel yang Benar",
              value: "Gunakan channel sesuai fungsinya. Game di channel game, obrolan umum di general, dan seterusnya.",
            },
            {
              name: "6️⃣ Jaga Bahasa",
              value: "Boleh santai dan bercanda, tapi tetap jaga kata-kata. Kata kasar berlebihan atau yang menyinggung SARA tidak diperbolehkan.",
            },
            {
              name: "7️⃣ Dengarkan Admin & Moderator",
              value: "Keputusan admin dan moderator bersifat final. Kalau ada masalah, bicarakan baik-baik lewat DM jangan ribut di channel.",
            },
            {
              name: "8️⃣ Ikuti Discord Terms of Service",
              value: "Semua member wajib mengikuti aturan resmi Discord. Cek di: discord.com/terms",
            },
          )
          .setFooter({ text: "Dengan berada di server ini, kamu dianggap sudah membaca & menyetujui semua aturan. ✅" })
          .setTimestamp(),
      ],
    });
  },
};
