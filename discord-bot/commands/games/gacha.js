const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const GDATA = path.join(__dirname,"../../data/gacha.json");
const EDATA = path.join(__dirname,"../../data/economy.json");

const CARDS = {
  common:    { rarity:"Common ⬜",    color:0x99aab5, cost:0, pct:60, cards:[
    "🐱 Kucing Biasa","🐶 Anjing Biasa","🐟 Ikan Kecil","🐦 Burung Pipit","🍄 Jamur Biasa","🌿 Rumput Hijau","⛏️ Pickaxe Kayu","🗡️ Pedang Kayu","🛡️ Tameng Kecil","🏹 Busur Tua",
  ]},
  rare:      { rarity:"Rare 🟦",      color:0x3498db, cost:0, pct:25, cards:[
    "🦊 Rubah Api","🦋 Kupu-kupu Kristal","🐉 Naga Kecil","⚡ Elemental Petir","🌊 Peri Air","🔥 Spirit Api","🧊 Golem Es","🏔️ Raksasa Gunung","🌙 Prajurit Bulan","☀️ Ksatria Matahari",
  ]},
  epic:      { rarity:"Epic 🟪",      color:0x9b59b6, cost:0, pct:12, cards:[
    "🐲 Naga Legendaris","⚔️ Pedang Jiwa","🔮 Orb Keabadian","👑 Mahkota Emas","🦅 Elang Petir","🌌 Penjaga Galaksi","💎 Golem Berlian","🧙 Archmage Kuno","🎭 Phantom Assassin","🦁 Raja Singa",
  ]},
  legendary: { rarity:"Legendary ⭐", color:0xf1c40f, cost:0, pct:3,  cards:[
    "🌟 Dewa Perang","💫 Phoenix Abadi","🔱 Trisula Poseidon","⚡ Thor si Petir","🌈 Naga Pelangi",
  ]},
};

const PULL1  = 100;
const PULL10 = 900;

function pull() {
  const r = Math.random()*100;
  let rarity = r < 3 ? "legendary" : r < 15 ? "epic" : r < 40 ? "rare" : "common";
  const pool = CARDS[rarity].cards;
  return { rarity, name:pool[Math.floor(Math.random()*pool.length)], ...CARDS[rarity] };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("gacha")
    .setDescription("🎰 Gacha kartu karakter! Common → Rare → Epic → Legendary")
    .addSubcommand(s=>s.setName("tarik1").setDescription(`Tarik 1 kartu (${PULL1} koin)`))
    .addSubcommand(s=>s.setName("tarik10").setDescription(`Tarik 10 kartu sekaligus (${PULL10} koin) — dijamin 1 Rare+`))
    .addSubcommand(s=>s.setName("koleksi").setDescription("Lihat koleksi kartumu")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const uid = interaction.user.id;
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    if (!econ[uid]) econ[uid] = { coins:0 };
    let gcol = {}; try { gcol = JSON.parse(fs.readFileSync(GDATA,"utf8")); } catch {}
    if (!gcol[uid]) gcol[uid] = { common:[], rare:[], epic:[], legendary:[] };

    if (sub === "tarik1") {
      if ((econ[uid].coins||0) < PULL1) return interaction.reply({ content:`❌ Butuh ${PULL1} koin!`, ephemeral:true });
      econ[uid].coins -= PULL1;
      const card = pull();
      if (!gcol[uid][card.rarity]) gcol[uid][card.rarity] = [];
      gcol[uid][card.rarity].push(card.name);
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2)); fs.writeFileSync(GDATA,JSON.stringify(gcol,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(card.color).setTitle(`✨ Gacha Result!`)
        .setDescription(`# ${card.name}\n**${card.rarity}**\n\nSelamat! Kartu masuk koleksimu~ 🎴`)] });
    }

    if (sub === "tarik10") {
      if ((econ[uid].coins||0) < PULL10) return interaction.reply({ content:`❌ Butuh ${PULL10} koin!`, ephemeral:true });
      econ[uid].coins -= PULL10;
      const results = [];
      let hasRarePlus = false;
      for (let i=0;i<10;i++) {
        let card = pull();
        if (i===9 && !hasRarePlus) { // pity
          const r2 = Math.random()*100;
          const rar = r2<3?"legendary":r2<15?"epic":"rare";
          const pool = CARDS[rar].cards;
          card = { rarity:rar, name:pool[Math.floor(Math.random()*pool.length)], ...CARDS[rar] };
        }
        if (card.rarity!=="common") hasRarePlus=true;
        if (!gcol[uid][card.rarity]) gcol[uid][card.rarity] = [];
        gcol[uid][card.rarity].push(card.name);
        results.push(card);
      }
      fs.writeFileSync(EDATA,JSON.stringify(econ,null,2)); fs.writeFileSync(GDATA,JSON.stringify(gcol,null,2));
      const topRarity = results.find(c=>c.rarity==="legendary")||results.find(c=>c.rarity==="epic")||results.find(c=>c.rarity==="rare")||results[0];
      const desc = results.map(c=>`${c.rarity==="legendary"?"⭐":c.rarity==="epic"?"🟪":c.rarity==="rare"?"🟦":"⬜"} ${c.name}`).join("\n");
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(topRarity.color).setTitle("✨ Gacha 10x!")
        .setDescription(desc).setFooter({ text:"Gunakan /gacha koleksi untuk lihat semua kartumu!" })] });
    }

    if (sub === "koleksi") {
      const leg  = (gcol[uid].legendary||[]).length;
      const epic = (gcol[uid].epic||[]).length;
      const rare = (gcol[uid].rare||[]).length;
      const com  = (gcol[uid].common||[]).length;
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xf1c40f).setTitle("🎴 Koleksi Kartumu")
        .addFields(
          { name:"⭐ Legendary", value:`${leg} kartu`, inline:true },
          { name:"🟪 Epic",      value:`${epic} kartu`, inline:true },
          { name:"🟦 Rare",      value:`${rare} kartu`, inline:true },
          { name:"⬜ Common",    value:`${com} kartu`,  inline:true },
          { name:"📦 Total",     value:`${leg+epic+rare+com} kartu`, inline:true },
        ).setDescription(leg>0?`Legendary terbaru: **${gcol[uid].legendary.slice(-1)[0]}**\n`:"")] });
    }
  },
};
