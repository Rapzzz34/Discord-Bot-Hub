const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const active = new Map();
module.exports.active = active;

const PILIHAN = { batu:"🪨 Batu", gunting:"✂️ Gunting", kertas:"📄 Kertas" };
function menang(a, b) {
  if(a===b) return null;
  if((a==="batu"&&b==="gunting")||(a==="gunting"&&b==="kertas")||(a==="kertas"&&b==="batu")) return "p1";
  return "p2";
}

module.exports = {
  active,
  data: new SlashCommandBuilder()
    .setName("suit")
    .setDescription("✂️ Suit (Gunting Batu Kertas) lawan user lain! Taruhan koin")
    .addUserOption(o=>o.setName("lawan").setDescription("User yang diajak suit").setRequired(true))
    .addIntegerOption(o=>o.setName("taruhan").setDescription("Koin yang dipertaruhkan").setMinValue(0).setMaxValue(3000)),

  async handlePilih(interaction, gameId, pilihan) {
    const g = active.get(gameId);
    if(!g) return interaction.reply({content:"❌ Game sudah selesai!",ephemeral:true});
    if(interaction.user.id!==g.p1&&interaction.user.id!==g.p2)
      return interaction.reply({content:"❌ Kamu bukan peserta game ini!",ephemeral:true});

    const slot = interaction.user.id===g.p1?"pilih1":"pilih2";
    if(g[slot]) return interaction.reply({content:"✅ Kamu sudah memilih!",ephemeral:true});
    g[slot]=pilihan;
    await interaction.reply({content:`✅ Kamu memilih **${PILIHAN[pilihan]}** — tunggu lawan!`,ephemeral:true});

    if(g.pilih1&&g.pilih2) {
      active.delete(gameId);
      const hasil = menang(g.pilih1,g.pilih2);
      const pemenang = hasil==="p1"?g.p1:hasil==="p2"?g.p2:null;
      const loser    = hasil==="p1"?g.p2:hasil==="p2"?g.p1:null;
      let desc = `**<@${g.p1}>**: ${PILIHAN[g.pilih1]}\n**<@${g.p2}>**: ${PILIHAN[g.pilih2]}\n\n`;
      if(!pemenang) desc+="🤝 **SERI!**";
      else {
        desc+=`🏆 **<@${pemenang}> MENANG!**`;
        if(g.taruhan>0) {
          let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
          data[pemenang].coins=(data[pemenang].coins||0)+g.taruhan;
          data[loser].coins=Math.max(0,(data[loser].coins||0)-g.taruhan);
          fs.writeFileSync(DATA,JSON.stringify(data,null,2));
          desc+=`\n+**${g.taruhan} koin** dari <@${loser}>`;
        }
      }
      const ch = await interaction.client.channels.fetch(g.channelId).catch(()=>null);
      if(ch) await ch.send({ embeds:[new EmbedBuilder().setColor(pemenang?0x57f287:0xfee75c).setTitle("✂️ HASIL SUIT!").setDescription(desc)] });
    }
  },

  async execute(interaction) {
    const lawan   = interaction.options.getUser("lawan");
    const taruhan = interaction.options.getInteger("taruhan")||0;
    if(lawan.id===interaction.user.id) return interaction.reply({content:"❌ Masa suit sendiri 😂",ephemeral:true});
    if(lawan.bot) return interaction.reply({content:"❌ Bot nggak bisa suit!",ephemeral:true});

    const gameId = `${interaction.user.id}_${Date.now()}`;
    const g = { p1:interaction.user.id, p2:lawan.id, pilih1:null, pilih2:null, taruhan, channelId:interaction.channelId };
    active.set(gameId, g);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`suit_batu_${gameId}`).setLabel("🪨 Batu").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`suit_gunting_${gameId}`).setLabel("✂️ Gunting").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`suit_kertas_${gameId}`).setLabel("📄 Kertas").setStyle(ButtonStyle.Primary),
    );
    await interaction.reply({
      embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("✂️ SUIT!")
        .setDescription(`<@${interaction.user.id}> vs <@${lawan.id}>\n${taruhan?`Taruhan: **${taruhan} koin**\n`:""}\n**Kedua pemain** klik tombol di bawah (hanya kamu yang lihat pilihanmu)!`)],
      components:[row],
    });
    setTimeout(()=>active.delete(gameId), 2*60*1000);
  },
};
