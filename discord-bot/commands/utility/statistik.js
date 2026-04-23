const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const EDATA = path.join(__dirname, "../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("statistik")
    .setDescription("📊 Lihat statistik lengkap server, member, dan role!")
    .addStringOption(o => o.setName("tipe").setDescription("Statistik apa?")
      .addChoices(
        { name: "🏠 Server",        value: "server" },
        { name: "👤 Profil Kamu",   value: "profil" },
        { name: "👥 Member Detail", value: "member" },
        { name: "🏷️ Role",          value: "role"   },
      )),

  async execute(interaction) {
    const tipe  = interaction.options.getString("tipe") || "server";
    const guild = interaction.guild;

    // ── SERVER ────────────────────────────────────────────────────────────────
    if (tipe === "server") {
      await guild.members.fetch();
      const members   = guild.memberCount;
      const channels  = guild.channels.cache.size;
      const roles     = guild.roles.cache.size - 1; // kurangi @everyone
      const bots      = guild.members.cache.filter(m => m.user.bot).size;
      const humans    = members - bots;
      const online    = guild.members.cache.filter(m =>
        ["online","dnd","idle"].includes(m.presence?.status)).size;
      const created   = guild.createdAt;
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA, "utf8")); } catch {}
      const players    = Object.keys(econ).filter(k => !k.includes("anni_")).length;
      const totalCoins = Object.values(econ).filter(d => d?.coins).reduce((a, d) => a + (d.coins || 0), 0);

      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`📊 Statistik Server — ${guild.name}`)
        .setThumbnail(guild.iconURL())
        .addFields(
          { name: "👥 Total Member",  value: `**${members}**`,                      inline: true },
          { name: "🙋 Manusia",       value: `**${humans}**`,                       inline: true },
          { name: "🤖 Bot",           value: `**${bots}**`,                         inline: true },
          { name: "🟢 Online Skrg",   value: `**${online || "—"}**`,               inline: true },
          { name: "💬 Channel",       value: `**${channels}**`,                     inline: true },
          { name: "🏷️ Roles",         value: `**${roles}**`,                        inline: true },
          { name: "📅 Server Dibuat", value: `<t:${Math.floor(created.getTime()/1000)}:D>`, inline: true },
          { name: "🎮 Player Bot",    value: `**${players}** orang`,                inline: true },
          { name: "💰 Koin Beredar",  value: `**${totalCoins.toLocaleString()}**`, inline: true },
        )
      ] });
    }

    // ── PROFIL ────────────────────────────────────────────────────────────────
    if (tipe === "profil") {
      const uid = interaction.user.id;
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA, "utf8")); } catch {}
      const d    = econ[uid] || {};
      const join = interaction.member.joinedAt;
      return interaction.reply({ embeds: [new EmbedBuilder()
        .setColor(0x9b59b6)
        .setTitle(`📊 Statistikmu — ${interaction.user.username}`)
        .setThumbnail(interaction.user.displayAvatarURL())
        .setDescription(d.bio ? `*"${d.bio}"*` : "")
        .addFields(
          { name: "⭐ Level",        value: `**${d.level || 1}**`,                      inline: true },
          { name: "✨ XP",           value: `**${(d.xp || 0).toLocaleString()}**`,      inline: true },
          { name: "💰 Koin",         value: `**${(d.coins || 0).toLocaleString()}**`,   inline: true },
          { name: "👍 Rep",          value: `**${d.rep || 0}**`,                        inline: true },
          { name: "🏅 Kelas",        value: `**${d.class || "Belum ada"}**`,            inline: true },
          { name: "📅 Join Server",  value: `<t:${Math.floor((join?.getTime() || Date.now()) / 1000)}:D>`, inline: true },
        )
      ] });
    }

    // ── MEMBER DETAIL ─────────────────────────────────────────────────────────
    if (tipe === "member") {
      await interaction.deferReply();
      await guild.members.fetch();

      const allMembers = guild.members.cache;
      const humans     = allMembers.filter(m => !m.user.bot);
      const bots       = allMembers.filter(m => m.user.bot);
      const online     = allMembers.filter(m => m.presence?.status === "online");
      const idle       = allMembers.filter(m => m.presence?.status === "idle");
      const dnd        = allMembers.filter(m => m.presence?.status === "dnd");
      const offline    = humans.size - online.size - idle.size - dnd.size;

      // Member terbaru (join paling akhir)
      const newest = [...humans.values()]
        .sort((a, b) => (b.joinedTimestamp || 0) - (a.joinedTimestamp || 0))
        .slice(0, 5)
        .map(m => `<@${m.id}> — <t:${Math.floor((m.joinedTimestamp || 0) / 1000)}:R>`)
        .join("\n");

      // Top member berdasarkan XP
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA, "utf8")); } catch {}
      const topXP = [...humans.values()]
        .map(m => ({ m, xp: econ[m.id]?.xp || 0 }))
        .sort((a, b) => b.xp - a.xp)
        .slice(0, 5)
        .map((e, i) => {
          const medal = ["🥇","🥈","🥉","4️⃣","5️⃣"][i];
          return `${medal} <@${e.m.id}> — **${e.xp.toLocaleString()} XP**`;
        }).join("\n");

      // Distribusi level
      const levelDist = {};
      [...humans.values()].forEach(m => {
        const lvl = econ[m.id]?.level || 1;
        const bracket = lvl <= 5 ? "Lv 1–5" : lvl <= 10 ? "Lv 6–10" : lvl <= 20 ? "Lv 11–20" : "Lv 21+";
        levelDist[bracket] = (levelDist[bracket] || 0) + 1;
      });
      const distStr = Object.entries(levelDist)
        .sort((a, b) => ["Lv 1–5","Lv 6–10","Lv 11–20","Lv 21+"].indexOf(a[0]) - ["Lv 1–5","Lv 6–10","Lv 11–20","Lv 21+"].indexOf(b[0]))
        .map(([k, v]) => `**${k}**: ${v} orang`).join(" · ");

      const bar = (n, total) => {
        const pct = total > 0 ? Math.round((n / total) * 10) : 0;
        return "█".repeat(pct) + "░".repeat(10 - pct);
      };

      const embed = new EmbedBuilder()
        .setColor(0x3498db)
        .setTitle(`👥 Statistik Member — ${guild.name}`)
        .setThumbnail(guild.iconURL())
        .addFields(
          { name: "📊 Ringkasan", value:
            `👥 Total: **${allMembers.size}** (🙋 ${humans.size} manusia · 🤖 ${bots.size} bot)`, inline: false },
          { name: "🟢 Status Sekarang", value:
            `\`${bar(online.size, humans.size)}\` 🟢 Online **${online.size}**\n` +
            `\`${bar(idle.size,   humans.size)}\` 🌙 Idle **${idle.size}**\n` +
            `\`${bar(dnd.size,    humans.size)}\` 🔴 Busy **${dnd.size}**\n` +
            `\`${bar(offline,     humans.size)}\` ⚫ Offline **${offline}**`, inline: false },
          { name: "📅 Member Terbaru", value: newest || "—", inline: false },
          { name: "🏆 Top 5 XP", value: topXP || "Belum ada data", inline: false },
          { name: "📈 Distribusi Level", value: distStr || "—", inline: false },
        )
        .setTimestamp()
        .setFooter({ text: "Data diperbarui saat command dijalankan" });

      return interaction.editReply({ embeds: [embed] });
    }

    // ── ROLE ──────────────────────────────────────────────────────────────────
    if (tipe === "role") {
      await interaction.deferReply();
      await guild.members.fetch();

      const roles = guild.roles.cache
        .filter(r => r.id !== guild.id) // hapus @everyone
        .sort((a, b) => b.position - a.position); // urut dari tertinggi

      if (!roles.size)
        return interaction.editReply({ content: "❌ Tidak ada role di server ini!" });

      // Bagi jadi chunk 15 role per field
      const roleList = [...roles.values()];
      const chunks   = [];
      for (let i = 0; i < roleList.length; i += 15) chunks.push(roleList.slice(i, i + 15));

      const embed = new EmbedBuilder()
        .setColor(0xe67e22)
        .setTitle(`🏷️ Statistik Role — ${guild.name}`)
        .setDescription(`Total **${roles.size}** role di server ini`)
        .setTimestamp();

      chunks.slice(0, 3).forEach((chunk, idx) => { // max 3 field (45 role)
        const lines = chunk.map(r => {
          const count = r.members.size;
          const bar   = count > 0
            ? "█".repeat(Math.min(Math.round((count / guild.memberCount) * 8), 8))
            : "░";
          return `${r} \`${bar}\` **${count}**`;
        }).join("\n");
        embed.addFields({ name: idx === 0 ? "Role & Jumlah Member" : "​", value: lines, inline: false });
      });

      if (roleList.length > 45)
        embed.setFooter({ text: `Menampilkan 45 dari ${roleList.length} role` });
      else
        embed.setFooter({ text: `${roleList.length} role total` });

      // Statistik ringkasan
      const mostPopular = roleList.sort((a, b) => b.members.size - a.members.size)[0];
      const roleNoMember = roleList.filter(r => r.members.size === 0).length;
      embed.addFields({
        name: "📊 Ringkasan",
        value: `🏆 Role terpopuler: ${mostPopular} (**${mostPopular.members.size}** member)\n🕳️ Role kosong (0 member): **${roleNoMember}**`,
        inline: false,
      });

      return interaction.editReply({ embeds: [embed] });
    }
  },
};
