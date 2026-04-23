const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });

const active = new Map();
module.exports.active = active;

module.exports = {
  active,
  data: new SlashCommandBuilder()
    .setName("debat")
    .setDescription("💬 Debat lawan AI! Kamu kasih argumen, AI balas 3 ronde")
    .addStringOption(o => o.setName("topik").setDescription("Topik debat (contoh: 'rebahan itu produktif')").setRequired(true))
    .addStringOption(o => o.setName("posisi").setDescription("Posisi kamu dalam debat").setRequired(false)
      .addChoices({ name:"PRO (setuju)", value:"pro" }, { name:"KONTRA (tidak setuju)", value:"kontra" })),

  async handleArgumen(interaction, gameId) {
    const g = active.get(gameId);
    if (!g || g.userId !== interaction.user.id) return interaction.reply({ content:"❌ Bukan debatmu!", ephemeral:true });
    if (g.ronde > 3) return interaction.reply({ content:"❌ Debat sudah selesai!", ephemeral:true });

    // Minta argumen via modal — untuk simplisitas, kita pakai follow-up message collector
    await interaction.reply({ content:"✍️ Tulis argumenmu sekarang di chat! (30 detik)", ephemeral:true });
    const col = interaction.channel.createMessageCollector({ filter:m=>m.author.id===interaction.user.id&&!m.author.bot, time:30_000, max:1 });
    col.on("collect", async m => {
      col.stop();
      g.riwayat.push({ role:"user", content:`Ronde ${g.ronde} — Argumen ${g.posisi}: ${m.content}` });
      await m.delete().catch(()=>{});
      try {
        const res = await openai.chat.completions.create({
          model:"gpt-4o-mini",
          messages:[
            { role:"system", content:`Kamu sedang debat tentang "${g.topik}". Kamu mengambil posisi ${g.posisi==="pro"?"KONTRA":"PRO"}. Balas argumen lawan dengan logika yang kuat, singkat (3-4 kalimat), dan dalam bahasa Indonesia gaul. Ini ronde ${g.ronde} dari 3.` },
            ...g.riwayat,
          ],
          max_completion_tokens:200,
        });
        const balas = res.choices[0]?.message?.content || "AI bingung mau balas apa...";
        g.riwayat.push({ role:"assistant", content:balas });
        g.ronde++;

        const selesai = g.ronde > 3;
        const embed   = new EmbedBuilder().setColor(0x9b59b6).setTitle(`💬 Debat: ${g.topik}`)
          .setDescription(`**Ronde ${g.ronde-1}/3**\n\n🧑 **Kamu (${g.posisi.toUpperCase()}):**\n${m.content}\n\n🤖 **AI (${g.posisi==="pro"?"KONTRA":"PRO"}):**\n${balas}`)
          .setFooter({ text:selesai?"Debat selesai! 3 ronde.":"Lanjut ke ronde berikutnya?" });

        if (selesai) {
          active.delete(gameId);
          // AI nilai debat
          const nilai = await openai.chat.completions.create({
            model:"gpt-4o-mini",
            messages:[{ role:"user", content:`Berikan penilaian singkat debat ini tentang "${g.topik}" berdasarkan kualitas argumen. Nyatakan siapa yang lebih unggul dan kenapa, dalam 2-3 kalimat bahasa Indonesia gaul.` }],
            max_completion_tokens:150,
          }).catch(()=>null);
          const verdict = nilai?.choices[0]?.message?.content || "Debat sengit! Keduanya bagus!";
          embed.addFields({ name:"⚖️ Verdict AI", value:verdict });
          return interaction.followUp({ embeds:[embed] });
        }

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`debat_argumen_${gameId}`).setLabel(`⚔️ Argumen Ronde ${g.ronde}`).setStyle(ButtonStyle.Primary),
        );
        await interaction.followUp({ embeds:[embed], components:[row] });
      } catch(e) {
        await interaction.followUp({ content:"❌ AI lagi down, coba lagi!" });
      }
    });
    col.on("end", (_,reason)=>{ if(reason==="time") interaction.followUp({ content:"⏰ Timeout! Argumen kamu terlambat.", ephemeral:true }); });
  },

  async execute(interaction) {
    const topik  = interaction.options.getString("topik");
    const posisi = interaction.options.getString("posisi") || (Math.random()<0.5?"pro":"kontra");
    const gameId = `debat_${interaction.user.id}_${Date.now()}`;
    active.set(gameId, { userId:interaction.user.id, topik, posisi, ronde:1, riwayat:[] });
    setTimeout(()=>active.delete(gameId), 15*60*1000);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`debat_argumen_${gameId}`).setLabel("⚔️ Mulai Argumen Ronde 1!").setStyle(ButtonStyle.Primary),
    );
    await interaction.reply({ embeds:[new EmbedBuilder().setColor(0x9b59b6).setTitle("💬 DEBAT DIMULAI!")
      .setDescription(`**Topik:** ${topik}\n\n**Posisimu:** ${posisi.toUpperCase()} (${posisi==="pro"?"setuju/mendukung":"tidak setuju/menolak"})\n**AI mengambil posisi:** ${posisi==="pro"?"KONTRA":"PRO"}\n\n3 ronde debat! Klik tombol di bawah untuk mulai argumen pertama.`)], components:[row] });
  },
};
