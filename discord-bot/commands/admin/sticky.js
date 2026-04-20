const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/sticky.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA, JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sticky")
    .setDescription("📌 Pesan yang selalu muncul paling bawah channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand(s => s.setName("set").setDescription("Set sticky message di channel ini")
      .addStringOption(o => o.setName("pesan").setDescription("Isi pesan sticky").setRequired(true)))
    .addSubcommand(s => s.setName("hapus").setDescription("Hapus sticky message dari channel ini")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const data = load();
    const gid  = interaction.guild.id;
    const cid  = interaction.channelId;
    if (!data[gid]) data[gid] = {};

    if (sub === "set") {
      const pesan = interaction.options.getString("pesan");
      const embed = new EmbedBuilder().setColor(0xfee75c).setTitle("📌 Pesan Penting").setDescription(pesan).setFooter({ text:"📌 Sticky Message" });
      const msg = await interaction.channel.send({ embeds:[embed] });
      data[gid][cid] = { pesan, msgId:msg.id };
      save(data);
      await interaction.reply({ content:"✅ Sticky message dipasang! Akan selalu muncul paling bawah.", ephemeral:true });
    }

    if (sub === "hapus") {
      if (!data[gid]?.[cid]) return interaction.reply({ content:"❌ Tidak ada sticky message di channel ini!", ephemeral:true });
      const old = data[gid][cid];
      try { await (await interaction.channel.messages.fetch(old.msgId)).delete(); } catch {}
      delete data[gid][cid];
      save(data);
      return interaction.reply({ content:"✅ Sticky message dihapus!", ephemeral:true });
    }
  },
};
