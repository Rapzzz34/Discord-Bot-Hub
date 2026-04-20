const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const PDATA = path.join(__dirname,"../../data/properties.json");
const EDATA = path.join(__dirname,"../../data/economy.json");

const PROPS = {
  warung:  { nama:"🏪 Warung",       harga:500,   income:20,  desc:"Warung kecil yang ramai" },
  toko:    { nama:"🏬 Toko",          harga:1500,  income:65,  desc:"Toko dengan pelanggan setia" },
  ruko:    { nama:"🏢 Ruko",          harga:4000,  income:200, desc:"Ruko strategis di pusat kota" },
  restoran:{ nama:"🍜 Restoran",      harga:8000,  income:450, desc:"Restoran populer, antrian terus" },
  mall:    { nama:"🏙️ Mall",          harga:20000, income:1200,desc:"Mall mewah, pendapatan besar!" },
};
module.exports.PROPS = PROPS;

function load() { try { return JSON.parse(fs.readFileSync(PDATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(PDATA,JSON.stringify(d,null,2)); }

module.exports = {
  PROPS,
  data: new SlashCommandBuilder()
    .setName("properti")
    .setDescription("🏪 Beli properti virtual, dapat passive income tiap jam!")
    .addSubcommand(s=>s.setName("beli").setDescription("Beli properti baru")
      .addStringOption(o=>o.setName("jenis").setDescription("Jenis properti").setRequired(true)
        .addChoices(...Object.entries(PROPS).map(([k,v])=>({ name:`${v.nama} — ${v.harga} koin (+${v.income}/jam)`, value:k })))))
    .addSubcommand(s=>s.setName("klaim").setDescription("Klaim passive income dari propertimu"))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat semua propertimu"))
    .addSubcommand(s=>s.setName("jual").setDescription("Jual properti (dapat 60% harga balik)")
      .addStringOption(o=>o.setName("jenis").setDescription("Properti yang dijual").setRequired(true)
        .addChoices(...Object.entries(PROPS).map(([k,v])=>({ name:v.nama, value:k }))))),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const uid  = interaction.user.id;
    const data = load();
    if (!data[uid]) data[uid] = {};
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    if (!econ[uid]) econ[uid] = { coins:0 };

    if (sub === "beli") {
      const jenis = interaction.options.getString("jenis");
      const prop  = PROPS[jenis];
      if (data[uid][jenis]) return interaction.reply({ content:"❌ Kamu sudah punya properti ini!", ephemeral:true });
      if ((econ[uid].coins||0) < prop.harga) return interaction.reply({ content:`❌ Butuh ${prop.harga} koin!`, ephemeral:true });
      econ[uid].coins -= prop.harga;
      data[uid][jenis] = { beli:Date.now(), lastClaim:Date.now() };
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`${prop.nama} Dibeli!`)
        .setDescription(`${prop.desc}\n\n💰 Income: **+${prop.income} koin/jam**\nKlaim dengan \`/properti klaim\`!`)] });
    }

    if (sub === "lihat") {
      const props = Object.entries(data[uid]);
      if (!props.length) return interaction.reply({ content:"❌ Kamu belum punya properti! Beli dengan `/properti beli`", ephemeral:true });
      const desc = props.map(([k,v])=>{
        const p = PROPS[k]; const jam = Math.floor((Date.now()-v.lastClaim)/3600000);
        return `${p.nama} — **+${p.income}/jam** | Pending: **${Math.min(jam*p.income,p.income*24)} koin** (${Math.min(jam,24)}j)`;
      }).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🏘️ Propertimu").setDescription(desc).setFooter({ text:"Klaim max 24 jam sekali /properti klaim" })] });
    }

    if (sub === "klaim") {
      const props = Object.entries(data[uid]);
      if (!props.length) return interaction.reply({ content:"❌ Belum punya properti!", ephemeral:true });
      let total = 0;
      for (const [k,v] of props) {
        const p = PROPS[k]; const jam = Math.min(24, Math.floor((Date.now()-v.lastClaim)/3600000));
        if (jam < 1) continue;
        total += jam * p.income;
        data[uid][k].lastClaim = Date.now();
      }
      if (!total) return interaction.reply({ content:"❌ Belum ada income! Income dihitung per jam, coba lagi nanti.", ephemeral:true });
      econ[uid].coins = (econ[uid].coins||0) + total;
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("💰 Income Diklaim!")
        .setDescription(`Kamu dapat **+${total.toLocaleString()} koin** dari propertimu!\nSaldo: **${econ[uid].coins.toLocaleString()} koin**`)] });
    }

    if (sub === "jual") {
      const jenis = interaction.options.getString("jenis");
      if (!data[uid][jenis]) return interaction.reply({ content:"❌ Kamu tidak punya properti ini!", ephemeral:true });
      const hargaJual = Math.floor(PROPS[jenis].harga * 0.6);
      delete data[uid][jenis];
      econ[uid].coins = (econ[uid].coins||0) + hargaJual;
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle(`${PROPS[jenis].nama} Dijual!`)
        .setDescription(`Kamu jual seharga **${hargaJual} koin** (60% balik)\nSaldo: **${econ[uid].coins.toLocaleString()} koin**`)] });
    }
  },
};
