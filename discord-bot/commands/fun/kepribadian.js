const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

const PERTANYAAN = [
  { q:"Hari libur idealmu:", opts:["🏠 Rebahan di rumah","🏕️ Camping/outdoor","🎮 Main game seharian","🛍️ Jalan-jalan mall"] },
  { q:"Kalau ada masalah, kamu:", opts:["🤐 Simpan sendiri","👥 Cerita ke teman","📖 Nulis/refleksi","🎵 Dengerin musik"] },
  { q:"Makanan favorit:", opts:["🍜 Mie/bakso/soto","🍕 Fastfood/western","🥗 Makanan sehat","🍫 Snack & dessert"] },
  { q:"Kamu tipe orang yang:", opts:["📋 Suka rencana matang","🎲 Spontan & dadakan","⚖️ Tergantung situasi","😴 Menghindari keputusan"] },
  { q:"Dalam grup, kamu biasanya:", opts:["👑 Jadi pemimpin","🤝 Ikut arus aja","🎭 Penghibur/lucu","🔇 Pengamat/pendiam"] },
];

const active = new Map();
module.exports.active = active;

module.exports = {
  active,
  data: new SlashCommandBuilder()
    .setName("kepribadian")
    .setDescription("🧠 Tes kepribadian 5 pertanyaan — AI analisa hasilnya!"),

  async handleAnswer(interaction, gameId, ansIdx) {
    const g = active.get(gameId);
    if(!g||g.userId!==interaction.user.id) return interaction.reply({content:"❌ Bukan test kamu!",ephemeral:true});
    g.jawaban.push({ q:PERTANYAAN[g.step].q, a:PERTANYAAN[g.step].opts[ansIdx] });
    g.step++;

    if(g.step>=PERTANYAAN.length) {
      active.delete(gameId);
      await interaction.deferUpdate();
      const ringkasan = g.jawaban.map((j,i)=>`${i+1}. ${j.q} → ${j.a}`).join("\n");
      try {
        const res = await openai.chat.completions.create({
          model:"gpt-4o-mini",
          messages:[{ role:"user", content:`Berdasarkan jawaban tes kepribadian berikut:\n${ringkasan}\n\nBuat analisis kepribadian yang menarik, personal, dan menghibur dalam bahasa Indonesia gaul. Sertakan: nama tipe kepribadian yang unik, ciri-ciri utama, kelebihan, kelemahan, dan cocoknya kerja/berteman sama siapa. Panjang sekitar 150 kata.` }],
          max_completion_tokens:400,
        });
        const analisa = res.choices[0]?.message?.content||"AI nggak bisa analisa, coba lagi!";
        await interaction.editReply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("🧠 Hasil Analisa Kepribadianmu!")
          .setDescription(analisa).setFooter({text:"Powered by Rapp AI — hanya untuk hiburan!"})], components:[] });
      } catch(e) {
        await interaction.editReply({ content:"❌ AI error saat analisa, coba lagi nanti!",components:[] });
      }
      return;
    }

    const pq = PERTANYAAN[g.step];
    const row = new ActionRowBuilder().addComponents(
      pq.opts.map((opt,i)=>new ButtonBuilder().setCustomId(`kprib_${i}_${gameId}`).setLabel(opt).setStyle(ButtonStyle.Secondary))
    );
    await interaction.update({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle(`🧠 Pertanyaan ${g.step+1}/5`).setDescription(pq.q)], components:[row] });
  },

  async execute(interaction) {
    const gameId = `kprib_${interaction.user.id}_${Date.now()}`;
    const g = { userId:interaction.user.id, step:0, jawaban:[] };
    active.set(gameId,g);
    setTimeout(()=>active.delete(gameId), 10*60*1000);

    const pq = PERTANYAAN[0];
    const row = new ActionRowBuilder().addComponents(
      pq.opts.map((opt,i)=>new ButtonBuilder().setCustomId(`kprib_${i}_${gameId}`).setLabel(opt).setStyle(ButtonStyle.Secondary))
    );
    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("🧠 Tes Kepribadian!")
      .setDescription(`Jawab ${PERTANYAAN.length} pertanyaan, lalu AI analisa kepribadianmu!\n\n**Pertanyaan 1/5:**\n${pq.q}`)], components:[row] });
  },
};
