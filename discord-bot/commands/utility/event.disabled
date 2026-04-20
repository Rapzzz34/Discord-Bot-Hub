const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/events.json");

function load() { try{return JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{return [];} }
function save(d) { fs.writeFileSync(DATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("event")
    .setDescription("📅 Buat dan lihat jadwal event server")
    .addSubcommand(s=>s.setName("buat").setDescription("Buat event baru")
      .addStringOption(o=>o.setName("nama").setDescription("Nama event").setRequired(true))
      .addStringOption(o=>o.setName("waktu").setDescription("Waktu event (contoh: 25 April 2026 jam 20:00)").setRequired(true))
      .addStringOption(o=>o.setName("deskripsi").setDescription("Deskripsi event"))
      .addChannelOption(o=>o.setName("channel").setDescription("Channel pengumuman")))
    .addSubcommand(s=>s.setName("list").setDescription("Lihat semua event mendatang"))
    .addSubcommand(s=>s.setName("hapus").setDescription("Hapus event (admin)")
      .addIntegerOption(o=>o.setName("id").setDescription("ID event").setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const events = load();

    if(sub==="buat") {
      const nama  = interaction.options.getString("nama");
      const waktu = interaction.options.getString("waktu");
      const desk  = interaction.options.getString("deskripsi")||"";
      const ch    = interaction.options.getChannel("channel");
      const id    = Date.now();

      events.push({ id, guildId:interaction.guild.id, nama, waktu, desk, channelId:ch?.id||interaction.channelId, pembuat:interaction.user.id, reminded:false });
      save(events);

      const embed = new EmbedBuilder().setColor(0x5865f2).setTitle(`📅 Event: ${nama}`)
        .addFields(
          { name:"🕐 Waktu", value:waktu, inline:true },
          { name:"👤 Dibuat oleh", value:`<@${interaction.user.id}>`, inline:true },
          desk?{ name:"📝 Deskripsi", value:desk }:{ name:"\u200b",value:"\u200b" },
        ).setFooter({text:`Event ID: ${id}`});

      await interaction.reply({ embeds:[embed] });
      if(ch&&ch.id!==interaction.channelId) await ch.send({ content:"📣 **EVENT BARU!**", embeds:[embed] });
    }

    if(sub==="list") {
      const myEvents = events.filter(e=>e.guildId===interaction.guild.id);
      if(!myEvents.length) return interaction.reply({ content:"❌ Belum ada event! Buat dengan `/event buat`", ephemeral:true });
      const desc = myEvents.map(e=>`**${e.nama}**\n📅 ${e.waktu}${e.desk?`\n${e.desk}`:""}\n_ID: ${e.id}_`).join("\n\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("📅 Event Mendatang").setDescription(desc)] });
    }

    if(sub==="hapus") {
      if(!interaction.member.permissions.has(PermissionFlagsBits.ManageEvents))
        return interaction.reply({ content:"❌ Butuh permission Manage Events!", ephemeral:true });
      const id = interaction.options.getInteger("id");
      const idx = events.findIndex(e=>e.id===id&&e.guildId===interaction.guild.id);
      if(idx===-1) return interaction.reply({ content:"❌ Event tidak ditemukan!", ephemeral:true });
      const nama = events[idx].nama;
      events.splice(idx,1);
      save(events);
      return interaction.reply({ content:`✅ Event **${nama}** dihapus!`, ephemeral:true });
    }
  },
};
