const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const BOSSES = [
  { nama:"🐉 Naga Api Merah",   hp:500, atk:[30,80],  reward:{ min:150,max:350 } },
  { nama:"🧟 Raja Zombie",       hp:300, atk:[20,50],  reward:{ min:80,max:200 } },
  { nama:"🦂 Kalajengking Raksasa",hp:200, atk:[15,40], reward:{ min:60,max:150 } },
  { nama:"🧙‍♂️ Penyihir Gelap",  hp:400, atk:[25,70],  reward:{ min:100,max:280 } },
  { nama:"🐺 Serigala Iblis",    hp:250, atk:[18,45],  reward:{ min:70,max:180 } },
];

const active = new Map(); // guildId -> game
module.exports.active = active;

module.exports = {
  active,
  data: new SlashCommandBuilder()
    .setName("dungeon")
    .setDescription("⚔️ Raid dungeon bareng! Lawan boss dan bagi koin")
    .addSubcommand(s => s.setName("mulai").setDescription("Mulai raid dungeon baru"))
    .addSubcommand(s => s.setName("status").setDescription("Lihat status dungeon aktif")),

  async handleJoin(interaction, gameId) {
    const g = active.get(interaction.guild.id);
    if (!g || g.id !== gameId) return interaction.reply({ content:"❌ Dungeon sudah selesai!", ephemeral:true });
    if (g.started) return interaction.reply({ content:"❌ Raid sudah dimulai!", ephemeral:true });
    if (g.party.find(p => p.id === interaction.user.id)) return interaction.reply({ content:"✅ Kamu sudah bergabung!", ephemeral:true });
    g.party.push({ id:interaction.user.id, username:interaction.user.username, dmg:0 });
    await interaction.reply({ content:`⚔️ **${interaction.user.username}** bergabung ke party! (${g.party.length} orang)`, ephemeral:false });
  },

  async handleMulaiRaid(interaction, gameId) {
    const g = active.get(interaction.guild.id);
    if (!g || g.id !== gameId) return interaction.reply({ content:"❌ Dungeon tidak ditemukan!", ephemeral:true });
    if (g.leader !== interaction.user.id) return interaction.reply({ content:"❌ Hanya leader yang bisa mulai!", ephemeral:true });
    if (g.party.length < 1) return interaction.reply({ content:"❌ Butuh minimal 1 anggota party!", ephemeral:true });
    g.started = true;

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`dg_serang_${gameId}`).setLabel("⚔️ SERANG!").setStyle(ButtonStyle.Danger),
    );
    await interaction.update({ embeds:[buildEmbed(g)], components:[row] });
  },

  async handleSerang(interaction, gameId) {
    const g = active.get(interaction.guild.id);
    if (!g || g.id !== gameId || !g.started) return interaction.reply({ content:"❌ Raid sudah berakhir!", ephemeral:true });
    if (!g.party.find(p => p.id === interaction.user.id)) return interaction.reply({ content:"❌ Kamu bukan anggota party ini!", ephemeral:true });

    const cd = g.attackCD?.get(interaction.user.id) || 0;
    if (Date.now() - cd < 5000) return interaction.reply({ content:"⏱️ Terlalu cepat! Tunggu 5 detik.", ephemeral:true });
    if (!g.attackCD) g.attackCD = new Map();
    g.attackCD.set(interaction.user.id, Date.now());

    const dmg = Math.floor(Math.random() * 40) + 10;
    g.bossHp -= dmg;
    const member = g.party.find(p => p.id === interaction.user.id);
    if (member) member.dmg += dmg;

    await interaction.reply({ content:`⚔️ **${interaction.user.username}** menyerang dan memberikan **${dmg} damage**! Boss HP: ${Math.max(0,g.bossHp)}/${g.boss.hp}`, ephemeral:false });

    if (g.bossHp <= 0) {
      active.delete(interaction.guild.id);
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
      const perOrang = Math.floor((g.boss.reward.min + Math.random()*(g.boss.reward.max-g.boss.reward.min)) / g.party.length);
      for (const p of g.party) {
        if (!econ[p.id]) econ[p.id] = { coins:0 };
        econ[p.id].coins = (econ[p.id].coins||0) + perOrang;
      }
      fs.writeFileSync(DATA, JSON.stringify(econ,null,2));

      const topDmg = [...g.party].sort((a,b) => b.dmg-a.dmg)[0];
      const desc = g.party.map(p => `<@${p.id}> — **${p.dmg} dmg** → +${perOrang} koin`).join("\n");
      return interaction.followUp({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏆 BOSS DIKALAHKAN!")
        .setDescription(`${g.boss.nama} telah dikalahkan!\n\n${desc}\n\n🥇 Top DPS: **${topDmg.username}** (${topDmg.dmg} dmg)`)
        .setFooter({ text:`Total hadiah dibagi rata: ${perOrang} koin/orang` })] });
    }

    // Boss balas serang (random ke salah satu member)
    if (Math.random() < 0.3) {
      const bossDmg = Math.floor(Math.random()*(g.boss.atk[1]-g.boss.atk[0]))+g.boss.atk[0];
      const target  = g.party[Math.floor(Math.random()*g.party.length)];
      await interaction.followUp({ content:`💥 ${g.boss.nama} menyerang **${target.username}** dan memberikan **${bossDmg} damage**! (Tapi kamu punya nyawa tak terbatas~ Terus serang!)`, ephemeral:false });
    }

    try { await interaction.message.edit({ embeds:[buildEmbed(g)], components:[new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`dg_serang_${gameId}`).setLabel("⚔️ SERANG!").setStyle(ButtonStyle.Danger),
    )] }); } catch {}
  },

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const gid = interaction.guild.id;

    if (sub === "mulai") {
      if (active.has(gid)) return interaction.reply({ content:"❌ Sudah ada dungeon aktif! Selesaikan dulu.", ephemeral:true });
      const boss   = BOSSES[Math.floor(Math.random()*BOSSES.length)];
      const gameId = `${gid}_${Date.now()}`;
      const g = { id:gameId, guildId:gid, boss, bossHp:boss.hp, party:[{ id:interaction.user.id, username:interaction.user.username, dmg:0 }], leader:interaction.user.id, started:false };
      active.set(gid, g);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`dg_join_${gameId}`).setLabel("⚔️ Bergabung!").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`dg_mulai_${gameId}`).setLabel("🚀 Mulai Raid!").setStyle(ButtonStyle.Success),
      );
      return interaction.reply({ embeds:[buildEmbed(g, true)], components:[row] });
    }

    if (sub === "status") {
      const g = active.get(gid);
      if (!g) return interaction.reply({ content:"❌ Tidak ada dungeon aktif!", ephemeral:true });
      return interaction.reply({ embeds:[buildEmbed(g)], ephemeral:true });
    }
  },
};

function buildEmbed(g, lobby=false) {
  const hpPct  = Math.max(0, Math.floor(g.bossHp/g.boss.hp*10));
  const hpBar  = "🔴".repeat(hpPct) + "⬛".repeat(10-hpPct);
  return new EmbedBuilder().setColor(0xed4245).setTitle(`⚔️ DUNGEON RAID — ${g.boss.nama}`)
    .setDescription(lobby?"**Party sedang terbentuk!** Klik ⚔️ Bergabung untuk ikut raid!\n\nLeader bisa klik **Mulai Raid** kalau semua sudah siap.":
      "**RAID DIMULAI!** Serang boss sebanyak mungkin! (cooldown 5 detik/orang)")
    .addFields(
      { name:`Boss HP: ${Math.max(0,g.bossHp)}/${g.boss.hp}`, value:hpBar, inline:false },
      { name:"👥 Party",  value:g.party.map(p=>`<@${p.id}>`).join(", ")||"_kosong_", inline:true },
      { name:"🎁 Reward", value:`${g.boss.reward.min}–${g.boss.reward.max} koin`, inline:true },
    );
}
