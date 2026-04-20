const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const IDATA = path.join(__dirname,"../../data/insurance.json");
const EDATA = path.join(__dirname,"../../data/economy.json");

const PLANS = {
  basic:   { nama:"📋 Basic",   harga:100,  covrPct:0.5, masa:7,  desc:"Cover 50% kerugian dirampok" },
  premium: { nama:"💎 Premium", harga:250,  covrPct:0.8, masa:14, desc:"Cover 80% kerugian dirampok" },
  vip:     { nama:"👑 VIP",     harga:500,  covrPct:1.0, masa:30, desc:"Cover 100% kerugian dirampok!" },
};
module.exports.PLANS = PLANS;

function load() { try { return JSON.parse(fs.readFileSync(IDATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(IDATA,JSON.stringify(d,null,2)); }

module.exports = {
  PLANS,
  data: new SlashCommandBuilder()
    .setName("asuransi")
    .setDescription("🛡️ Beli asuransi koin! Kalau kena rampok, dapat ganti rugi")
    .addSubcommand(s=>s.setName("beli").setDescription("Beli asuransi")
      .addStringOption(o=>o.setName("paket").setDescription("Paket asuransi").setRequired(true)
        .addChoices(...Object.entries(PLANS).map(([k,v])=>({ name:`${v.nama} — ${v.harga} koin (${v.masa} hari)`, value:k })))))
    .addSubcommand(s=>s.setName("cek").setDescription("Lihat asuransi aktif")),

  getInsurance(uid) {
    const data = load(); const ins = data[uid];
    if (!ins || Date.now() > ins.expired) return null;
    return ins;
  },

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const uid = interaction.user.id;
    const data= load();
    let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    if(!econ[uid])econ[uid]={coins:0};

    if (sub === "beli") {
      const paket = interaction.options.getString("paket");
      const plan  = PLANS[paket];
      if (data[uid] && Date.now() < data[uid].expired) return interaction.reply({ content:`❌ Asuransi kamu masih aktif sampai <t:${Math.floor(data[uid].expired/1000)}:R>!`, ephemeral:true });
      if ((econ[uid].coins||0) < plan.harga) return interaction.reply({ content:`❌ Butuh ${plan.harga} koin!`, ephemeral:true });
      econ[uid].coins -= plan.harga;
      data[uid] = { paket, covrPct:plan.covrPct, expired:Date.now()+plan.masa*86400000 };
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle(`${plan.nama} Aktif!`)
        .setDescription(`${plan.desc}\n\n⏰ Berlaku sampai: <t:${Math.floor(data[uid].expired/1000)}:D>\n\nKalau kena rampok, langsung klaim ganti rugi otomatis!`)] });
    }

    if (sub === "cek") {
      const ins = data[uid];
      if (!ins || Date.now() > ins.expired) return interaction.reply({ content:"❌ Tidak ada asuransi aktif! Beli dengan `/asuransi beli`", ephemeral:true });
      const plan = PLANS[ins.paket];
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle(`${plan.nama} — Aktif 🛡️`)
        .setDescription(`${plan.desc}\n\n⏰ Berlaku sampai: <t:${Math.floor(ins.expired/1000)}:D> (<t:${Math.floor(ins.expired/1000)}:R>)`)] });
    }
  },
};
