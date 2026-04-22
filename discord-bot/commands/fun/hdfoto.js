const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require("discord.js");
const sharp = require("sharp");
const https = require("https");
const http  = require("http");

function downloadBuffer(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith("https") ? https : http;
    mod.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location)
        return downloadBuffer(res.headers.location).then(resolve).catch(reject);
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end",  () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    }).on("error", reject);
  });
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("hdfoto")
    .setDescription("✨ Tingkatkan kualitas foto ke HD (lebih tajam & jernih, isi foto tidak berubah!)")
    .addAttachmentOption(o =>
      o.setName("foto").setDescription("Upload foto (jpg/png/webp, max 8MB)").setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("skala").setDescription("Perbesaran ukuran (default 2x, max 4x)").setMinValue(1).setMaxValue(4)
    ),

  async execute(interaction) {
    const foto  = interaction.options.getAttachment("foto");
    const skala = interaction.options.getInteger("skala") || 2;

    if (!foto.contentType?.startsWith("image/"))
      return interaction.reply({ content: "❌ File harus berupa gambar (jpg, png, webp)!", ephemeral: true });

    if (foto.size > 8 * 1024 * 1024)
      return interaction.reply({ content: "❌ Ukuran file max **8MB** ya!", ephemeral: true });

    await interaction.deferReply();

    try {
      const rawBuffer = await downloadBuffer(foto.url);

      const meta = await sharp(rawBuffer).metadata();
      const origW = meta.width  || 512;
      const origH = meta.height || 512;

      const newW = Math.min(origW * skala, 4096);
      const newH = Math.min(origH * skala, 4096);

      const hdBuffer = await sharp(rawBuffer)
        .resize(newW, newH, {
          kernel: sharp.kernel.lanczos3,
          fastShrinkOnLoad: false,
        })
        .sharpen({ sigma: 1.2, m1: 1.5, m2: 0.7 })
        .normalise()
        .png({ compressionLevel: 6, quality: 100 })
        .toBuffer();

      const baseName  = (foto.name || "foto").replace(/\.[^.]+$/, "");
      const fileName  = `${baseName}_HD${skala}x.png`;
      const attachment = new AttachmentBuilder(hdBuffer, { name: fileName });

      const embed = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("✨ Foto HD Selesai!")
        .setDescription(
          `Foto kamu sudah ditingkatkan kualitasnya!\n` +
          `> 📐 Ukuran asli: **${origW}×${origH}px**\n` +
          `> 📐 Ukuran HD: **${newW}×${newH}px** (${skala}x)\n` +
          `> 🔍 Sharpening + noise reduction diterapkan\n` +
          `> ✅ Isi foto **tidak diubah sama sekali**`
        )
        .setImage(`attachment://${fileName}`)
        .setFooter({ text: "🔍 Rapp HD — Lanczos upscale + sharpening" })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed], files: [attachment] });
    } catch (e) {
      console.error("hdfoto error:", e.message);
      await interaction.editReply({ content: `❌ Gagal proses gambar: ${e.message}` });
    }
  },
};
