const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");

const FLAGS = [
  { emoji:"🇮🇩", jawaban:["indonesia"] },
  { emoji:"🇺🇸", jawaban:["amerika","america","as","usa","amerika serikat"] },
  { emoji:"🇯🇵", jawaban:["jepang","japan"] },
  { emoji:"🇰🇷", jawaban:["korea","korea selatan","south korea"] },
  { emoji:"🇬🇧", jawaban:["inggris","uk","england","britain","britania"] },
  { emoji:"🇫🇷", jawaban:["prancis","perancis","france"] },
  { emoji:"🇩🇪", jawaban:["jerman","germany"] },
  { emoji:"🇧🇷", jawaban:["brasil","brazil"] },
  { emoji:"🇨🇳", jawaban:["china","cina","tiongkok","cino"] },
  { emoji:"🇦🇺", jawaban:["australia"] },
  { emoji:"🇨🇦", jawaban:["kanada","canada"] },
  { emoji:"🇮🇳", jawaban:["india"] },
  { emoji:"🇸🇦", jawaban:["arab","arab saudi","saudi","saudi arabia"] },
  { emoji:"🇷🇺", jawaban:["rusia","russia"] },
  { emoji:"🇮🇹", jawaban:["italia","italy"] },
  { emoji:"🇲🇾", jawaban:["malaysia"] },
  { emoji:"🇸🇬", jawaban:["singapura","singapore"] },
  { emoji:"🇹🇭", jawaban:["thailand"] },
  { emoji:"🇵🇭", jawaban:["filipina","philippines"] },
  { emoji:"🇻🇳", jawaban:["vietnam"] },
  { emoji:"🇲🇽", jawaban:["meksiko","mexico"] },
  { emoji:"🇦🇷", jawaban:["argentina"] },
  { emoji:"🇿🇦", jawaban:["afsel","afrika selatan","south africa"] },
  { emoji:"🇪🇬", jawaban:["mesir","egypt"] },
  { emoji:"🇹🇷", jawaban:["turki","turkey","turkiye"] },
  { emoji:"🇳🇱", jawaban:["belanda","netherlands","holland"] },
  { emoji:"🇸🇪", jawaban:["swedia","sweden"] },
  { emoji:"🇵🇹", jawaban:["portugal"] },
  { emoji:"🇨🇭", jawaban:["swiss","switzerland","swis"] },
  { emoji:"🇬🇷", jawaban:["yunani","greece","greek"] },
];

const active = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tebakbendera")
    .setDescription("🏳️ Tebak negara dari emoji bendera! 10 ronde, 10 detik per bendera")
    .addSubcommand(s=>s.setName("mulai").setDescription("Mulai game tebak bendera")),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (active.has(cid)) return interaction.reply({ content:"❌ Game sudah aktif!", ephemeral:true });
    active.set(cid, true);

    const pool   = [...FLAGS].sort(()=>Math.random()-0.5).slice(0,10);
    const scores = {};

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🏳️ TEBAK BENDERA DIMULAI!")
      .setDescription("10 soal, 10 detik per bendera. Ketik nama negaranya! Mulai dalam 2 detik...")] });
    await new Promise(r=>setTimeout(r,2000));

    for (let i=0; i<pool.length; i++) {
      const f = pool[i];
      await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0xfee75c)
        .setTitle(`🏳️ Soal ${i+1}/10`).setDescription(`# ${f.emoji}\n\nNegara apa ini? (10 detik)`)] });

      const winner = await new Promise(res => {
        const timer = setTimeout(()=>{ col.stop(); res(null); },10_000);
        const col = interaction.channel.createMessageCollector({ filter:m=>!m.author.bot, time:10_000 });
        col.on("collect", m => {
          if (f.jawaban.some(j=>m.content.toLowerCase().trim().includes(j))) {
            clearTimeout(timer); col.stop(); res(m);
          }
        });
      });

      if (winner) {
        scores[winner.author.id] = (scores[winner.author.id]||0)+1;
        await interaction.channel.send({ content:`✅ <@${winner.author.id}> BENAR! +1 poin` });
      } else {
        await interaction.channel.send({ content:`⏰ Waktu! Itu **${f.jawaban[0].toUpperCase()}** ${f.emoji}` });
      }
      if (i<pool.length-1) await new Promise(r=>setTimeout(r,1500));
    }

    active.delete(cid);
    const sorted = Object.entries(scores).sort(([,a],[,b])=>b-a);
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
    if (sorted[0]) { if(!econ[sorted[0][0]])econ[sorted[0][0]]={coins:0}; econ[sorted[0][0]].coins=(econ[sorted[0][0]].coins||0)+200; }
    fs.writeFileSync(DATA,JSON.stringify(econ,null,2));
    const desc = sorted.length ? sorted.slice(0,5).map(([uid,sc],i)=>`${["🥇","🥈","🥉","4️⃣","5️⃣"][i]} <@${uid}> — ${sc}/10 benar`).join("\n") : "Tidak ada yang menjawab 😅";
    await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏆 Hasil Tebak Bendera!").setDescription(desc+"\n\n🥇 +200 koin")] });
  },
};
