const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/moods.json");

const MOODS = {
  "😄":"Senang",  "😊":"Oke",     "😐":"Biasa aja", "😟":"Agak sedih",
  "😢":"Sedih",   "😠":"Marah",   "😴":"Ngantuk",   "🤔":"Bingung",
  "🥳":"Excited", "💪":"Semangat","😅":"Awkward",    "🥺":"Baperan",
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mood")
    .setDescription("😄 Set atau lihat mood kamu dan server hari ini!")
    .addSubcommand(s=>s.setName("set").setDescription("Set mood kamu hari ini")
      .addStringOption(o=>o.setName("mood").setDescription("Mood kamu sekarang").setRequired(true)
        .addChoices(...Object.entries(MOODS).map(([e,n])=>({ name:`${e} ${n}`, value:e })))))
    .addSubcommand(s=>s.setName("server").setDescription("Lihat mood keseluruhan server hari ini"))
    .addSubcommand(s=>s.setName("cek").setDescription("Lihat mood kamu sekarang")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const uid  = interaction.user.id;
    const gid  = interaction.guild.id;
    const today = new Date().toDateString();
    let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}

    if (sub === "set") {
      const mood = interaction.options.getString("mood");
      if (!data[gid]) data[gid] = {};
      data[gid][uid] = { mood, nama:MOODS[mood], hari:today };
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle(`Mood set: ${mood} ${MOODS[mood]}`)
        .setDescription(`Mood kamu hari ini: **${mood} ${MOODS[mood]}**\n\nMau lihat mood teman-teman? Pakai \`/mood server\`!`)] });
    }

    if (sub === "cek") {
      const d = data[gid]?.[uid];
      if (!d||d.hari!==today) return interaction.reply({ content:"❌ Kamu belum set mood hari ini! Pakai `/mood set`", ephemeral:true });
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setDescription(`Mood kamu hari ini: **${d.mood} ${d.nama}**`)] });
    }

    if (sub === "server") {
      const gMoods = Object.entries(data[gid]||{}).filter(([,v])=>v.hari===today);
      if (!gMoods.length) return interaction.reply({ content:"😶 Belum ada yang set mood hari ini! Mulai dengan `/mood set`", ephemeral:true });
      const count = {};
      for (const [,v] of gMoods) count[v.mood]=(count[v.mood]||0)+1;
      const sorted = Object.entries(count).sort(([,a],[,b])=>b-a);
      const dominant = sorted[0][0];
      const desc = sorted.map(([e,c])=>`${e} ${MOODS[e]} — **${c} orang**`).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle(`Mood Server Hari Ini ${dominant}`)
        .setDescription(`${desc}\n\n**Total:** ${gMoods.length} member sudah set mood`)
        .setFooter({ text:"Mood dominan: "+MOODS[dominant] })] });
    }
  },
};
