const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");

const ITEMS = [
  { id:"obat",    nama:"💊 Obat Manjur",      min:50,   max:200,  riskPct:0.2, desc:"Tingkatkan XP +50 (kalau berhasil)" },
  { id:"peta",    nama:"🗺️ Peta Harta",       min:100,  max:500,  riskPct:0.3, desc:"Temukan 100-500 koin bonus" },
  { id:"jimat",   nama:"🧿 Jimat Keberuntungan",min:150,max:300,  riskPct:0.25,desc:"Bonus rampok +50% next 3x" },
  { id:"bom",     nama:"💣 Bom Koin",          min:200,  max:800,  riskPct:0.4, desc:"Meledak! Dapat 200-800 koin (atau 0)" },
  { id:"passport",nama:"🛂 Passport Palsu",    min:300,  max:1000, riskPct:0.5, desc:"Escape tax selama 7 hari" },
];

const cooldowns = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("pasargelap")
    .setDescription("🌑 Beli item ilegal berisiko! Untung besar atau rugi total")
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat item yang tersedia hari ini"))
    .addSubcommand(s=>s.setName("beli").setDescription("Beli item dari pasar gelap")
      .addStringOption(o=>o.setName("item").setDescription("Item yang mau dibeli").setRequired(true)
        .addChoices(...ITEMS.map(i=>({ name:`${i.nama} — ${i.min}-${i.max} koin`, value:i.id }))))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const uid = interaction.user.id;
    let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    if(!econ[uid])econ[uid]={coins:0};

    if (sub === "lihat") {
      // Acak 3 item tersedia hari ini berdasarkan tanggal
      const today  = new Date().toDateString();
      const seed   = today.split("").reduce((a,c)=>a+c.charCodeAt(0),0);
      const pool   = [...ITEMS].sort((_a,_b)=>(seed%7-3));
      const avail  = pool.slice(0,3);
      const desc   = avail.map(i=>`${i.nama}\n> ${i.desc}\n> 💰 Harga: **${i.min}-${i.max} koin** | ⚠️ Risiko gagal: **${i.riskPct*100}%**`).join("\n\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x2f3136).setTitle("🌑 PASAR GELAP — Stok Hari Ini")
        .setDescription(desc).setFooter({ text:"Beli dengan /pasargelap beli — stok berganti tiap hari!" })] });
    }

    if (sub === "beli") {
      const itemId = interaction.options.getString("item");
      const item   = ITEMS.find(i=>i.id===itemId);
      const cd     = cooldowns.get(uid)||0;
      if (Date.now()-cd < 3600000) return interaction.reply({ content:"❌ Pasar gelap tutup! Coba lagi dalam 1 jam.", ephemeral:true });

      const harga = Math.floor(item.min + Math.random()*(item.max-item.min));
      if ((econ[uid].coins||0) < harga) return interaction.reply({ content:`❌ Butuh **${harga} koin** untuk item ini!`, ephemeral:true });
      econ[uid].coins -= harga;
      cooldowns.set(uid,Date.now());

      const berhasil = Math.random() > item.riskPct;
      let hasil = "";
      if (berhasil) {
        const bonus = Math.floor(harga * (1.5 + Math.random()));
        econ[uid].coins += bonus;
        hasil = `✅ **BERHASIL!** Dapat **+${bonus} koin** dari hasil jual item!\nUntung **${bonus-harga} koin**! 💰`;
      } else {
        hasil = `❌ **KETAHUAN POLISI!** Barang disita, uang melayang!\nRugi **${harga} koin**. Lebih hati-hati besok! 👮`;
      }
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(berhasil?0x57f287:0xed4245)
        .setTitle(`🌑 ${item.nama}`).setDescription(`Harga bayar: **${harga} koin**\n\n${hasil}\n\nSaldo: **${econ[uid].coins.toLocaleString()} koin**`)] });
    }
  },
};
