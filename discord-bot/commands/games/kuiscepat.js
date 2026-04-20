const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");
const active = new Map();

const SOAL = [
  { q:"Berapa 17 × 8?",                  a:["136"] },
  { q:"Ibu kota Australia adalah?",       a:["canberra"] },
  { q:"Planet terbesar di tata surya?",   a:["jupiter"] },
  { q:"H2O adalah rumus kimia apa?",      a:["air","water"] },
  { q:"Siapa penemu telepon?",            a:["alexander graham bell","graham bell","bell"] },
  { q:"Berapa 144 ÷ 12?",               a:["12"] },
  { q:"Negara terluas di dunia?",         a:["rusia","russia"] },
  { q:"Warna bendera Singapura?",         a:["merah putih","putih merah"] },
  { q:"Berapa 2^10?",                    a:["1024"] },
  { q:"Presiden pertama Indonesia?",      a:["soekarno","sukarno"] },
  { q:"Lagu kebangsaan Indonesia?",       a:["indonesia raya"] },
  { q:"Planet terdekat dari Matahari?",   a:["merkurius","merkuri","mercury"] },
  { q:"Bahasa resmi Brasil?",             a:["portugis","portugis","portuguese"] },
  { q:"Berapa √169?",                    a:["13"] },
  { q:"Penemu listrik?",                  a:["thomas edison","edison"] },
  { q:"Gunung tertinggi di dunia?",       a:["everest","mount everest"] },
  { q:"Warna pelangi ada berapa?",        a:["7","tujuh"] },
  { q:"Berapa 23 × 4?",                  a:["92"] },
  { q:"Negara dengan penduduk terbanyak?",a:["india"] },
  { q:"Pencipta teori relativitas?",      a:["einstein","albert einstein"] },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kuiscepat")
    .setDescription("🧠 Kuis cepat 5 soal! Siapa paling cepat jawab menang koin")
    .addSubcommand(s=>s.setName("mulai").setDescription("Mulai kuis cepat (5 soal, 15 detik/soal)")),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (active.has(cid)) return interaction.reply({ content:"❌ Kuis sudah aktif di channel ini!", ephemeral:true });
    active.set(cid,true);

    const pool   = [...SOAL].sort(()=>Math.random()-0.5).slice(0,5);
    const scores = {};

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🧠 KUIS CEPAT!")
      .setDescription("5 soal, 15 detik per soal. Siapa paling cepat jawab menang poin!\nMulai dalam 2 detik...")] });
    await new Promise(r=>setTimeout(r,2000));

    for (let i=0;i<pool.length;i++) {
      const soal = pool[i];
      await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0xfee75c)
        .setTitle(`🧠 Soal ${i+1}/5`).setDescription(`**${soal.q}**\n\n⏱️ 15 detik`)] });

      const winner = await new Promise(res=>{
        const t=setTimeout(()=>{col.stop();res(null);},15_000);
        const col=interaction.channel.createMessageCollector({filter:m=>!m.author.bot,time:15_000});
        col.on("collect",m=>{
          if(soal.a.some(a=>m.content.toLowerCase().trim().includes(a))){clearTimeout(t);col.stop();res(m);}
        });
      });

      if (winner) {
        scores[winner.author.id]=(scores[winner.author.id]||0)+1;
        await interaction.channel.send({ content:`✅ <@${winner.author.id}> benar! Jawabannya: **${soal.a[0].toUpperCase()}**` });
      } else {
        await interaction.channel.send({ content:`⏰ Waktu! Jawabannya: **${soal.a[0].toUpperCase()}**` });
      }
      if (i<pool.length-1) await new Promise(r=>setTimeout(r,2000));
    }

    active.delete(cid);
    const sorted = Object.entries(scores).sort(([,a],[,b])=>b-a);
    let econ={}; try{econ=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
    [[sorted[0],120],[sorted[1],70],[sorted[2],40]].forEach(([entry,reward])=>{
      if(!entry)return; const [uid]=entry;
      if(!econ[uid])econ[uid]={coins:0}; econ[uid].coins=(econ[uid].coins||0)+reward;
    });
    fs.writeFileSync(DATA,JSON.stringify(econ,null,2));
    const desc = sorted.length?sorted.slice(0,5).map(([uid,sc],i)=>`${["🥇","🥈","🥉","4️⃣","5️⃣"][i]} <@${uid}> — ${sc}/5 benar`).join("\n"):"Tidak ada yang jawab 😅";
    await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏆 Hasil Kuis Cepat!").setDescription(desc+"\n\n🥇+120 🥈+70 🥉+40 koin")] });
  },
};
