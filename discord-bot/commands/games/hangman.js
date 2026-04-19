const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const KATA = [
  "kucing","anjing","kelinci","harimau","jerapah","gajah","monyet","burung","ikan","ular",
  "sekolah","kampus","perpustakaan","kantin","lapangan","gedung","kelas","ruangan","taman","pasar",
  "makanan","minuman","masakan","restoran","warung","kopi","bakso","sate","rendang","nasi",
  "musik","lagu","gitar","drum","piano","konser","album","artis","penyanyi","band",
  "komputer","laptop","keyboard","monitor","printer","speaker","handphone","kamera","televisi","remote",
  "berlayar","melompat","berlari","berenang","menari","bernyanyi","membaca","menulis","memasak","bermain",
  "indonesia","jakarta","surabaya","bandung","medan","bali","jogja","semarang","malang","palembang",
];

// Gambar gantungan
const GAMBAR = [
  "```\n   \n   \n   \n   \n===```",
  "```\n |\n |\n |\n |\n===```",
  "```\n_|\n |\n |\n |\n===```",
  "```\n_|\nO|\n |\n |\n===```",
  "```\n_|\nO|\n/|\n |\n===```",
  "```\n_|\nO|\n/|\\\n |\n===```",
  "```\n_|\nO|\n/|\\\n/ \n===```",
  "```\n_|\nO|\n/|\\\n/ \\\n===```",
];

// aktif: { kata, tebakan, salah, userId, salahHuruf }
const activeGames = new Map(); // channelId -> game
module.exports.activeGames = activeGames;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("hangman")
    .setDescription("🎯 Game tebak kata! Ketik huruf di chat untuk menebak.")
    .addStringOption(o => o.setName("huruf").setDescription("Tebak satu huruf (kosongkan untuk mulai game baru)")),

  async execute(interaction) {
    const cid   = interaction.channelId;
    const huruf = interaction.options.getString("huruf")?.toLowerCase().trim();

    // Mulai game baru
    if (!huruf) {
      if (activeGames.has(cid))
        return interaction.reply({ content: "❌ Ada game hangman yang lagi jalan di channel ini! Tebak dulu.", ephemeral: true });

      const kata = KATA[Math.floor(Math.random() * KATA.length)];
      const game = { kata, tebakan: new Set(), salah: 0, salahHuruf: [], userId: interaction.user.id };
      activeGames.set(cid, game);
      return interaction.reply({ embeds: [buildEmbed(game, "🎯 Game Hangman dimulai! Tebak kata dengan `/hangman huruf:<huruf>`")] });
    }

    // Tebak huruf
    const game = activeGames.get(cid);
    if (!game) return interaction.reply({ content: "❌ Belum ada game! Mulai dengan `/hangman`", ephemeral: true });

    if (!/^[a-z]$/.test(huruf))
      return interaction.reply({ content: "❌ Masukkan satu huruf aja ya!", ephemeral: true });
    if (game.tebakan.has(huruf))
      return interaction.reply({ content: `❌ Huruf **${huruf.toUpperCase()}** udah pernah ditebak!`, ephemeral: true });

    game.tebakan.add(huruf);
    if (!game.kata.includes(huruf)) {
      game.salah++;
      game.salahHuruf.push(huruf.toUpperCase());
    }

    const selesai = [...game.kata].every(h => game.tebakan.has(h));
    const mati    = game.salah >= 7;

    if (selesai || mati) {
      activeGames.delete(cid);
      const desc = selesai
        ? `🎉 YEAY! Kata-nya adalah **${game.kata.toUpperCase()}**! ${interaction.user} berhasil!`
        : `💀 Game over! Kata yang benar: **${game.kata.toUpperCase()}**`;
      return interaction.reply({ embeds: [buildEmbed(game, desc, selesai ? 0x57f287 : 0xed4245)] });
    }

    return interaction.reply({ embeds: [buildEmbed(game, `${interaction.user} menebak **${huruf.toUpperCase()}**!`)] });
  },
};

function buildEmbed(game, desc, color = 0x5865f2) {
  const tampil  = [...game.kata].map(h => game.tebakan.has(h) ? h.toUpperCase() : "\_").join(" ");
  return new EmbedBuilder()
    .setColor(color)
    .setTitle("🎯 Hangman")
    .setDescription(`${GAMBAR[game.salah]}\n\n**${tampil}**\n\n${desc}`)
    .addFields(
      { name: "❌ Salah", value: game.salahHuruf.join(", ") || "_–_", inline: true },
      { name: "💀 Nyawa",  value: `${7 - game.salah}/7`, inline: true },
    );
}
