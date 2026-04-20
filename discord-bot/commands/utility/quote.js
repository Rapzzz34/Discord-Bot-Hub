const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs   = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "../../data/quotes.json");
function load() { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return []; } }
function save(d) { fs.writeFileSync(FILE, JSON.stringify(d, null, 2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("quote")
    .setDescription("💬 Simpan & tampilkan quote seru!")
    .addSubcommand(s =>
      s.setName("tambah").setDescription("Tambah quote baru")
        .addStringOption(o => o.setName("teks").setDescription("Isi quotenya").setRequired(true))
        .addStringOption(o => o.setName("oleh").setDescription("Siapa yang ngomong ini?"))
    )
    .addSubcommand(s => s.setName("random").setDescription("Tampilkan quote acak"))
    .addSubcommand(s => s.setName("list").setDescription("Lihat semua quote (5 terbaru)")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === "tambah") {
      const teks = interaction.options.getString("teks");
      const oleh = interaction.options.getString("oleh") || interaction.user.username;
      const quotes = load();
      quotes.push({ teks, oleh, by: interaction.user.username, id: Date.now() });
      save(quotes);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("💬 Quote Disimpan!")
            .setDescription(`_"${teks}"_\n\n— **${oleh}**`)
            .setFooter({ text: `Ditambah oleh ${interaction.user.username} • #${quotes.length}` }),
        ],
      });
    }

    if (sub === "random") {
      const quotes = load();
      if (quotes.length === 0) return interaction.reply({ content: "❌ Belum ada quote! Tambah dulu pakai `/quote tambah`.", ephemeral: true });
      const q = quotes[Math.floor(Math.random() * quotes.length)];
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle("💬 Quote Acak")
            .setDescription(`_"${q.teks}"_\n\n— **${q.oleh}**`)
            .setFooter({ text: `Ditambah oleh ${q.by}` }),
        ],
      });
    }

    if (sub === "list") {
      const quotes = load();
      if (quotes.length === 0) return interaction.reply({ content: "❌ Belum ada quote!", ephemeral: true });
      const recent = quotes.slice(-5).reverse();
      const rows   = recent.map((q, i) => `**${i + 1}.** _"${q.teks}"_ — ${q.oleh}`);
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle(`💬 Quote Terbaru (${quotes.length} total)`)
            .setDescription(rows.join("\n\n")),
        ],
      });
    }
  },
};
