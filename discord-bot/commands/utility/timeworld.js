const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const ZONES = {
  "🇮🇩 Jakarta (WIB)":    "Asia/Jakarta",
  "🇮🇩 Makassar (WITA)": "Asia/Makassar",
  "🇮🇩 Jayapura (WIT)":  "Asia/Jayapura",
  "🇸🇬 Singapura":        "Asia/Singapore",
  "🇯🇵 Tokyo":            "Asia/Tokyo",
  "🇰🇷 Seoul":            "Asia/Seoul",
  "🇨🇳 Beijing":          "Asia/Shanghai",
  "🇦🇺 Sydney":           "Australia/Sydney",
  "🇬🇧 London":           "Europe/London",
  "🇫🇷 Paris":            "Europe/Paris",
  "🇸🇦 Riyadh":           "Asia/Riyadh",
  "🇺🇸 New York":         "America/New_York",
  "🇺🇸 Los Angeles":      "America/Los_Angeles",
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("timeworld")
    .setDescription("🌍 Lihat jam sekarang di berbagai kota dunia!"),

  async execute(interaction) {
    const now  = new Date();
    const desc = Object.entries(ZONES).map(([nama,tz]) => {
      const t = now.toLocaleTimeString("id-ID",{ timeZone:tz, hour:"2-digit", minute:"2-digit" });
      const d = now.toLocaleDateString("id-ID",{ timeZone:tz, weekday:"short", day:"numeric", month:"short" });
      return `${nama}: **${t}** (${d})`;
    }).join("\n");
    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🌍 Jam di Seluruh Dunia")
      .setDescription(desc).setFooter({ text:`Waktu saat ini: ${now.toISOString()}` })] });
  },
};
