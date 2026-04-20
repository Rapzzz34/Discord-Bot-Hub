const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const PDATA = path.join(__dirname, "../../data/pets.json");
const EDATA = path.join(__dirname, "../../data/economy.json");

function loadPet() { try { return JSON.parse(fs.readFileSync(PDATA,"utf8")); } catch { return {}; } }
function savePet(d) { fs.writeFileSync(PDATA, JSON.stringify(d,null,2)); }

const JENIS = [
  { id:"kucing",  emoji:"🐱", nama:"Kucing" },
  { id:"anjing",  emoji:"🐶", nama:"Anjing" },
  { id:"kelinci", emoji:"🐰", nama:"Kelinci" },
  { id:"hamster", emoji:"🐹", nama:"Hamster" },
  { id:"burung",  emoji:"🐦", nama:"Burung" },
  { id:"ikan",    emoji:"🐟", nama:"Ikan" },
];
const ADOPSI_HARGA = 100;
const MAKAN_HARGA  = 20;
const MAIN_COOLDOWN = 2 * 3600 * 1000;

function petEmoji(p) { return JENIS.find(j => j.id === p.jenis)?.emoji || "🐾"; }
function petStatus(p) {
  const hungry   = Math.max(0, p.hunger   - Math.floor((Date.now()-p.lastFed)/3600000)*5);
  const happy    = Math.max(0, p.happiness - Math.floor((Date.now()-p.lastPlay)/7200000)*10);
  const health   = Math.floor((hungry + happy) / 2);
  const mood     = health >= 80 ? "😄 Senang!" : health >= 50 ? "😊 Oke" : health >= 30 ? "😟 Sedih" : "😢 Butuh perhatian!";
  return { hungry, happy, health, mood };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("pet")
    .setDescription("🐾 Peliharaan virtual kamu!")
    .addSubcommand(s => s.setName("adopsi").setDescription(`Adopsi peliharaan baru (${ADOPSI_HARGA} koin)`)
      .addStringOption(o => o.setName("jenis").setDescription("Jenis hewan").setRequired(true)
        .addChoices(...JENIS.map(j => ({ name:`${j.emoji} ${j.nama}`, value:j.id }))))
      .addStringOption(o => o.setName("nama").setDescription("Nama peliharaan kamu").setRequired(true)))
    .addSubcommand(s => s.setName("cek").setDescription("Lihat status peliharaan"))
    .addSubcommand(s => s.setName("makan").setDescription(`Kasih makan peliharaan (${MAKAN_HARGA} koin)`))
    .addSubcommand(s => s.setName("main").setDescription("Main sama peliharaan (cooldown 2 jam)"))
    .addSubcommand(s => s.setName("jual").setDescription("Jual peliharaan kamu")),

  async execute(interaction) {
    const sub  = interaction.options.getSubcommand();
    const pets = loadPet();
    const uid  = interaction.user.id;
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    if (!econ[uid]) econ[uid] = { coins: 0 };

    if (sub === "adopsi") {
      if (pets[uid]) return interaction.reply({ content: "❌ Kamu sudah punya peliharaan! Jual dulu dengan `/pet jual`", ephemeral: true });
      if ((econ[uid].coins||0) < ADOPSI_HARGA) return interaction.reply({ content: `❌ Butuh ${ADOPSI_HARGA} koin buat adopsi!`, ephemeral: true });
      const jenis = interaction.options.getString("jenis");
      const nama  = interaction.options.getString("nama");
      econ[uid].coins -= ADOPSI_HARGA;
      pets[uid] = { jenis, nama, level:1, xp:0, hunger:100, happiness:100, lastFed:Date.now(), lastPlay:Date.now(), adopted:Date.now() };
      savePet(pets); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      const j = JENIS.find(x => x.id===jenis);
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287).setTitle(`${j?.emoji} Selamat Adopsi!`)
        .setDescription(`Kamu baru adopsi **${nama}** si ${j?.nama}!\n\nRawat baik-baik ya~ Kasih makan dengan \`/pet makan\` dan ajak main dengan \`/pet main\`!`)] });
    }

    const pet = pets[uid];
    if (sub !== "adopsi" && !pet) return interaction.reply({ content: "❌ Kamu belum punya peliharaan! Pakai `/pet adopsi` dulu.", ephemeral: true });

    if (sub === "cek") {
      const { hungry, happy, health, mood } = petStatus(pet);
      const lvlBar = "█".repeat(Math.floor(pet.xp/10)) + "░".repeat(10-Math.floor(pet.xp/10));
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xff6b9d).setTitle(`${petEmoji(pet)} ${pet.nama}`)
        .setDescription(`Level **${pet.level}** | XP: ${lvlBar}\n\nStatus: ${mood}`)
        .addFields(
          { name:"🍖 Kenyang",  value:`${hungry}%`,  inline:true },
          { name:"😊 Bahagia", value:`${happy}%`,   inline:true },
          { name:"❤️ Kesehatan",value:`${health}%`, inline:true },
        ).setFooter({ text:"Kasih makan & main biar tetap sehat!" })] });
    }

    if (sub === "makan") {
      if ((econ[uid].coins||0) < MAKAN_HARGA) return interaction.reply({ content: `❌ Butuh ${MAKAN_HARGA} koin buat beli makanan!`, ephemeral: true });
      econ[uid].coins -= MAKAN_HARGA;
      pet.hunger = Math.min(100, (pet.hunger||0) + 30);
      pet.lastFed = Date.now();
      pet.xp = (pet.xp||0) + 5;
      if (pet.xp >= 100) { pet.level++; pet.xp = 0; }
      savePet(pets); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x57f287)
        .setDescription(`🍖 ${petEmoji(pet)} **${pet.nama}** makan dengan lahap!\n\nKenyang: **${pet.hunger}%** | Level: **${pet.level}**`)] });
    }

    if (sub === "main") {
      const sisa = MAIN_COOLDOWN - (Date.now() - (pet.lastPlay||0));
      if (sisa > 0) {
        const j = Math.floor(sisa/3600000), m = Math.floor((sisa%3600000)/60000);
        return interaction.reply({ content: `❌ ${pet.nama} masih capek! Main lagi dalam **${j}j ${m}m**`, ephemeral: true });
      }
      pet.happiness = Math.min(100, (pet.happiness||0) + 20);
      pet.lastPlay  = Date.now();
      pet.xp = (pet.xp||0) + 10;
      if (pet.xp >= 100) { pet.level++; pet.xp = 0; }
      savePet(pets);
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xff6b9d)
        .setDescription(`🎾 ${petEmoji(pet)} **${pet.nama}** senang banget diajak main!\n\nBahagia: **${pet.happiness}%** | Level: **${pet.level}**`)] });
    }

    if (sub === "jual") {
      const hargaJual = 50 + pet.level * 25;
      delete pets[uid];
      econ[uid].coins = (econ[uid].coins||0) + hargaJual;
      savePet(pets); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle("😢 Peliharaan Dijual")
        .setDescription(`${petEmoji(pet)} **${pet.nama}** sudah dijual seharga **${hargaJual} koin**.\n\nSemoga dapat pemilik baru yang lebih sayang...`)] });
    }
  },
};
