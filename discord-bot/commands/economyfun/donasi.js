const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("donasi")
    .setDescription("💸 Transfer koin ke user lain langsung!")
    .addUserOption(o=>o.setName("user").setDescription("Siapa yang mau dikasih koin?").setRequired(true))
    .addIntegerOption(o=>o.setName("jumlah").setDescription("Berapa koin mau dikirim?").setRequired(true).setMinValue(1)),

  async execute(interaction) {
    const target  = interaction.options.getUser("user");
    const jumlah  = interaction.options.getInteger("jumlah");
    const uid     = interaction.user.id;

    if (target.id === uid) return interaction.reply({ content:"❌ Donasi ke diri sendiri? 😂", ephemeral:true });
    if (target.bot) return interaction.reply({ content:"❌ Bot nggak bisa menerima koin!", ephemeral:true });

    let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
    if (!econ[uid]) econ[uid] = { coins:0 };
    if ((econ[uid].coins||0) < jumlah) return interaction.reply({ content:`❌ Koin kurang! Punya **${econ[uid].coins||0}**, mau kirim **${jumlah}**.`, ephemeral:true });

    econ[uid].coins -= jumlah;
    if (!econ[target.id]) econ[target.id] = { coins:0 };
    econ[target.id].coins = (econ[target.id].coins||0) + jumlah;
    fs.writeFileSync(DATA,JSON.stringify(econ,null,2));

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("💸 Donasi Berhasil!")
      .setDescription(`<@${uid}> mengirim **${jumlah.toLocaleString()} koin** ke <@${target.id}>!\n\nSisa koin pengirim: **${econ[uid].coins.toLocaleString()} koin**`)
      .setFooter({ text:"Baik banget~ 🥺" })] });
  },
};
