const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");
const LOMBA = path.join(__dirname,"../../data/lomba.json");

function loadLomba() { try{return JSON.parse(fs.readFileSync(LOMBA,"utf8"));}catch{return null;} }
function saveLomba(d) { fs.writeFileSync(LOMBA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("lombaaktif")
    .setDescription("🏆 Lomba member paling aktif chat minggu ini!")
    .addSubcommand(s=>s.setName("mulai").setDescription("Mulai lomba baru (admin)").addIntegerOption(o=>o.setName("hadiah").setDescription("Hadiah koin untuk pemenang").setRequired(true).setMinValue(100)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat leaderboard lomba aktif"))
    .addSubcommand(s=>s.setName("selesai").setDescription("Akhiri lomba & bagi hadiah (admin)")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if(sub==="mulai") {
      if(!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages))
        return interaction.reply({ content:"❌ Hanya admin/mod!", ephemeral:true });
      const lomba = loadLomba();
      if(lomba&&lomba.guildId===interaction.guild.id&&!lomba.selesai)
        return interaction.reply({ content:"❌ Sudah ada lomba aktif! Selesaikan dulu dengan `/lombaaktif selesai`", ephemeral:true });
      const hadiah = interaction.options.getInteger("hadiah");
      saveLomba({ guildId:interaction.guild.id, hadiah, mulai:Date.now(), peserta:{}, selesai:false });
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🏆 LOMBA DIMULAI!")
        .setDescription(`Lomba member paling aktif chat telah dimulai!\n\n🥇 Hadiah: **${hadiah} koin** untuk pemenang!\n\nChat sebanyak mungkin dalam 7 hari ke depan!`)
        .setFooter({text:"Pesan biasa dihitung — bukan command bot!"})] });
    }

    if(sub==="lihat") {
      const lomba = loadLomba();
      if(!lomba||lomba.guildId!==interaction.guild.id||lomba.selesai)
        return interaction.reply({ content:"❌ Tidak ada lomba aktif sekarang!", ephemeral:true });
      const sorted = Object.entries(lomba.peserta||{}).sort((a,b)=>b[1].pesan-a[1].pesan).slice(0,10);
      if(!sorted.length) return interaction.reply({ content:"Belum ada peserta! Yuk mulai chat~", ephemeral:true });
      const desc = sorted.map(([uid,d],i)=>`${["🥇","🥈","🥉"][i]||`${i+1}.`} <@${uid}> — **${d.pesan} pesan**`).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🏆 Lomba Aktif — Leaderboard")
        .setDescription(desc).addFields({name:"🎁 Hadiah",value:`${lomba.hadiah} koin untuk #1!`})] });
    }

    if(sub==="selesai") {
      if(!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages))
        return interaction.reply({ content:"❌ Hanya admin/mod!", ephemeral:true });
      const lomba = loadLomba();
      if(!lomba||lomba.guildId!==interaction.guild.id||lomba.selesai)
        return interaction.reply({ content:"❌ Tidak ada lomba aktif!", ephemeral:true });
      lomba.selesai=true; saveLomba(lomba);
      const sorted = Object.entries(lomba.peserta||{}).sort((a,b)=>b[1].pesan-a[1].pesan);
      if(!sorted.length) return interaction.reply({ content:"Tidak ada peserta sama sekali 😅" });
      const [winnerId,winData] = sorted[0];
      let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
      if(!data[winnerId]) data[winnerId]={coins:0};
      data[winnerId].coins=(data[winnerId].coins||0)+lomba.hadiah;
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏆 LOMBA SELESAI!")
        .setDescription(`🥇 Pemenang: <@${winnerId}> dengan **${winData.pesan} pesan**!\n\n🎁 Hadiah **${lomba.hadiah} koin** telah diberikan!\n\nSelamat kepada <@${winnerId}>! 🎉`)
        .setFooter({text:"Terima kasih sudah aktif chat!"})] });
    }
  },
};
