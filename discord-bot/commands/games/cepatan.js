const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");

const KATA = ["SEMANGAT","DISCORD","BOTNYA","NGEBUT","KOMPUTER","KEYBOARD","KECEPATAN","GAMING","JAGOAN","CEPAT","KILLER","MONSTER","PRESTASI","JUARA","CHAMPION"];
const active = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("cepatan")
    .setDescription("⚡ Siapa yang paling cepat ketik kata yang bot kasih?")
    .addSubcommand(s => s.setName("mulai").setDescription("Mulai game cepat-cepatan (5 ronde)")),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (active.has(cid)) return interaction.reply({ content:"❌ Game sudah aktif di channel ini!", ephemeral:true });
    active.set(cid, true);

    const scores = {};
    const rounds = 5;

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("⚡ CEPAT-CEPATAN!")
      .setDescription(`Game ${rounds} ronde! Bot kasih kata, siapa paling cepat ketik PERSIS menang ronde itu.\n\n⏱️ Mulai dalam 3 detik...`)] });

    await new Promise(r=>setTimeout(r,3000));

    for (let r=1;r<=rounds;r++) {
      const kata = KATA[Math.floor(Math.random()*KATA.length)];
      const msg  = await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0xfee75c)
        .setTitle(`⚡ Ronde ${r}/${rounds}`)
        .setDescription(`Ketik kata ini secepat mungkin:\n\n# ${kata}`)] });

      const winner = await new Promise(res => {
        const timer = setTimeout(()=>{ col.stop(); res(null); }, 12_000);
        const col = interaction.channel.createMessageCollector({ filter:m=>!m.author.bot, time:12_000 });
        col.on("collect", m => {
          if (m.content.trim().toUpperCase() === kata) { clearTimeout(timer); col.stop(); res(m); }
        });
      });

      if (winner) {
        scores[winner.author.id] = (scores[winner.author.id]||0) + 1;
        await interaction.channel.send({ content:`🏆 <@${winner.author.id}> paling cepat! (+1 poin) | Skor: ${Object.entries(scores).map(([u,s])=>`<@${u}>:${s}`).join(" | ")}` });
      } else {
        await interaction.channel.send({ content:`⏰ Tidak ada yang berhasil ronde ini!` });
      }
      if (r<rounds) await new Promise(r2=>setTimeout(r2,2500));
    }

    active.delete(cid);
    const sorted = Object.entries(scores).sort(([,a],[,b])=>b-a);
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
    if (sorted[0]) { if(!econ[sorted[0][0]])econ[sorted[0][0]]={coins:0}; econ[sorted[0][0]].coins=(econ[sorted[0][0]].coins||0)+150; }
    if (sorted[1]) { if(!econ[sorted[1][0]])econ[sorted[1][0]]={coins:0}; econ[sorted[1][0]].coins=(econ[sorted[1][0]].coins||0)+80; }
    fs.writeFileSync(DATA,JSON.stringify(econ,null,2));

    const desc = sorted.length ? sorted.slice(0,5).map(([uid,sc],i)=>`${["🥇","🥈","🥉","4️⃣","5️⃣"][i]} <@${uid}> — ${sc} ronde`).join("\n") : "Tidak ada pemenang 😅";
    await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("⚡ Hasil Cepat-Cepatan!").setDescription(desc+"\n\n🥇 +150 koin | 🥈 +80 koin")] });
  },
};
