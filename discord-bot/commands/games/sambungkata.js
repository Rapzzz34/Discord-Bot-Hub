const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sambungkata")
    .setDescription("🔤 Game sambung kata! Kata berikut harus diawali huruf terakhir kata sebelumnya")
    .addSubcommand(s => s.setName("mulai").setDescription("Mulai game sambung kata di channel ini")),

  async execute(interaction) {
    const gid = interaction.guild.id;
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content:"❌ Game sudah aktif di channel ini!", ephemeral:true });

    const starters = ["MAKAN","BUKU","SAPI","IKAN","NASI","DURIAN","NAMA","ANGIN","NANAS"];
    const kata = starters[Math.floor(Math.random()*starters.length)];

    const game = { guildId:gid, kata, used:new Set([kata]), currentPlayer:null, scores:{}, started:true };
    activeGames.set(cid, game);

    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🔤 SAMBUNG KATA DIMULAI!")
      .setDescription(`Kata pertama: **${kata}**\n\nSiapapun bisa balas! Ketik kata yang diawali huruf **${kata.slice(-1).toUpperCase()}**\n\n⏱️ 30 detik per kata\n❌ Kata yang sudah dipakai = gugur`) ] });

    const col = interaction.channel.createMessageCollector({ filter:m=>!m.author.bot, time:5*60*1000 });
    let timeout = null;

    const resetTimeout = () => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(async () => {
        col.stop("timeout");
        activeGames.delete(cid);
        const top = Object.entries(game.scores).sort(([,a],[,b])=>b-a)[0];
        await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("⏰ Waktu Habis!")
          .setDescription(top ? `Pemenang: <@${top[0]}> dengan **${top[1]} poin**!` : "Tidak ada yang jawab...")] });
      }, 30_000);
    };
    resetTimeout();

    col.on("collect", async msg => {
      const word = msg.content.toUpperCase().trim().replace(/\s+/g,"");
      if (word.length < 2 || !/^[A-Z]+$/.test(word)) return;
      const g = activeGames.get(cid);
      if (!g) return;
      if (word[0] !== g.kata.slice(-1).toUpperCase()) return;
      if (g.used.has(word)) { await msg.reply("❌ Kata itu sudah dipakai!"); return; }
      g.used.add(word);
      g.kata = word;
      g.scores[msg.author.id] = (g.scores[msg.author.id]||0) + 1;
      await msg.react("✅");
      await msg.reply(`✅ **${word}** — Benar! Lanjutkan dengan huruf **${word.slice(-1).toUpperCase()}**`);
      resetTimeout();
    });

    col.on("end", async (_,reason) => {
      if (timeout) clearTimeout(timeout);
      activeGames.delete(cid);
      if (reason==="timeout") return;
      const scores = Object.entries(game.scores).sort(([,a],[,b])=>b-a);
      if (!scores.length) return;
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
      scores.forEach(([uid],i) => {
        if (!econ[uid]) econ[uid] = { coins:0 };
        const reward = [100,60,30][i]||0;
        if (reward) econ[uid].coins = (econ[uid].coins||0) + reward;
      });
      fs.writeFileSync(DATA,JSON.stringify(econ,null,2));
      const desc = scores.slice(0,5).map(([uid,sc],i)=>`${["🥇","🥈","🥉","4️⃣","5️⃣"][i]} <@${uid}> — ${sc} kata`).join("\n");
      await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏆 Sambung Kata Selesai!").setDescription(desc)] });
    });
  },
};
