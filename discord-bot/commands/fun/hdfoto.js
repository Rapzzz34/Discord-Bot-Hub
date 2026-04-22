const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require("discord.js");
const OpenAI = require("openai");
const sharp  = require("sharp");
const https  = require("https");
const http   = require("http");

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey:  process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

function downloadBuffer(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith("https") ? https : http;
    mod.get(url, (res) => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end",  () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    }).on("error", reject);
  });
}

const PROMPT_ENHANCE =
  "Enhance this photo to ultra HD quality. Make it sharper, cleaner, and more vibrant. " +
  "Improve details, reduce noise, and maximize clarity while keeping the original content exactly the same.";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("hdfoto")
    .setDescription("✨ Tingkatkan kualitas foto ke HD pakai AI!")
    .addAttachmentOption(o =>
      o.setName("foto").setDescription("Upload foto yang mau di-HD-kan (jpg/png/webp, max 4MB)").setRequired(true)
    ),

  async execute(interaction) {
    const foto = interaction.options.getAttachment("foto");

    if (!foto.contentType?.startsWith("image/"))
      return interaction.reply({ content: "❌ File harus berupa gambar (jpg, png, webp)!", ephemeral: true });

    if (foto.size > 4 * 1024 * 1024)
      return interaction.reply({ content: "❌ Ukuran file max **4MB** ya!", ephemeral: true });

    await interaction.deferReply();

    try {
      // 1. Download gambar dari Discord CDN
      const rawBuffer = await downloadBuffer(foto.url);

      // 2. Convert ke PNG (required oleh OpenAI images.edit)
      const pngBuffer = await sharp(rawBuffer)
        .png()
        .toBuffer();

      // Cek ukuran setelah konversi
      if (pngBuffer.length > 4 * 1024 * 1024) {
        // Resize dulu biar muat
        const smallerPng = await sharp(rawBuffer)
          .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
          .png()
          .toBuffer();
        return await processImage(interaction, smallerPng, foto.name);
      }

      await processImage(interaction, pngBuffer, foto.name);
    } catch (e) {
      console.error("hdfoto error:", e.message);
      await interaction.editReply({ content: "❌ Gagal proses gambar. Coba lagi dengan file yang lebih kecil!" });
    }
  },
};

async function processImage(interaction, pngBuffer, originalName) {
  // 3. Kirim ke OpenAI images.edit pakai gpt-image-1
  const { toFile } = require("openai");

  const imageFile = await toFile(pngBuffer, "foto.png", { type: "image/png" });

  const result = await openai.images.edit({
    model: "gpt-image-1",
    image: imageFile,
    prompt: PROMPT_ENHANCE,
    size:   "auto",
  });

  const b64 = result.data?.[0]?.b64_json;
  if (!b64) throw new Error("No image returned from API");

  // 4. Kirim balik ke Discord sebagai attachment
  const resultBuffer  = Buffer.from(b64, "base64");
  const baseName      = (originalName || "foto").replace(/\.[^.]+$/, "");
  const attachment    = new AttachmentBuilder(resultBuffer, { name: `${baseName}_HD.png` });

  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("✨ Foto HD Selesai!")
    .setDescription(
      "Foto kamu udah di-enhance pakai AI!\n" +
      "> Kualitas lebih tajam, detail lebih jelas, warna lebih vivid."
    )
    .setImage(`attachment://${baseName}_HD.png`)
    .setFooter({ text: "🤖 Rapp HD AI — Powered by gpt-image-1" })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed], files: [attachment] });
}
