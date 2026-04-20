const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("top")
    .setDescription("🏆 Leaderboard lengkap server — XP, koin, rep, dan lebih!")
    .addStringOption(o=>o.setName("kategori").setDescription("Kategori ranking")
      .addChoices(
        { name:"⭐ XP & Level",       value:"xp" },
        { name:"💰 Koin Terkaya",      value:"coins" },
        { name:"👍 Reputasi Tertinggi",value:"rep" },
        { name:"🏅 Skor Gabungan",    value:"gabungan" },
      )),

  async execute(interaction) {
    const kat = interaction.options.getString("kategori") || "gabungan";
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}

    const users = Object.entries(econ).filter(([,d])=>d&&typeof d==="object");
    let sorted, title, field;

    if (kat==="xp") {
      sorted = users.sort(([,a],[,b])=>(b.xp||0)-(a.xp||0));
      title  = "⭐ Top XP & Level";
      field  = ([,d])=>`Lv.${d.level||1} | ${(d.xp||0).toLocaleString()} XP`;
    } else if (kat==="coins") {
      sorted = users.sort(([,a],[,b])=>(b.coins||0)-(a.coins||0));
      title  = "💰 Top Terkaya";
      field  = ([,d])=>`${(d.coins||0).toLocaleString()} koin`;
    } else if (kat==="rep") {
      sorted = users.sort(([,a],[,b])=>(b.rep||0)-(a.rep||0));
      title  = "👍 Top Reputasi";
      field  = ([,d])=>`${(d.rep||0).toLocaleString()} rep`;
    } else {
      sorted = users.sort(([,a],[,b])=>{
        const sA = (a.xp||0)/100 + (a.coins||0)/50 + (a.rep||0)*10;
        const sB = (b.xp||0)/100 + (b.coins||0)/50 + (b.rep||0)*10;
        return sB-sA;
      });
      title = "🏅 Skor Gabungan";
      field = ([,d])=>`${(d.xp||0)} XP | ${(d.coins||0).toLocaleString()} koin | ${(d.rep||0)} rep`;
    }

    const top10   = sorted.slice(0,10);
    const medals  = ["🥇","🥈","🥉","4️⃣","5️⃣","6️⃣","7️⃣","8️⃣","9️⃣","🔟"];
    const userPos = sorted.findIndex(([id])=>id===interaction.user.id);

    const desc = top10.length ? top10.map(([id,d],i)=>`${medals[i]} <@${id}> — ${field([id,d])}`).join("\n") : "Belum ada data";
    const posNote = userPos>=0 ? `\n\n📍 Posisimu: **#${userPos+1}**` : "";

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xf1c40f).setTitle(`🏆 ${title}`)
      .setDescription(desc+posNote).setFooter({ text:`${users.length} member terdaftar` })] });
  },
};
