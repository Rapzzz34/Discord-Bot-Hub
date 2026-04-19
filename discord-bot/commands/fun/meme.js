const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require("discord.js");
const https = require("https");

const TEMPLATE = {
  drake:         { nama:"Drake (Approve/Disapprove)", contoh:"hal buruk/hal bagus" },
  distracted:    { nama:"Distracted Boyfriend",       contoh:"teman/gebetan/pacar" },
  doge:          { nama:"Doge",                       contoh:"wow such/very" },
  "two-buttons": { nama:"Two Buttons",                contoh:"pilihan susah/pilihan" },
  "left-exit-12":{ nama:"Left Exit 12 (Meme Jalan)", contoh:"tujuan seharusnya/jalan pintas" },
  facepalm:      { nama:"Facepalm",                   contoh:"teks di atas/bawah" },
  rollsafe:      { nama:"Roll Safe (Ketok Kepala)",   contoh:"teks di atas/logika ngaco" },
  "disaster-girl":{ nama:"Disaster Girl",             contoh:"teks atas/bawah" },
};

function fetchMeme(template, top, bottom) {
  return new Promise((resolve, reject) => {
    const topEnc    = encodeURIComponent(top.replace(/\s+/g,"_"));
    const bottomEnc = encodeURIComponent(bottom.replace(/\s+/g,"_"));
    const url = `https://api.memegen.link/images/${template}/${topEnc}/${bottomEnc}.png`;
    https.get(url, res => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => resolve({ buffer: Buffer.concat(chunks), url }));
      res.on("error", reject);
    }).on("error", reject);
  });
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("meme")
    .setDescription("😂 Bikin meme dengan template populer!")
    .addStringOption(o=>o.setName("template").setDescription("Template meme").setRequired(true)
      .addChoices(...Object.entries(TEMPLATE).map(([k,v])=>({ name:v.nama, value:k }))))
    .addStringOption(o=>o.setName("atas").setDescription("Teks bagian atas").setRequired(true))
    .addStringOption(o=>o.setName("bawah").setDescription("Teks bagian bawah").setRequired(true)),

  async execute(interaction) {
    const tpl   = interaction.options.getString("template");
    const atas  = interaction.options.getString("atas");
    const bawah = interaction.options.getString("bawah");
    await interaction.deferReply();
    try {
      const { buffer } = await fetchMeme(tpl, atas, bawah);
      const file = new AttachmentBuilder(buffer,{name:"meme.png"});
      await interaction.editReply({
        files:[file],
        embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("😂 Meme Dibuat!")
          .setImage("attachment://meme.png")
          .setFooter({text:`Template: ${TEMPLATE[tpl].nama} | dibuat oleh ${interaction.user.username}`})],
      });
    } catch(e) {
      await interaction.editReply({ content:"❌ Gagal bikin meme, coba lagi!" });
    }
  },
};
