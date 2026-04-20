const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const { loadConfig, saveConfig } = require("../../utils/config");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tokorole")
    .setDescription("🏪 Toko Role — beli role Discord beneran pakai koin!")
    .addSubcommand(s => s.setName("tambah").setDescription("Tambah role ke toko (admin)")
      .addRoleOption(o => o.setName("role").setDescription("Role yang dijual").setRequired(true))
      .addIntegerOption(o => o.setName("harga").setDescription("Harga koin").setRequired(true).setMinValue(1)))
    .addSubcommand(s => s.setName("hapus").setDescription("Hapus role dari toko (admin)")
      .addRoleOption(o => o.setName("role").setDescription("Role yang dihapus").setRequired(true)))
    .addSubcommand(s => s.setName("lihat").setDescription("Lihat semua role yang dijual"))
    .addSubcommand(s => s.setName("beli").setDescription("Beli role dari toko")
      .addRoleOption(o => o.setName("role").setDescription("Role yang mau dibeli").setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig(interaction.guild.id);
    if (!cfg.roleShop) cfg.roleShop = {};

    if (sub === "tambah") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles))
        return interaction.reply({ content:"❌ Butuh permission Manage Roles!", ephemeral:true });
      const role  = interaction.options.getRole("role");
      const harga = interaction.options.getInteger("harga");
      cfg.roleShop[role.id] = { nama:role.name, harga };
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287)
        .setDescription(`✅ Role **${role.name}** ditambahkan ke toko dengan harga **${harga} koin**!`)], ephemeral:true });
    }

    if (sub === "hapus") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles))
        return interaction.reply({ content:"❌ Butuh permission Manage Roles!", ephemeral:true });
      const role = interaction.options.getRole("role");
      delete cfg.roleShop[role.id];
      saveConfig(interaction.guild.id, cfg);
      return interaction.reply({ content:`✅ Role **${role.name}** dihapus dari toko!`, ephemeral:true });
    }

    if (sub === "lihat") {
      const items = Object.entries(cfg.roleShop);
      if (!items.length) return interaction.reply({ content:"❌ Toko role masih kosong! Admin bisa tambah dengan `/tokorole tambah`", ephemeral:true });
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
      const koin = econ[interaction.user.id]?.coins || 0;
      const desc = items.map(([rid,item]) => {
        const punya = interaction.member.roles.cache.has(rid);
        const bisa  = koin >= item.harga && !punya;
        return `${punya?"✅":bisa?"💰":"❌"} <@&${rid}> — **${item.harga} koin**${punya?" *(sudah punya)*":""}`;
      }).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🏪 Toko Role")
        .setDescription(desc)
        .addFields({ name:"💰 Koin kamu", value:`${koin.toLocaleString()}`, inline:true })
        .setFooter({ text:"Beli dengan /tokorole beli @role" })] });
    }

    if (sub === "beli") {
      const role   = interaction.options.getRole("role");
      const item   = cfg.roleShop[role.id];
      if (!item) return interaction.reply({ content:`❌ Role ${role.name} tidak ada di toko!`, ephemeral:true });
      if (interaction.member.roles.cache.has(role.id)) return interaction.reply({ content:"❌ Kamu sudah punya role ini!", ephemeral:true });
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
      const uid = interaction.user.id;
      if (!econ[uid]) econ[uid] = { coins:0 };
      if ((econ[uid].coins||0) < item.harga) return interaction.reply({ content:`❌ Koin kurang! Punya **${econ[uid].coins||0}**, butuh **${item.harga}**.`, ephemeral:true });
      econ[uid].coins -= item.harga;
      fs.writeFileSync(DATA, JSON.stringify(econ,null,2));
      await interaction.member.roles.add(role).catch(() => {});
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🎉 Role Dibeli!")
        .setDescription(`Kamu mendapatkan role <@&${role.id}>!\n💰 Sisa koin: **${econ[uid].coins.toLocaleString()}**`)] });
    }
  },
};
