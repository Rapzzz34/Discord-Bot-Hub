const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const SIMBOL = ["🍒","🍋","🍊","🍇","⭐","💎","7️⃣"];
const BAYAR  = { "💎💎💎":1000,"7️⃣7️⃣7️⃣":777,"⭐⭐⭐":300,"🍇🍇🍇":150,"🍊🍊🍊":80,"🍋🍋🍋":50,"🍒🍒🍒":30 };

module.exports = {
  data: new SlashCommandBuilder()
    .setName("slot")
    .setDescription("🎰 Putar mesin slot! Taruhan koin kamu")
    .addIntegerOption(o => o.setName("taruhan").setDescription("Jumlah koin yang dipertaruhkan").setRequired(true).setMinValue(10).setMaxValue(5000)),

  async execute(interaction) {
    const taruhan = interaction.options.getInteger("taruhan");
    let data = {}; try { data = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
    const uid = interaction.user.id;
    if (!data[uid]) data[uid] = { coins:0 };
    if ((data[uid].coins||0) < taruhan)
      return interaction.reply({ content:`❌ Koin kamu cuma **${data[uid].coins||0}**, nggak cukup buat taruhan **${taruhan}**!`, ephemeral:true });

    const gulungan = [0,1,2].map(() => SIMBOL[Math.floor(Math.random()*SIMBOL.length)]);
    const key      = gulungan.join("");
    const menang   = BAYAR[key] || 0;
    const net      = menang > 0 ? taruhan * (BAYAR[key]-1) : -taruhan;

    data[uid].coins = (data[uid].coins||0) + net;
    if (data[uid].coins < 0) data[uid].coins = 0;
    fs.writeFileSync(DATA, JSON.stringify(data,null,2));

    const spin = `╔══╦══╦══╗\n║ ${gulungan[0]} ║ ${gulungan[1]} ║ ${gulungan[2]} ║\n╚══╩══╩══╝`;
    const embed = new EmbedBuilder()
      .setColor(menang ? 0x57f287 : 0xed4245)
      .setTitle("🎰 MESIN SLOT")
      .setDescription(spin)
      .addFields(
        { name:"Taruhan", value:`${taruhan} koin`, inline:true },
        { name:"Hasil",   value: menang ? `+${taruhan*(BAYAR[key]-1)} koin 🎉` : `-${taruhan} koin 😢`, inline:true },
        { name:"Saldo",   value:`${data[uid].coins.toLocaleString()} koin`, inline:true },
      )
      .setFooter({ text: menang ? `JACKPOT ${key}! Bayaran ${BAYAR[key]}x!` : "Coba lagi! Mungkin kali ini hoki~" });
    await interaction.reply({ embeds:[embed] });
  },
};
