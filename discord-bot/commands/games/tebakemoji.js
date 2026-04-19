const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { addCoins } = require("../../utils/economy");

const SOAL = [
  { emoji:"🦁👑🏰", jawaban:["lion king","raja singa"], hadiah:80 },
  { emoji:"🕷️🕸️🦸", jawaban:["spiderman","spider man"], hadiah:60 },
  { emoji:"🧊❄️👸", jawaban:["frozen","frozen 1"], hadiah:60 },
  { emoji:"🧙‍♂️💍🌋", jawaban:["lord of the rings","lotr"], hadiah:100 },
  { emoji:"🦈🏄🎵", jawaban:["baby shark"], hadiah:40 },
  { emoji:"🚀🌌⭐🍿", jawaban:["star wars"], hadiah:70 },
  { emoji:"🦸‍♂️🔨⚡", jawaban:["thor"], hadiah:60 },
  { emoji:"🤖🚗🔄", jawaban:["transformers"], hadiah:70 },
  { emoji:"🧟🧠🔫", jawaban:["zombie","walking dead"], hadiah:80 },
  { emoji:"🧑‍🎤🎸🤘😮‍💨", jawaban:["bohemian rhapsody"], hadiah:100 },
  { emoji:"🐠🔍🌊", jawaban:["finding nemo","finding dory"], hadiah:50 },
  { emoji:"🏎️💨🏁", jawaban:["fast furious","fast and furious","f&f"], hadiah:60 },
  { emoji:"👻🏚️😱", jawaban:["haunted","hantu","horror"], hadiah:50 },
  { emoji:"🦸‍♀️🌟💫", jawaban:["wonder woman"], hadiah:70 },
  { emoji:"🐉🔥🧝", jawaban:["dragon","eragon","how to train your dragon"], hadiah:80 },
  { emoji:"🎸🎤🎵🎶🔥", jawaban:["rockstar","rock star"], hadiah:70 },
  { emoji:"🍕🤌👨‍🍳🇮🇹", jawaban:["italy","italia","pizza"], hadiah:50 },
  { emoji:"🐒🍌🌴🏝️", jawaban:["tarzan","jungle book"], hadiah:70 },
  { emoji:"🏠🏚️🧙‍♀️🍬", jawaban:["hansel gretel","witch"], hadiah:80 },
  { emoji:"🤡🎈🤡", jawaban:["it","pennywise"], hadiah:90 },
];

const active = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tebakemoji")
    .setDescription("🤔 Tebak film/lagu dari emoji! 30 detik, jawab di chat"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (active.has(cid)) return interaction.reply({ content:"❌ Ada game aktif di channel ini!", ephemeral:true });

    const soal = SOAL[Math.floor(Math.random()*SOAL.length)];
    active.set(cid, { soal, terjawab:false });

    await interaction.reply({
      embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🤔 TEBAK EMOJI!")
        .setDescription(`# ${soal.emoji}\n\nIni film/lagu/nama apa? Ketik jawabanmu di chat!\n⏰ **30 detik** · Hadiah: **${soal.hadiah} koin**`)
        .setFooter({ text:"Ketik langsung di chat, bukan di command!" })],
    });

    const col = interaction.channel.createMessageCollector({ filter: m => !m.author.bot, time:30_000 });
    col.on("collect", async m => {
      const jwb = m.content.toLowerCase().trim();
      const game = active.get(cid);
      if (!game || game.terjawab) return;
      if (soal.jawaban.some(j => jwb.includes(j))) {
        game.terjawab = true;
        col.stop("menang");
        addCoins(m.author.id, soal.hadiah);
        await m.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🎉 BENAR!")
          .setDescription(`**${m.author}** berhasil menebak!\n\n${soal.emoji} = **${soal.jawaban[0].toUpperCase()}**\n\n+**${soal.hadiah} koin** dikirim!`)] });
      }
    });
    col.on("end", async (_,reason) => {
      active.delete(cid);
      if (reason !== "menang")
        await interaction.followUp({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("⏰ Waktu Habis!")
          .setDescription(`Tidak ada yang menebak dengan benar!\n\n${soal.emoji} = **${soal.jawaban[0].toUpperCase()}**`)] });
    });
  },
};
