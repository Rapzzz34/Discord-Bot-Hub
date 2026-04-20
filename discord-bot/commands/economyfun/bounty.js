const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const BDATA = path.join(__dirname,"../../data/bounties.json");
const EDATA = path.join(__dirname,"../../data/economy.json");

function load() { try { return JSON.parse(fs.readFileSync(BDATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(BDATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bounty")
    .setDescription("💀 Pasang bounty (hadiah) di kepala seseorang!")
    .addSubcommand(s=>s.setName("pasang").setDescription("Pasang bounty ke user lain")
      .addUserOption(o=>o.setName("target").setDescription("Siapa yang mau di-bounty?").setRequired(true))
      .addIntegerOption(o=>o.setName("hadiah").setDescription("Hadiah bounty (koin)").setRequired(true).setMinValue(50)))
    .addSubcommand(s=>s.setName("klaim").setDescription("Klaim bounty seseorang (ada peluang gagal!)")
      .addUserOption(o=>o.setName("target").setDescription("Target yang mau diklaim bountynya").setRequired(true)))
    .addSubcommand(s=>s.setName("lihat").setDescription("Lihat semua bounty aktif")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const uid = interaction.user.id;
    const gid = interaction.guild.id;
    const data = load();
    if (!data[gid]) data[gid] = {};
    let econ={}; try{econ=JSON.parse(fs.readFileSync(EDATA,"utf8"));}catch{}
    if(!econ[uid])econ[uid]={coins:0};

    if (sub === "pasang") {
      const target = interaction.options.getUser("target");
      const hadiah = interaction.options.getInteger("hadiah");
      if (target.id===uid) return interaction.reply({ content:"❌ Masa pasang bounty ke diri sendiri!", ephemeral:true });
      if ((econ[uid].coins||0)<hadiah) return interaction.reply({ content:`❌ Koin kurang! Punya **${econ[uid].coins||0}**, butuh **${hadiah}**.`, ephemeral:true });
      if (!data[gid][target.id]) data[gid][target.id] = { hadiah:0, pasangOleh:[] };
      data[gid][target.id].hadiah += hadiah;
      data[gid][target.id].pasangOleh.push({ uid, hadiah });
      econ[uid].coins -= hadiah;
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("💀 BOUNTY DIPASANG!")
        .setDescription(`<@${uid}> pasang bounty **${hadiah} koin** di kepala <@${target.id}>!\n\n💰 Total bounty ${target.username}: **${data[gid][target.id].hadiah} koin**\n\nSiapa berani klaim?`)] });
    }

    else if (sub === "klaim") {
      const target = interaction.options.getUser("target");
      const bounty = data[gid][target.id];
      if (!bounty||!bounty.hadiah) return interaction.reply({ content:`❌ ${target.username} tidak punya bounty!`, ephemeral:true });
      if (target.id===uid) return interaction.reply({ content:"❌ Tidak bisa klaim bounty diri sendiri!", ephemeral:true });
      // 55% chance berhasil
      const berhasil = Math.random() < 0.55;
      if (berhasil) {
        econ[uid].coins=(econ[uid].coins||0)+bounty.hadiah;
        delete data[gid][target.id];
        save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
        return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("💀 BOUNTY DIKLAIM!")
          .setDescription(`<@${uid}> berhasil mengklaim bounty <@${target.id}>!\n💰 Dapat **${bounty.hadiah} koin**! 🎉`)] });
      } else {
        return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("💀 GAGAL!")
          .setDescription(`<@${uid}> gagal mengklaim bounty <@${target.id}>... Kabur selamat! 😅\n\nCoba lagi, bounty masih ada!`)] });
      }
    }

    else if (sub === "lihat") {
      const bounties = Object.entries(data[gid]);
      if (!bounties.length) return interaction.reply({ content:"✅ Tidak ada bounty aktif di server ini!", ephemeral:true });
      const sorted = bounties.sort(([,a],[,b])=>b.hadiah-a.hadiah);
      const desc = sorted.slice(0,10).map(([tid,b],i)=>`${i+1}. 💀 <@${tid}> — **${b.hadiah.toLocaleString()} koin**`).join("\n");
      await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("💀 Daftar Bounty Aktif").setDescription(desc)
        .setFooter({ text:"Klaim dengan /bounty klaim @user — ada 55% peluang berhasil!" })] });
    }
  },
};
