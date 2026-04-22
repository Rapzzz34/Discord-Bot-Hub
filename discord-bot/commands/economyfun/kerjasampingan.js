const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname, "../../data/economy.json");
const CD = 2 * 3600_000;

const JOBS = [
  { nama:"🛵 Ojek Online", min:30, max:80, cerita:"Kamu habis nganter 5 pelanggan. Lumayan!" },
  { nama:"☕ Barista Dadakan", min:40, max:90, cerita:"Bikin kopi 20 cangkir. Tangan pegel tapi dompet tebal!" },
  { nama:"🎨 Desain Sosmed", min:50, max:120, cerita:"Bikin konten buat client. Mereka puas banget!" },
  { nama:"📦 Kurir Paket", min:25, max:70, cerita:"20 paket delivered. Capek tapi rezeki ngalir!" },
  { nama:"🎮 Boosting Game", min:60, max:130, cerita:"Boost akun orang sampe rank tinggi. Lumayan lah!" },
  { nama:"🐕 Jasa Pet Sitting", min:35, max:85, cerita:"Jagain anjing tetangga seharian. Lucu banget!" },
  { nama:"📸 Foto Produk", min:45, max:100, cerita:"Foto-foto makanan buat restoran. Hasilnya estetik!" },
  { nama:"🧹 Bersih-bersih", min:20, max:60, cerita:"Bersihin rumah orang. Bersih, capek, tapi cuan!" },
  { nama:"💻 Entry Data", min:40, max:95, cerita:"Input ribuan data di spreadsheet. Mata merah tapi cuan!" },
  { nama:"🎤 MC Nikahan", min:80, max:200, cerita:"Jadi MC di pesta nikah. Tepuk tangan meriah + amplop!" },
];

module.exports = {
  data: new SlashCommandBuilder().setName("kerjasampingan").setDescription("💼 Kerja sampingan — dapat koin, cooldown 2 jam"),
  async execute(interaction) {
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    const uid = interaction.user.id;
    if (!econ[uid]) econ[uid] = { coins:0, xp:0 };
    const lastKS = econ[uid].lastKS || 0;
    const sisa = CD - (Date.now() - lastKS);
    if (sisa > 0) {
      const jam = Math.floor(sisa/3600000), mnt = Math.floor((sisa%3600000)/60000);
      return interaction.reply({ content:`⏳ Masih capek! Istirahat dulu **${jam}j ${mnt}m** lagi.`, ephemeral:true });
    }
    const job = JOBS[Math.floor(Math.random()*JOBS.length)];
    const upah = Math.floor(Math.random()*(job.max-job.min+1))+job.min;
    econ[uid].coins = (econ[uid].coins||0)+upah;
    econ[uid].lastKS = Date.now();
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x2ecc71)
      .setTitle(job.nama).setDescription(`${job.cerita}\n\n💰 Upah: **+${upah} koin**\nSaldo: **${econ[uid].coins.toLocaleString()} koin**`)
      .setFooter({ text:"Bisa kerja sampingan lagi dalam 2 jam!" })] });
  }
};
