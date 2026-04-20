const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA  = path.join(__dirname, "../../data/economy.json");
const MDATA = path.join(__dirname, "../../data/misi.json");

function loadM() { try { return JSON.parse(fs.readFileSync(MDATA,"utf8")); } catch { return {}; } }
function saveM(d) { fs.writeFileSync(MDATA, JSON.stringify(d,null,2)); }

const DAILY_MISI = [
  { id:"chat10",  nama:"📨 Rajin Ngobrol",   desc:"Kirim 10 pesan di server",         target:10,  reward:50  },
  { id:"kerja1",  nama:"💼 Pekerja Keras",    desc:"Gunakan /kerja 1 kali",            target:1,   reward:75  },
  { id:"game1",   nama:"🎮 Gamer Sejati",      desc:"Main game apapun 1 kali",         target:1,   reward:60  },
];
const WEEKLY_MISI = [
  { id:"menang3", nama:"🏆 Juara Sejati",     desc:"Menangkan 3 game apapun",          target:3,   reward:300 },
  { id:"kerja5",  nama:"💪 Workaholic",       desc:"Gunakan /kerja 5 kali",            target:5,   reward:400 },
  { id:"chat100", nama:"💬 Social Butterfly", desc:"Kirim 100 pesan di server",        target:100, reward:500 },
];

module.exports = {
  DAILY_MISI, WEEKLY_MISI,
  data: new SlashCommandBuilder()
    .setName("misi")
    .setDescription("📋 Lihat dan klaim misi harian & mingguan!")
    .addSubcommand(s => s.setName("lihat").setDescription("Lihat misi dan progressmu"))
    .addSubcommand(s => s.setName("klaim").setDescription("Klaim reward misi yang sudah selesai")),

  getMisi(uid) { return loadM()[uid]; },

  trackProgress(uid, misiId, amount=1) {
    const data = loadM();
    if (!data[uid]) data[uid] = { daily:{}, weekly:{}, lastDailyReset:0, lastWeeklyReset:0 };
    const now = Date.now();
    if (now - data[uid].lastDailyReset  > 86_400_000) { data[uid].daily  = {}; data[uid].lastDailyReset  = now; }
    if (now - data[uid].lastWeeklyReset > 7*86_400_000){ data[uid].weekly = {}; data[uid].lastWeeklyReset = now; }
    const allMisi = [...DAILY_MISI, ...WEEKLY_MISI];
    const m = allMisi.find(x => x.id === misiId);
    if (!m) return;
    const bucket = DAILY_MISI.find(x=>x.id===misiId) ? "daily":"weekly";
    if (!data[uid][bucket][misiId]) data[uid][bucket][misiId] = { progress:0, done:false, claimed:false };
    if (data[uid][bucket][misiId].done) return;
    data[uid][bucket][misiId].progress = Math.min(m.target, (data[uid][bucket][misiId].progress||0)+amount);
    if (data[uid][bucket][misiId].progress >= m.target) data[uid][bucket][misiId].done = true;
    saveM(data);
  },

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const uid = interaction.user.id;
    const mData = loadM();
    if (!mData[uid]) mData[uid] = { daily:{}, weekly:{}, lastDailyReset:0, lastWeeklyReset:0 };
    const now = Date.now();
    if (now - mData[uid].lastDailyReset  > 86_400_000) { mData[uid].daily  = {}; mData[uid].lastDailyReset  = now; }
    if (now - mData[uid].lastWeeklyReset > 7*86_400_000){ mData[uid].weekly = {}; mData[uid].lastWeeklyReset = now; }
    saveM(mData);

    if (sub === "lihat") {
      const fmtMisi = (list, bucket) => list.map(m => {
        const d = mData[uid][bucket][m.id] || { progress:0, done:false, claimed:false };
        const bar = `${d.progress||0}/${m.target}`;
        const status = d.claimed?"✅ Diklaim":d.done?"🎁 Selesai! Klaim dengan /misi klaim":"⏳ "+bar;
        return `${m.nama}\n> ${m.desc}\n> ${status} → **+${m.reward} koin**`;
      }).join("\n\n");

      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("📋 Misi Kamu")
        .addFields(
          { name:"📅 Harian (reset tiap hari)", value:fmtMisi(DAILY_MISI,"daily") },
          { name:"📆 Mingguan (reset tiap minggu)", value:fmtMisi(WEEKLY_MISI,"weekly") },
        ).setFooter({ text:"Progress otomatis terhitung. /misi klaim untuk ambil reward!" })] });
    }

    if (sub === "klaim") {
      let econ = {}; try { econ = JSON.parse(fs.readFileSync(DATA,"utf8")); } catch {}
      if (!econ[uid]) econ[uid] = { coins:0 };
      let totalReward = 0; const klaimed = [];
      for (const m of [...DAILY_MISI, ...WEEKLY_MISI]) {
        const bucket = DAILY_MISI.find(x=>x.id===m.id)?"daily":"weekly";
        const d = mData[uid][bucket][m.id];
        if (d?.done && !d?.claimed) {
          d.claimed = true; totalReward += m.reward; klaimed.push(m.nama);
        }
      }
      if (!totalReward) return interaction.reply({ content:"❌ Belum ada misi selesai yang bisa diklaim!", ephemeral:true });
      econ[uid].coins = (econ[uid].coins||0) + totalReward;
      saveM(mData); fs.writeFileSync(DATA,JSON.stringify(econ,null,2));
      return interaction.reply({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🎁 Reward Diklaim!")
        .setDescription(`Misi selesai:\n${klaimed.map(n=>`✅ ${n}`).join("\n")}\n\n💰 Total reward: **+${totalReward} koin**\nKoin kamu: **${econ[uid].coins.toLocaleString()}**`)] });
    }
  },
};
