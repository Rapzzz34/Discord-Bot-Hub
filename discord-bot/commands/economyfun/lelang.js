const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require("discord.js");
const fs = require("fs"), path = require("path");
const ADATA = path.join(__dirname,"../../data/auctions.json");
const EDATA = path.join(__dirname,"../../data/economy.json");

function load() { try { return JSON.parse(fs.readFileSync(ADATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(ADATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("lelang")
    .setDescription("🔨 Lelang item! Tawaran tertinggi menang setelah waktu habis")
    .addSubcommand(s=>s.setName("mulai").setDescription("Mulai lelang baru (admin)")
      .addStringOption(o=>o.setName("item").setDescription("Nama item yang dilelang").setRequired(true))
      .addIntegerOption(o=>o.setName("harga_awal").setDescription("Harga awal lelang (koin)").setRequired(true).setMinValue(50))
      .addIntegerOption(o=>o.setName("durasi").setDescription("Durasi menit (5-60)").setMinValue(5).setMaxValue(60)))
    .addSubcommand(s=>s.setName("tawar").setDescription("Ajukan penawaran")
      .addIntegerOption(o=>o.setName("tawar").setDescription("Jumlah tawaranmu (koin)").setRequired(true).setMinValue(1)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat lelang aktif")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const gid  = interaction.guild.id;
    const uid  = interaction.user.id;
    const data = load();
    let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}

    if (sub === "mulai") {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild))
        return interaction.reply({ content:"❌ Butuh permission Manage Guild!", ephemeral:true });
      if (data[gid]?.aktif) return interaction.reply({ content:"❌ Sudah ada lelang aktif! Tunggu selesai dulu.", ephemeral:true });
      const item    = interaction.options.getString("item");
      const awal    = interaction.options.getInteger("harga_awal");
      const durasi  = (interaction.options.getInteger("durasi")||10)*60*1000;
      const selesai = Date.now()+durasi;
      data[gid]     = { aktif:true, item, hargaAwal:awal, tawarTertinggi:awal, penawar:null, selesai, channelId:interaction.channelId };
      save(data);

      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🔨 LELANG DIMULAI!")
        .setDescription(`Item: **${item}**\n💰 Harga awal: **${awal} koin**\n⏰ Selesai: <t:${Math.floor(selesai/1000)}:R>\n\nTawar dengan \`/lelang tawar <jumlah>\`!`)] });

      setTimeout(async()=>{
        const d = load();
        if (!d[gid]?.aktif) return;
        const pemenang = d[gid].penawar;
        const harga    = d[gid].tawarTertinggi;
        if (pemenang) {
          let e={}; try{e=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
          if(!e[pemenang])e[pemenang]={coins:0};
          e[pemenang].coins=Math.max(0,(e[pemenang].coins||0)-harga);
          fs.writeFileSync(EDATA,JSON.stringify(e,null,2));
          const ch = interaction.guild.channels.cache.get(d[gid].channelId);
          if(ch) await ch.send({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🔨 LELANG SELESAI!")
            .setDescription(`🏆 **Pemenang: <@${pemenang}>**\n📦 Item: **${d[gid].item}**\n💰 Harga: **${harga} koin**\n\nSelamat! ${harga} koin sudah dipotong.`)] });
        } else {
          const ch = interaction.guild.channels.cache.get(d[gid].channelId);
          if(ch) await ch.send({ content:`🔨 Lelang **${d[gid].item}** selesai tanpa penawar.` });
        }
        delete d[gid]; save(d);
      }, durasi);
    }

    else if (sub === "tawar") {
      if (!data[gid]?.aktif) return interaction.reply({ content:"❌ Tidak ada lelang aktif!", ephemeral:true });
      const tawar = interaction.options.getInteger("tawar");
      if (tawar <= data[gid].tawarTertinggi) return interaction.reply({ content:`❌ Tawar harus lebih dari **${data[gid].tawarTertinggi} koin**!`, ephemeral:true });
      if (!econ[uid]) econ[uid]={coins:0};
      if ((econ[uid].coins||0)<tawar) return interaction.reply({ content:`❌ Koin kurang! Punya ${econ[uid].coins||0}.`, ephemeral:true });
      data[gid].tawarTertinggi = tawar; data[gid].penawar = uid;
      save(data);
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("💰 Tawaran Masuk!")
        .setDescription(`<@${uid}> menawar **${tawar} koin** untuk **${data[gid].item}**!\n\n⏰ Berakhir: <t:${Math.floor(data[gid].selesai/1000)}:R>`)] });
    }

    else if (sub === "lihat") {
      if (!data[gid]?.aktif) return interaction.reply({ content:"❌ Tidak ada lelang aktif saat ini!", ephemeral:true });
      const d = data[gid];
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🔨 Lelang Aktif")
        .addFields(
          { name:"📦 Item",             value:d.item,                                              inline:true },
          { name:"💰 Tawaran Tertinggi",value:`**${d.tawarTertinggi} koin**`,                    inline:true },
          { name:"👤 Penawar",          value:d.penawar?`<@${d.penawar}>`:"Belum ada",            inline:true },
          { name:"⏰ Selesai",          value:`<t:${Math.floor(d.selesai/1000)}:R>`,              inline:true },
        )] });
    }
  },
};
