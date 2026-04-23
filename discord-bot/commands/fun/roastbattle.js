const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const OpenAI = require("openai");
const openai = new OpenAI({ baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL, apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY });
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname,"../../data/economy.json");

const pending = new Map();
module.exports.pending = pending;

module.exports = {
  pending,
  data: new SlashCommandBuilder()
    .setName("roastbattle")
    .setDescription("🔥 Roast battle! Dua orang saling roast AI, server yang vote")
    .addUserOption(o=>o.setName("lawan").setDescription("Siapa yang mau diajak roast battle?").setRequired(true)),

  async handleAcc(interaction, battleId) {
    const b = pending.get(battleId);
    if (!b || interaction.user.id !== b.targetId) return interaction.reply({ content:"❌ Bukan battle kamu!", ephemeral:true });
    pending.delete(battleId);
    await interaction.update({ embeds:[new EmbedBuilder().setColor(0xed4245).setDescription("🔥 Roast battle dimulai! Generating roasts...")], components:[] });

    try {
      const [r1,r2] = await Promise.all([
        openai.chat.completions.create({ model:"gpt-4o-mini", messages:[{ role:"user", content:`Buat roast savage dan lucu dalam bahasa Indonesia gaul untuk username Discord "${interaction.guild.members.cache.get(b.userId)?.displayName||"seseorang"}". 3-4 kalimat, kreatif, tidak menyinggung ras/agama. Langsung ke roast-nya aja!` }], max_completion_tokens:200 }),
        openai.chat.completions.create({ model:"gpt-4o-mini", messages:[{ role:"user", content:`Buat roast savage dan lucu dalam bahasa Indonesia gaul untuk username Discord "${interaction.guild.members.cache.get(b.targetId)?.displayName||"seseorang"}". 3-4 kalimat, kreatif, tidak menyinggung ras/agama. Langsung ke roast-nya aja!` }], max_completion_tokens:200 }),
      ]);
      const roast1 = r1.choices[0]?.message?.content || "Roastnya nggak jadi...";
      const roast2 = r2.choices[0]?.message?.content || "Roastnya nggak jadi...";

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`rb_vote_${battleId}_1`).setLabel(`🔥 Vote ${interaction.guild.members.cache.get(b.userId)?.displayName||"User 1"}`).setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`rb_vote_${battleId}_2`).setLabel(`🔥 Vote ${interaction.guild.members.cache.get(b.targetId)?.displayName||"User 2"}`).setStyle(ButtonStyle.Danger),
      );

      const votes = { "1":new Set(), "2":new Set() };
      pending.set(`${battleId}_votes`, votes);

      const msg = await interaction.channel.send({ embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("🔥 ROAST BATTLE!")
        .addFields(
          { name:`🔥 <@${b.userId}> kena roast:`, value:roast1 },
          { name:`🔥 <@${b.targetId}> kena roast:`, value:roast2 },
        ).setDescription("Vote siapa yang paling savage roastnya! (30 detik)")], components:[row] });

      setTimeout(async()=>{
        pending.delete(`${battleId}_votes`);
        const v1=votes["1"].size, v2=votes["2"].size;
        const winner = v1>v2?b.userId:v2>v1?b.targetId:null;
        let econ={}; try{econ=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
        if(winner){if(!econ[winner])econ[winner]={coins:0};econ[winner].coins=(econ[winner].coins||0)+100;fs.writeFileSync(DATA,JSON.stringify(econ,null,2));}
        await msg.edit({ embeds:[new EmbedBuilder().setColor(0x57f287).setTitle("🏆 Hasil Roast Battle!")
          .setDescription(winner?`🏆 <@${winner}> menang roast battle! (+100 koin)\n\nVote: ${v1}:${v2}`:"🤝 Seri! Keduanya savage!")], components:[] });
      }, 30_000);
    } catch { await interaction.followUp({ content:"❌ AI lagi nggak mood roast, coba lagi!" }); }
  },

  async handleVote(interaction, battleId, side) {
    const votes = pending.get(`${battleId}_votes`);
    if (!votes) return interaction.reply({ content:"❌ Battle sudah selesai!", ephemeral:true });
    if (votes["1"].has(interaction.user.id)||votes["2"].has(interaction.user.id))
      return interaction.reply({ content:"❌ Kamu sudah vote!", ephemeral:true });
    votes[side].add(interaction.user.id);
    return interaction.reply({ content:`✅ Vote masuk! Skor: ${votes["1"].size}:${votes["2"].size}`, ephemeral:true });
  },

  async execute(interaction) {
    const target = interaction.options.getUser("lawan");
    const uid    = interaction.user.id;
    if (target.id===uid||target.bot) return interaction.reply({ content:"❌ Pilih user yang valid!", ephemeral:true });
    const battleId = `rb_${uid}_${Date.now()}`;
    pending.set(battleId, { userId:uid, targetId:target.id });
    setTimeout(()=>pending.delete(battleId),60_000);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`rb_acc_${battleId}`).setLabel("🔥 Siap Battle!").setStyle(ButtonStyle.Danger),
    );
    await interaction.reply({ content:`${target}`, embeds:[new EmbedBuilder().setColor(0xed4245).setTitle("🔥 TANTANGAN ROAST BATTLE!")
      .setDescription(`<@${uid}> menantang **${target.username}** roast battle!\n\nAI akan roast keduanya, server yang vote siapa paling savage!\n\n${target.username}, berani?`)], components:[row] });
  },
};
