const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { getConfig, saveConfig } = require("../../utils/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reaksi")
    .setDescription("🎭 Kelola Reaction Roles — member ambil role lewat reaksi emoji")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand(s =>
      s.setName("buat").setDescription("Buat pesan reaction role baru")
        .addStringOption(o => o.setName("judul").setDescription("Judul pesan").setRequired(true))
        .addStringOption(o => o.setName("deskripsi").setDescription("Deskripsi pesan"))
    )
    .addSubcommand(s =>
      s.setName("tambah").setDescription("Tambah emoji + role ke pesan tertentu")
        .addStringOption(o => o.setName("message_id").setDescription("ID pesan reaction role").setRequired(true))
        .addStringOption(o => o.setName("emoji").setDescription("Emoji yang dipakai").setRequired(true))
        .addRoleOption(o => o.setName("role").setDescription("Role yang didapat").setRequired(true))
    )
    .addSubcommand(s => s.setName("list").setDescription("Lihat semua reaction role aktif")),

  async execute(interaction) {
    const sub    = interaction.options.getSubcommand();
    const config = getConfig(interaction.guild.id);
    if (!config.reactionRoles) config.reactionRoles = {};

    if (sub === "buat") {
      const judul  = interaction.options.getString("judul");
      const desc   = interaction.options.getString("deskripsi") || "React di bawah untuk mengambil role!";

      const msg = await interaction.channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle(`🎭 ${judul}`)
            .setDescription(desc + "\n\n_(Daftar emoji & role akan muncul di sini)_")
            .setFooter({ text: "React emoji di bawah untuk mendapat role!" }),
        ],
      });

      config.reactionRoles[msg.id] = { channelId: interaction.channelId, pairs: [] };
      saveConfig(interaction.guild.id, config);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("✅ Pesan Dibuat!")
            .setDescription(`Pesan reaction role sudah dibuat!\n\nID pesan: \`${msg.id}\`\n\nSekarang tambah emoji+role dengan:\n\`/reaksi tambah message_id:${msg.id} emoji:🎮 role:@GamerRole\``),
        ],
        ephemeral: true,
      });
    }

    if (sub === "tambah") {
      const msgId = interaction.options.getString("message_id");
      const emoji = interaction.options.getString("emoji");
      const role  = interaction.options.getRole("role");

      if (!config.reactionRoles[msgId])
        return interaction.reply({ content: "❌ ID pesan tidak ditemukan!", ephemeral: true });

      config.reactionRoles[msgId].pairs.push({ emoji, roleId: role.id });

      // Update pesan
      try {
        const ch  = await interaction.guild.channels.fetch(config.reactionRoles[msgId].channelId);
        const msg = await ch.messages.fetch(msgId);
        await msg.react(emoji);

        const pairs    = config.reactionRoles[msgId].pairs;
        const pairList = pairs.map(p => `${p.emoji} → <@&${p.roleId}>`).join("\n");
        const embed    = msg.embeds[0];
        const newDesc  = embed.description.replace(/\n_\(.*\)_$/, "") + `\n\n${pairList}`;
        await msg.edit({
          embeds: [EmbedBuilder.from(embed).setDescription(newDesc)],
        });
      } catch (e) { console.error("reaksi tambah:", e.message); }

      saveConfig(interaction.guild.id, config);
      return interaction.reply({
        embeds: [new EmbedBuilder().setColor(0x57f287).setTitle("✅ Ditambahkan!").setDescription(`${emoji} → <@&${role.id}> sudah aktif!`)],
        ephemeral: true,
      });
    }

    if (sub === "list") {
      const entries = Object.entries(config.reactionRoles || {});
      if (entries.length === 0)
        return interaction.reply({ content: "❌ Belum ada reaction role!", ephemeral: true });

      const rows = entries.map(([id, data]) =>
        `**Pesan ID:** \`${id}\`\n${data.pairs.map(p => `  ${p.emoji} → <@&${p.roleId}>`).join("\n") || "  _(kosong)_"}`
      );
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865f2)
            .setTitle("🎭 Daftar Reaction Roles")
            .setDescription(rows.join("\n\n")),
        ],
        ephemeral: true,
      });
    }
  },
};
