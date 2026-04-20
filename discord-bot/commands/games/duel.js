const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");

const pending = new Map();
module.exports.pending = pending;

module.exports = {
  pending,
  data: new SlashCommandBuilder()
    .setName("duel")
    .setDescription("⚔️ Tantang 1v1 duel! Taruhan koin, siapa menang ambil semua")
    .addUserOption(o=>o.setName("lawan").setDescription("Siapa yang mau ditantang?").setRequired(true))
    .addIntegerOption(o=>o.setName("taruhan").setDescription("Jumlah koin taruhan").setRequired(true).setMinValue(50)),

  async handleAcc(interaction, duelId) {
    const d = pending.get(duelId);
    if (!d) return interaction.reply({ content:"❌ Duel sudah kadaluarsa!", ephemeral:true });
    if (interaction.user.id !== d.targetId) return interaction.reply({ content:"❌ Bukan duel kamu!", ephemeral:true });
    pending.delete(duelId);

    let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
    if (!econ[d.targetId]) econ[d.targetId] = { coins:0 };
    if ((econ[d.targetId].coins||0) < d.taruhan)
      return interaction.update({ content:`❌ <@${d.targetId}> koin tidak cukup! Duel batal.`, components:[] });

    // Duel: random + sedikit bonus berdasarkan XP
    const r1 = Math.random() * 100;
    const r2 = Math.random() * 100;
    const w = r1 >= r2 ? d.userId : d.targetId;
    const l = w === d.userId ? d.targetId : d.userId;

    econ[w].coins = (econ[w].coins||0) + d.taruhan;
    econ[l].coins = Math.max(0, (econ[l].coins||0) - d.taruhan);
    fs.writeFileSync(DATA,JSON.stringify(econ,null,2));

    const embed = new EmbedBuilder().setColor(0xfee75c).setTitle("⚔️ HASIL DUEL!")
      .setDescription(`🎲 <@${d.userId}> vs <@${d.targetId}>\n\n🏆 **Pemenang: <@${w}>**\n💰 Menang **${d.taruhan} koin**!\n\nSisa koin pemenang: **${econ[w].coins.toLocaleString()}**`);
    await interaction.update({ embeds:[embed], components:[] });
  },

  async handleTolak(interaction, duelId) {
    if (!pending.has(duelId)) return interaction.reply({ content:"❌ Expired!", ephemeral:true });
    pending.delete(duelId);
    await interaction.update({ embeds:[new EmbedBuilder().setColor(0xed4245).setDescription("❌ Duel ditolak!")], components:[] });
  },

  async execute(interaction) {
    const target  = interaction.options.getUser("lawan");
    const taruhan = interaction.options.getInteger("taruhan");
    const uid     = interaction.user.id;

    if (target.id === uid) return interaction.reply({ content:"❌ Masa duel diri sendiri!", ephemeral:true });
    if (target.bot) return interaction.reply({ content:"❌ Bot nggak bisa diduel!", ephemeral:true });

    let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
    if (!econ[uid]) econ[uid] = { coins:0 };
    if ((econ[uid].coins||0) < taruhan) return interaction.reply({ content:`❌ Koin kamu kurang! Punya **${econ[uid].coins||0}**, butuh **${taruhan}**.`, ephemeral:true });

    const duelId = `duel_${uid}_${Date.now()}`;
    pending.set(duelId, { userId:uid, targetId:target.id, taruhan });
    setTimeout(()=>pending.delete(duelId), 60_000);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`duel_acc_${duelId}`).setLabel("⚔️ Terima Duel!").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`duel_tolak_${duelId}`).setLabel("🏳️ Tolak").setStyle(ButtonStyle.Secondary),
    );
    await interaction.reply({ content:`${target}`, embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("⚔️ TANTANGAN DUEL!")
      .setDescription(`<@${uid}> menantang **${target.username}** duel!\n💰 Taruhan: **${taruhan} koin**\n\n${target.username}, berani duel?`)], components:[row] });
  },
};
