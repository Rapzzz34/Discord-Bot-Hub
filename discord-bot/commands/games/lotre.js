const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const LDATA = path.join(__dirname,"../../data/lotre.json");
const EDATA = path.join(__dirname,"../../data/economy.json");
const HARGA = 75;

function load() { try { return JSON.parse(fs.readFileSync(LDATA,"utf8")); } catch { return {}; } }
function save(d) { fs.writeFileSync(LDATA,JSON.stringify(d,null,2)); }

module.exports = {
  data: new SlashCommandBuilder()
    .setName("lotre")
    .setDescription("🎟️ Beli tiket lotre mingguan! Undian otomatis tiap Minggu 00:00")
    .addSubcommand(s=>s.setName("beli").setDescription(`Beli tiket lotre (${HARGA} koin/tiket)`)
      .addIntegerOption(o=>o.setName("jumlah").setDescription("Jumlah tiket").setMinValue(1).setMaxValue(10)))
    .addSubcommand(s=>s.setName("cek").setDescription("Lihat tiket kamu & total prize pool")),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const uid = interaction.user.id;
    const gid = interaction.guild.id;
    const data = load();
    if (!data[gid]) data[gid] = { tikets:{}, pool:0 };

    if (sub === "beli") {
      const jumlah = interaction.options.getInteger("jumlah") || 1;
      const total  = jumlah * HARGA;
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
      if (!econ[uid]) econ[uid] = { coins:0 };
      if ((econ[uid].coins||0) < total) return interaction.reply({ content:`❌ Butuh ${total} koin, kamu punya ${econ[uid].coins||0}`, ephemeral:true });
      econ[uid].coins -= total;
      data[gid].pool  = (data[gid].pool||0) + total;
      data[gid].tikets[uid] = (data[gid].tikets[uid]||0) + jumlah;
      save(data); fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🎟️ Tiket Lotre Dibeli!")
        .setDescription(`Kamu beli **${jumlah} tiket** seharga **${total} koin**!\nTotal tiketmu: **${data[gid].tikets[uid]}**\n💰 Prize pool saat ini: **${data[gid].pool.toLocaleString()} koin**`)] });
    }

    if (sub === "cek") {
      const total = Object.values(data[gid].tikets||{}).reduce((a,b)=>a+b,0);
      const tiketku = data[gid].tikets?.[uid] || 0;
      const peluang = total > 0 ? ((tiketku/total)*100).toFixed(1) : "0";
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("🎟️ Info Lotre")
        .addFields(
          { name:"🎟️ Tiket kamu",    value:`**${tiketku}**`, inline:true },
          { name:"📊 Total tiket",    value:`**${total}**`,   inline:true },
          { name:"📈 Peluang menang", value:`**${peluang}%**`, inline:true },
          { name:"💰 Prize Pool",     value:`**${(data[gid].pool||0).toLocaleString()} koin**`, inline:false },
        ).setFooter({ text:`Undian otomatis tiap Minggu! | Tiket: ${HARGA} koin` })] });
    }
  },

  // Dipanggil dari ready.js untuk undian mingguan
  async doUndian(guild, client) {
    const data = load();
    const gid  = guild.id;
    if (!data[gid] || !data[gid].pool || !Object.keys(data[gid].tikets||{}).length) return;

    const tikets = data[gid].tikets;
    const pool   = data[gid].pool;
    const entries = [];
    for (const [uid,count] of Object.entries(tikets)) {
      for (let i=0;i<count;i++) entries.push(uid);
    }
    const winnerId = entries[Math.floor(Math.random()*entries.length)];
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    if (!econ[winnerId]) econ[winnerId] = { coins:0 };
    econ[winnerId].coins = (econ[winnerId].coins||0) + pool;
    fs.writeFileSync(EDATA,JSON.stringify(econ,null,2));

    data[gid] = { tikets:{}, pool:0 };
    save(data);

    const ch = guild.channels.cache.find(c=>c.name.includes("general")||c.name.includes("umum")||c.isTextBased());
    if (ch) await ch.send({ embeds:[new EmbedBuilder().setColor(0xfee75c).setTitle("🎉 UNDIAN LOTRE MINGGUAN!")
      .setDescription(`🏆 **Pemenang: <@${winnerId}>**\n\n💰 Hadiah: **${pool.toLocaleString()} koin**\n\nSelamat! Lotre minggu depan sudah mulai~ Beli tiket dengan \`/lotre beli\`!`)] });
  },
};
