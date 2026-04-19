const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { addCoins } = require("../../utils/economy");

const LIRIK_DB = [
  { lagu:"Hati-Hati di Jalan", artis:"Tulus",     petikan:"Semoga kamu baik-baik saja, dimanapun kamu berada",        kunci:["hati","jalan","tulus"] },
  { lagu:"Bunga",              artis:"Soneta",     petikan:"Bunga di tepi jalan, kau indah namun tak terjangkau",       kunci:["bunga","soneta","rhoma"] },
  { lagu:"Tak Ingin Usai",     artis:"D'Masiv",   petikan:"Kau adalah separuh nafasku, tanpamu aku tak bisa bernapas", kunci:["ingin","usai","dmasiv","masiv"] },
  { lagu:"Sempurna",           artis:"Andra & The Backbone", petikan:"Kau begitu sempurna, di mataku kau begitu indah", kunci:["sempurna","andra","backbone"] },
  { lagu:"Cinta Luar Biasa",   artis:"Andmesh",   petikan:"Aku mencintaimu, cinta luar biasa",                         kunci:["cinta","biasa","andmesh"] },
  { lagu:"Manusia Kuat",       artis:"Tulus",     petikan:"Kamu adalah manusia kuat, tetaplah kuat",                  kunci:["manusia","kuat","tulus"] },
  { lagu:"Ruang Sendiri",      artis:"Kunto Aji", petikan:"Beri aku waktu, ruang dan jarak",                           kunci:["ruang","sendiri","kunto"] },
  { lagu:"Kamu Yang Ku Tunggu",artis:"Raisa",     petikan:"Mungkin kamu yang ku tunggu sejak lama",                   kunci:["tunggu","raisa"] },
  { lagu:"Kesempurnaan Cinta", artis:"Rizky Febian", petikan:"Engkaulah kesempurnaan cinta yang ku mau",              kunci:["kesempurnaan","rizky","febian"] },
  { lagu:"Melukis Senja",      artis:"Budi Doremi",petikan:"Melukis senja bersamamu, indahnya dunia",                 kunci:["senja","budi","doremi"] },
  { lagu:"Salah Satu Rasa",    artis:"Float",     petikan:"Inilah salah satu rasa, yang ingin kuungkapkan",           kunci:["salah","rasa","float"] },
  { lagu:"Cinta Sejati",       artis:"BCL",       petikan:"Cinta sejati adalah cinta yang tak bersyarat",             kunci:["sejati","bcl","bunga"] },
  { lagu:"Akhirnya Ku Menemukanmu", artis:"Naff", petikan:"Akhirnya ku menemukanmu, cinta yang lama kutunggu",       kunci:["akhirnya","naff","menemukan"] },
  { lagu:"Aku Bukan Untukmu",  artis:"Ronan",     petikan:"Aku bukan untukmu, meski ku inginkan kamu",               kunci:["bukan","untukmu","ronan"] },
  { lagu:"Yang Terdalam",      artis:"Peterpan",  petikan:"Ku ingin kau tahu isi hatiku yang terdalam",               kunci:["terdalam","peterpan","peter"] },
];

const activeGames = new Map(); // channelId -> { lagu, timer }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tebaklirik")
    .setDescription("🎵 Tebak judul lagu dari potongan lirik! (30 detik)"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid))
      return interaction.reply({ content: "❌ Sudah ada game tebak lirik aktif!", ephemeral: true });

    const soal = LIRIK_DB[Math.floor(Math.random() * LIRIK_DB.length)];
    const game = { soal, jawab: false };
    activeGames.set(cid, game);

    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(0x9b59b6)
        .setTitle("🎵 TEBAK LIRIK!")
        .setDescription(`> _"${soal.petikan}"_\n\nSiapa judul lagunya? Ketik di chat sekarang!\n⏰ **30 detik**`)
        .setFooter({ text: "Ketik nama lagu atau artisnya!" })],
    });

    const filter  = m => !m.author.bot;
    const collect = interaction.channel.createMessageCollector({ filter, time: 30_000 });

    collect.on("collect", async m => {
      const jawaban = m.content.toLowerCase();
      const cocok   = soal.kunci.some(k => jawaban.includes(k));
      if (cocok && !game.jawab) {
        game.jawab = true;
        collect.stop("menang");
        const bonus = 100;
        addCoins(m.author.id, bonus);
        await m.reply({
          embeds: [new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle("🎉 BENAR!")
            .setDescription(`**${m.author}** berhasil menebak!\n\n🎵 Judul: **${soal.lagu}**\n🎤 Artis: **${soal.artis}**\n\n+**${bonus} koin** untuk pemenang!`)],
        });
      }
    });

    collect.on("end", async (_, reason) => {
      activeGames.delete(cid);
      if (reason !== "menang") {
        await interaction.followUp({
          embeds: [new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("⏰ Waktu Habis!")
            .setDescription(`Tidak ada yang berhasil menebak!\n\n🎵 Judul: **${soal.lagu}**\n🎤 Artis: **${soal.artis}**`)],
        });
      }
    });
  },
};
