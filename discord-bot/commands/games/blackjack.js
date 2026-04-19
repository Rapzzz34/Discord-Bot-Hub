const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const SUITS = ["♠️","♥️","♦️","♣️"];
const VALS  = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const active = new Map();
module.exports.active = active;

function deck() {
  const d = [];
  for (const s of SUITS) for (const v of VALS) d.push({ s, v });
  for (let i=d.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [d[i],d[j]]=[d[j],d[i]]; }
  return d;
}
function val(card) { if(card.v==="A") return 11; if(["J","Q","K"].includes(card.v)) return 10; return parseInt(card.v); }
function total(hand) {
  let t = hand.reduce((a,c)=>a+val(c),0), aces = hand.filter(c=>c.v==="A").length;
  while(t>21&&aces--) t-=10; return t;
}
function fmt(hand) { return hand.map(c=>`${c.v}${c.s}`).join(" "); }
function buildEmbed(g, status, color) {
  return new EmbedBuilder().setColor(color||0x5865f2).setTitle("🃏 BLACKJACK")
    .addFields(
      { name:`Kartu Dealer ${status==="bermain"?"(tersembunyi)":""}`, value: status==="bermain" ? `${g.dealer[0].v}${g.dealer[0].s} + 🂠` : `${fmt(g.dealer)} = **${total(g.dealer)}**`, inline:false },
      { name:`Kartu Kamu`, value:`${fmt(g.hand)} = **${total(g.hand)}**`, inline:false },
      { name:"Taruhan", value:`${g.taruhan} koin`, inline:true },
    );
}
function buttons(gameId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`bj_hit_${gameId}`).setLabel("🃏 Ambil Kartu (Hit)").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`bj_stand_${gameId}`).setLabel("✋ Stop (Stand)").setStyle(ButtonStyle.Secondary),
  );
}

module.exports = {
  active,
  data: new SlashCommandBuilder()
    .setName("blackjack")
    .setDescription("🃏 Main Blackjack lawan dealer! Dekat 21 = menang")
    .addIntegerOption(o => o.setName("taruhan").setDescription("Jumlah koin taruhan").setRequired(true).setMinValue(10).setMaxValue(5000)),

  async handleHit(interaction, gameId) {
    const g = active.get(gameId);
    if (!g || g.userId !== interaction.user.id)
      return interaction.reply({ content:"❌ Bukan game kamu!", ephemeral:true });
    g.hand.push(g.deck.pop());
    const t = total(g.hand);
    if (t > 21) {
      active.delete(gameId);
      let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
      data[g.userId].coins = Math.max(0,(data[g.userId].coins||0)-g.taruhan);
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.update({ embeds:[buildEmbed(g,"selesai",0xed4245).setDescription(`💥 **BUST!** Total ${t}, melebihi 21!\n\n-**${g.taruhan} koin**`)], components:[] });
    }
    return interaction.update({ embeds:[buildEmbed(g,"bermain")], components:[buttons(gameId)] });
  },

  async handleStand(interaction, gameId) {
    const g = active.get(gameId);
    if (!g || g.userId !== interaction.user.id)
      return interaction.reply({ content:"❌ Bukan game kamu!", ephemeral:true });
    active.delete(gameId);
    while(total(g.dealer)<17) g.dealer.push(g.deck.pop());
    const pt=total(g.hand), dt=total(g.dealer);
    let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
    let hasil, warna, delta;
    if(dt>21||pt>dt){ hasil="🎉 MENANG!"; warna=0x57f287; delta=g.taruhan; data[g.userId].coins=(data[g.userId].coins||0)+delta; }
    else if(pt===dt){ hasil="🤝 SERI!"; warna=0xfee75c; delta=0; }
    else{ hasil="💀 KALAH!"; warna=0xed4245; delta=-g.taruhan; data[g.userId].coins=Math.max(0,(data[g.userId].coins||0)-g.taruhan); }
    fs.writeFileSync(DATA,JSON.stringify(data,null,2));
    return interaction.update({ embeds:[buildEmbed(g,"selesai",warna).setDescription(`**${hasil}**\nKamu: ${pt} | Dealer: ${dt}\n${delta>0?`+${delta}`:delta} koin`)], components:[] });
  },

  async execute(interaction) {
    const taruhan = interaction.options.getInteger("taruhan");
    let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
    const uid = interaction.user.id;
    if (!data[uid]) data[uid]={coins:0};
    if((data[uid].coins||0)<taruhan)
      return interaction.reply({content:`❌ Koin nggak cukup! Punya **${data[uid].coins||0}**, butuh **${taruhan}**.`,ephemeral:true});

    const gameId = `${uid}_${Date.now()}`;
    const d      = deck();
    const hand   = [d.pop(),d.pop()];
    const dealer = [d.pop(),d.pop()];
    const g      = { userId:uid, hand, dealer, deck:d, taruhan };
    active.set(gameId, g);

    if(total(hand)===21) {
      active.delete(gameId);
      const bonus = Math.floor(taruhan*1.5);
      data[uid].coins = (data[uid].coins||0)+bonus;
      fs.writeFileSync(DATA,JSON.stringify(data,null,2));
      return interaction.reply({ embeds:[buildEmbed(g,"selesai",0x57f287).setDescription(`🃏 **BLACKJACK!** Dapat 1.5x taruhan!\n+**${bonus} koin**`)] });
    }

    await interaction.reply({ embeds:[buildEmbed(g,"bermain")], components:[buttons(gameId)] });
    setTimeout(()=>{ if(active.has(gameId)){ active.delete(gameId); } }, 5*60*1000);
  },
};
