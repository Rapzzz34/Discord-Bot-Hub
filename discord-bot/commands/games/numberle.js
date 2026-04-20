const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");
const active = new Map();

function generate() {
  const digits = [1,2,3,4,5,6,7,8,9,0].sort(()=>Math.random()-0.5).slice(0,4);
  return digits.join("");
}
function check(secret, guess) {
  let bulls=0,cows=0;
  for (let i=0;i<4;i++) {
    if (guess[i]===secret[i]) bulls++;
    else if (secret.includes(guess[i])) cows++;
  }
  return { bulls, cows };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("numberle")
    .setDescription("🔢 Tebak angka 4 digit! Bulls = posisi benar, Cows = angka ada tapi salah posisi")
    .addSubcommand(s=>s.setName("mulai").setDescription("Mulai game numberle solo (7 percobaan)")),

  async execute(interaction) {
    const uid = interaction.user.id;
    const cid = `${interaction.channelId}_${uid}`;
    if (active.has(cid)) return interaction.reply({ content:"❌ Kamu sudah punya game aktif!", ephemeral:true });

    const secret = generate();
    const game   = { secret, attempts:[], startedAt:Date.now() };
    active.set(cid, game);

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🔢 NUMBERLE!")
      .setDescription(`Tebak angka **4 digit** (tanpa angka berulang)!\n\n🐂 **Bull** = angka & posisi benar\n🐄 **Cow** = angka benar, posisi salah\n\nKamu punya **7 percobaan**! Ketik 4 angkamu di chat!`)], ephemeral:false });

    const col = interaction.channel.createMessageCollector({ filter:m=>m.author.id===uid&&!m.author.bot, time:5*60*1000 });
    col.on("collect", async msg => {
      const g = active.get(cid);
      if (!g) return col.stop();
      const guess = msg.content.trim();
      if (!/^\d{4}$/.test(guess)||new Set(guess).size!==4) { await msg.reply("❌ Masukkan 4 angka berbeda (contoh: 1234)"); return; }
      const { bulls,cows } = check(g.secret, guess);
      g.attempts.push({ guess,bulls,cows });
      const histori = g.attempts.map((a,i)=>`${i+1}. \`${a.guess}\` — 🐂${a.bulls} 🐄${a.cows}`).join("\n");
      if (bulls===4) {
        active.delete(cid);
        col.stop();
        let econ={}; try{econ=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
        if(!econ[uid])econ[uid]={coins:0};
        const bonus = Math.max(50, 200-(g.attempts.length-1)*25);
        econ[uid].coins=(econ[uid].coins||0)+bonus;
        fs.writeFileSync(DATA,JSON.stringify(econ,null,2));
        return msg.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🎉 BENAR!")
          .setDescription(`Angkanya adalah **${g.secret}**!\nKamu berhasil dalam **${g.attempts.length} percobaan**!\n\n${histori}\n\n💰 Bonus: **+${bonus} koin**!`)] });
      }
      if (g.attempts.length>=7) {
        active.delete(cid); col.stop();
        return msg.reply({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("❌ Habis!")
          .setDescription(`Angka rahasianya adalah **${g.secret}**\n\n${histori}`)] });
      }
      await msg.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c)
        .setDescription(`🐂 Bull: **${bulls}** | 🐄 Cow: **${cows}**\n\n${histori}\n\nSisa: **${7-g.attempts.length} percobaan**`)] });
    });
    col.on("end",()=>active.delete(cid));
  },
};
