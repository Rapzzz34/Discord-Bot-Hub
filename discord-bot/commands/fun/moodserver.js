const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");

const activeMoods = new Map(); // channelId → true

const MOODS = [
  { e: "😄", l: "Senang"   },
  { e: "😎", l: "Keren"    },
  { e: "😴", l: "Ngantuk"  },
  { e: "😤", l: "Kesel"    },
  { e: "🥺", l: "Sedih"    },
  { e: "🤩", l: "Excited"  },
  { e: "😂", l: "Ketawa"   },
  { e: "🤔", l: "Bingung"  },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("moodserver")
    .setDescription("🌈 [Admin] Mulai vote mood server — dikirim ke channel vote khusus")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addChannelOption(o =>
      o.setName("channel")
        .setDescription("Channel tujuan vote (opsional — pakai channel yang sudah diset jika kosong)")
        .setRequired(false)
    )
    .addIntegerOption(o =>
      o.setName("durasi")
        .setDescription("Durasi vote dalam menit (default 10, max 60)")
        .setMinValue(1).setMaxValue(60)
        .setRequired(false)
    ),

  async execute(interaction) {
    const guildId = interaction.guild.id;
    const cfg     = loadConfig(guildId);

    // Tentukan channel tujuan
    const targetChannel =
      interaction.options.getChannel("channel") ||
      (cfg.moodVoteChannelId
        ? interaction.guild.channels.cache.get(cfg.moodVoteChannelId)
        : null);

    if (!targetChannel) {
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(0xed4245)
          .setTitle("❌ Channel Vote Belum Diset!")
          .setDescription(
            "Belum ada channel vote yang dikonfigurasi.\n\n" +
            "**Cara pakai:**\n" +
            "> `/moodserver channel:#nama-channel` — langsung pilih channel\n" +
            "> `/setvotechannel channel:#nama-channel` — set permanen\n\n" +
            "Setelah set permanen, cukup ketik `/moodserver` saja."
          )],
        ephemeral: true,
      });
    }

    // Cek kalau sudah ada poll aktif di channel tujuan
    if (activeMoods.has(targetChannel.id)) {
      return interaction.reply({
        content: `❌ Sudah ada poll mood aktif di ${targetChannel}! Tunggu selesai dulu.`,
        ephemeral: true,
      });
    }

    // Simpan channel ke config jika dipilih manual
    if (interaction.options.getChannel("channel")) {
      saveConfig(guildId, { moodVoteChannelId: targetChannel.id });
    }

    const durasi   = interaction.options.getInteger("durasi") || 10;
    const durasiMs = durasi * 60 * 1000;
    const votes    = Object.fromEntries(MOODS.map(m => [m.e, new Set()]));

    const getEmbed = (selesai = false) => {
      const totalVote = Object.values(votes).reduce((s, v) => s + v.size, 0);
      const lines     = MOODS.map(m => {
        const n    = votes[m.e].size;
        const pct  = totalVote > 0 ? Math.round((n / totalVote) * 100) : 0;
        const bar  = "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));
        return `${m.e} **${m.l}** ${bar} **${n}** vote (${pct}%)`;
      });

      return new EmbedBuilder()
        .setColor(selesai ? 0xf39c12 : 0x5865f2)
        .setTitle(selesai ? "🌈 Hasil Mood Server Hari Ini!" : "🌈 Vote Mood Server Hari Ini!")
        .setDescription(
          (selesai ? "" : `Hari ini kamu ngerasa gimana? Pilih mood-mu!\n\n`) +
          lines.join("\n") +
          (selesai ? "" : `\n\n⏱️ Vote ditutup dalam **${durasi} menit**`)
        )
        .setFooter({ text: selesai ? `Total ${totalVote} vote` : `Klik tombol untuk vote — 1 orang 1 suara` })
        .setTimestamp();
    };

    const rows = [
      new ActionRowBuilder().addComponents(
        MOODS.slice(0, 4).map(m =>
          new ButtonBuilder()
            .setCustomId(`ms_${m.e}`)
            .setLabel(`${m.e} ${m.l}`)
            .setStyle(ButtonStyle.Secondary)
        )
      ),
      new ActionRowBuilder().addComponents(
        MOODS.slice(4).map(m =>
          new ButtonBuilder()
            .setCustomId(`ms_${m.e}`)
            .setLabel(`${m.e} ${m.l}`)
            .setStyle(ButtonStyle.Secondary)
        )
      ),
    ];

    // Kirim ke channel vote
    const msg = await targetChannel.send({ embeds: [getEmbed()], components: rows });
    activeMoods.set(targetChannel.id, true);

    // Konfirmasi ke admin (hanya admin yang lihat)
    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("✅ Poll Mood Dikirim!")
        .setDescription(`Poll mood berhasil dikirim ke ${targetChannel}\nDurasi: **${durasi} menit**`)],
      ephemeral: true,
    });

    // Kumpulin vote
    const col = msg.createMessageComponentCollector({ time: durasiMs });

    col.on("collect", async btn => {
      const e = btn.customId.replace("ms_", "");
      MOODS.forEach(m => votes[m.e].delete(btn.user.id));
      votes[e].add(btn.user.id);
      await btn.update({ embeds: [getEmbed()], components: rows });
    });

    col.on("end", async () => {
      activeMoods.delete(targetChannel.id);

      const totalVote = Object.values(votes).reduce((s, v) => s + v.size, 0);
      const winner    = Object.entries(votes).sort(([, a], [, b]) => b.size - a.size)[0];
      const moodWin   = MOODS.find(m => m.e === winner[0]);

      const resultEmbed = new EmbedBuilder()
        .setColor(0xf39c12)
        .setTitle("🏆 Hasil Vote Mood Server!")
        .setDescription(
          MOODS.map(m => {
            const n   = votes[m.e].size;
            const pct = totalVote > 0 ? Math.round((n / totalVote) * 100) : 0;
            const bar = "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));
            return `${m.e} **${m.l}** ${bar} **${n}** (${pct}%)${m.e === winner[0] ? " 🏆" : ""}`;
          }).join("\n") +
          `\n\n**Mood server hari ini: ${moodWin?.e} ${moodWin?.l}!**\nTotal ${totalVote} member ikut vote.`
        )
        .setFooter({ text: "Vote mood selesai" })
        .setTimestamp();

      await msg.edit({ embeds: [resultEmbed], components: [] });
    });
  },
};
