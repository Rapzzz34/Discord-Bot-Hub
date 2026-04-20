const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/crushes.json");

function load() { try { return JSON.parse(fs.readFileSync(DATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(DATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("crush")
    .setDescription("💕 Anonim punya crush di server! Kalau mutual, bot reveal keduanya")
    .addSubcommand(s=>s.setName("set").setDescription("Set crush anonimmu")
      .addUserOption(o=>o.setName("user").setDescription("Siapa crush kamu?").setRequired(true)))
    .addSubcommand(s=>s.setName("hapus").setDescription("Hapus crush kamu")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const uid  = interaction.user.id;
    const gid  = interaction.guild.id;
    const data = load();
    if (!data[gid]) data[gid] = {};

    if (sub === "set") {
      const target = interaction.options.getUser("user");
      if (target.id===uid) return interaction.reply({ content:"❌ Masa crush sama diri sendiri 😂", ephemeral:true });
      if (target.bot) return interaction.reply({ content:"❌ Bot nggak bisa jadi crush!", ephemeral:true });

      data[gid][uid] = target.id;
      save(data);

      // Cek mutual
      if (data[gid][target.id] === uid) {
        // MUTUAL! Reveal keduanya
        delete data[gid][uid]; delete data[gid][target.id];
        save(data);
        await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0xff6b9d).setTitle("💕 IT'S A MATCH! 💕")
          .setDescription(`<@${uid}> dan <@${target.id}> saling suka satu sama lain!\n\nSelamat~ Cepet jadian! 🥺❤️`)
          .setFooter({ text:"Rapp Cupid has spoken! 💘" })] });
        return interaction.reply({ content:"💕 MUTUAL! Rapp sudah announce di channel!", ephemeral:true });
      }

      return interaction.reply({ content:`💕 Crush kamu sudah disimpan secara anonim! Kalau <@${target.id}> juga suka kamu, bot akan announce~ Semangat! 🥺`, ephemeral:true });
    }

    if (sub === "hapus") {
      if (!data[gid][uid]) return interaction.reply({ content:"❌ Kamu belum set crush!", ephemeral:true });
      delete data[gid][uid]; save(data);
      return interaction.reply({ content:"✅ Crush dihapus. Sudah move on? 💔", ephemeral:true });
    }
  },
};
