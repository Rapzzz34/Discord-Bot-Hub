const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");
const SDATA = path.join(__dirname,"../../data/saham.json");

const SAHAM = [
  { kode:"RAPP", nama:"Rapp Corp" },{ kode:"WFRND", nama:"With Friends Inc" },
  { kode:"DISC", nama:"Discord Games" },{ kode:"MEME", nama:"Meme Token" },
  { kode:"KOIN", nama:"Koin Digital" },{ kode:"GACHA", nama:"Gacha Corp" },
];

function loadSaham() {
  try { return JSON.parse(fs.readFileSync(SDATA,"utf8")); } catch {}
  const harga = {}; SAHAM.forEach(s=>harga[s.kode]=1000); return harga;
}
function saveSaham(d) { fs.writeFileSync(SDATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder().setName("saham").setDescription("📈 Investasi saham fiktif server")
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat harga saham saat ini"))
    .addSubcommand(s=>s.setName("beli").setDescription("Beli saham")
      .addStringOption(o=>o.setName("kode").setDescription("Kode saham").setRequired(true))
      .addIntegerOption(o=>o.setName("lembar").setDescription("Jumlah lembar").setRequired(true).setMinValue(1)))
    .addSubcommand(s=>s.setName("jual").setDescription("Jual saham")
      .addStringOption(o=>o.setName("kode").setDescription("Kode saham").setRequired(true))
      .addIntegerOption(o=>o.setName("lembar").setDescription("Jumlah lembar").setRequired(true).setMinValue(1)))
    .addSubcommand(s=>s.setName("portofolio").setDescription("Lihat portofolio sahammu")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const uid = interaction.user.id;
    let harga = loadSaham();
    // Fluktuasi harga random ±10%
    SAHAM.forEach(s=>{
      const chg = 1+(Math.random()*0.2-0.1);
      harga[s.kode] = Math.max(100, Math.round((harga[s.kode]||1000)*chg));
    });
    saveSaham(harga);

    let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    if(!econ[uid])econ[uid]={coins:0};
    if(!econ[uid].saham)econ[uid].saham={};

    if(sub==="lihat") {
      const desc = SAHAM.map(s=>`**${s.kode}** — ${s.nama}\n📊 Harga: **${harga[s.kode].toLocaleString()} koin/lembar**`).join("\n\n");
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x2ecc71).setTitle("📈 Bursa Saham Server").setDescription(desc).setFooter({text:"Harga berubah setiap kali command dijalankan!"})]});
    }
    if(sub==="beli") {
      const kode = interaction.options.getString("kode").toUpperCase();
      const lembar = interaction.options.getInteger("lembar");
      const s = SAHAM.find(x=>x.kode===kode);
      if(!s) return interaction.reply({content:"❌ Kode saham tidak ditemukan!",ephemeral:true});
      const total = harga[kode]*lembar;
      if((econ[uid].coins||0)<total) return interaction.reply({content:`❌ Koin tidak cukup! Butuh **${total}** tapi punya **${econ[uid].coins||0}**`,ephemeral:true});
      econ[uid].coins-=total;
      econ[uid].saham[kode]=(econ[uid].saham[kode]||0)+lembar;
      if(!econ[uid].avgPrice)econ[uid].avgPrice={};
      const prev=econ[uid].avgPrice[kode]||harga[kode];
      econ[uid].avgPrice[kode]=Math.round((prev*(econ[uid].saham[kode]-lembar)+harga[kode]*lembar)/econ[uid].saham[kode]);
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("✅ Saham Dibeli").setDescription(`**${kode}** — ${lembar} lembar @ ${harga[kode]} = **-${total} koin**\nSaldo: **${econ[uid].coins.toLocaleString()}**`)]});
    }
    if(sub==="jual") {
      const kode=interaction.options.getString("kode").toUpperCase();
      const lembar=interaction.options.getInteger("lembar");
      if((econ[uid].saham[kode]||0)<lembar) return interaction.reply({content:`❌ Saham ${kode} tidak cukup!`,ephemeral:true});
      const total=harga[kode]*lembar;
      const avg=(econ[uid].avgPrice?.[kode]||harga[kode])*lembar;
      const profit=total-avg;
      econ[uid].coins=(econ[uid].coins||0)+total;
      econ[uid].saham[kode]-=lembar;
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({embeds:[new EmbedBuilder().setColor(profit>=0?0x57f287:0xed4245).setTitle("💹 Saham Dijual")
        .setDescription(`**${kode}** — ${lembar} lembar @ ${harga[kode]} = **+${total} koin**\n${profit>=0?"📈 Profit":"📉 Rugi"}: **${Math.abs(profit)} koin**\nSaldo: **${econ[uid].coins.toLocaleString()}**`)]});
    }
    if(sub==="portofolio") {
      const porto=Object.entries(econ[uid].saham||{}).filter(([,v])=>v>0);
      if(!porto.length) return interaction.reply({content:"📭 Belum punya saham!",ephemeral:true});
      const desc=porto.map(([k,v])=>{
        const nilaiFix=harga[k]*v;
        const avgCost=(econ[uid].avgPrice?.[k]||harga[k])*v;
        const pl=nilaiFix-avgCost;
        return `**${k}** — ${v} lembar\nNilai: **${nilaiFix.toLocaleString()}** | P&L: ${pl>=0?"📈+":"📉"}${pl.toLocaleString()}`;
      }).join("\n\n");
      return interaction.reply({embeds:[new EmbedBuilder().setColor(0x3498db).setTitle("💼 Portofolio Saham").setDescription(desc)]});
    }
  }
};
