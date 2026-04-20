const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname,"../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("statistik")
    .setDescription("📊 Lihat statistik lengkap server dan dirimu sendiri!")
    .addStringOption(o=>o.setName("tipe").setDescription("Statistik apa?")
      .addChoices(
        { name:"🏠 Server",       value:"server" },
        { name:"👤 Profil Kamu",  value:"profil" },
      )),

  async execute(interaction) {
    const tipe = interaction.options.getString("tipe") || "server";
    const guild = interaction.guild;

    if (tipe === "server") {
      await guild.fetch();
      const members  = guild.memberCount;
      const channels = guild.channels.cache.size;
      const roles    = guild.roles.cache.size;
      const bots     = guild.members.cache.filter(m=>m.user.bot).size;
      const humans   = members - bots;
      const online   = guild.members.cache.filter(m=>m.presence?.status==="online"||m.presence?.status==="dnd"||m.presence?.status==="idle").size;
      const created  = guild.createdAt;
      let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
      const players   = Object.keys(econ).filter(k=>!k.includes("anni_")).length;
      const totalCoins= Object.values(econ).filter(d=>d&&d.coins).reduce((a,d)=>a+(d.coins||0),0);

      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle(`📊 Statistik Server — ${guild.name}`)
        .setThumbnail(guild.iconURL())
        .addFields(
          { name:"👥 Total Member",  value:`**${members}**`,           inline:true },
          { name:"🤖 Bot",           value:`**${bots}**`,              inline:true },
          { name:"🟢 Online",        value:`**${online || "N/A"}**`,   inline:true },
          { name:"💬 Channel",       value:`**${channels}**`,          inline:true },
          { name:"🏷️ Roles",         value:`**${roles}**`,             inline:true },
          { name:"📅 Dibuat",        value:`<t:${Math.floor(created.getTime()/1000)}:D>`, inline:true },
          { name:"🎮 Player Bot",    value:`**${players}** orang`,     inline:true },
          { name:"💰 Total Koin",    value:`**${totalCoins.toLocaleString()}** beredar`, inline:true },
        )] });
    }

    if (tipe === "profil") {
      const uid = interaction.user.id;
      let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
      const d   = econ[uid]||{};
      const join = interaction.member.joinedAt;
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle(`📊 Statistikmu — ${interaction.user.username}`)
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields(
          { name:"⭐ Level",       value:`**${d.level||1}**`,              inline:true },
          { name:"✨ XP",         value:`**${(d.xp||0).toLocaleString()}**`, inline:true },
          { name:"💰 Koin",       value:`**${(d.coins||0).toLocaleString()}**`, inline:true },
          { name:"👍 Rep",        value:`**${d.rep||0}**`,                 inline:true },
          { name:"🏅 Kelas",      value:`**${d.class||"Belum ada"}**`,    inline:true },
          { name:"📅 Join Server",value:`<t:${Math.floor((join?.getTime()||Date.now())/1000)}:D>`, inline:true },
        ).setDescription(d.bio?`*"${d.bio}"*`:"")] });
    }
  },
};
