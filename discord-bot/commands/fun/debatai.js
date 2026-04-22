const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const OpenAI = require("openai");
module.exports={
  data:new SlashCommandBuilder().setName("debatai").setDescription("🗣️ Debat 1v1 lawan AI! Semua vote siapa yang menang")
    .addStringOption(o=>o.setName("topik").setDescription("Topik debat").setRequired(true))
    .addStringOption(o=>o.setName("posisi").setDescription("Posisimu dalam debat").setRequired(true)),
  async execute(interaction){
    await interaction.deferReply();
    const topik=interaction.options.getString("topik");
    const posisi=interaction.options.getString("posisi");
    const ai=new OpenAI({baseURL:process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,apiKey:process.env.AI_INTEGRATIONS_OPENAI_API_KEY});
    try {
      const res=await ai.chat.completions.create({model:"openai/gpt-4o-mini",messages:[
        {role:"system",content:"Kamu debater ulung yang cerdas dan argumentatif. Berdebat dalam bahasa Indonesia yang lugas tapi tetap seru."},
        {role:"user",content:`Topik: "${topik}"\n${interaction.user.username} berpendapat: "${posisi}"\n\nBerikan 2-3 argumen balasan yang kuat dari sudut pandang berbeda! Jangan terlalu panjang, langsung to the point.`}
      ],max_tokens:350});
      const aiArg=res.choices[0].message.content;
      const row=new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("da_user").setLabel(`👤 ${interaction.user.username} Menang!`).setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("da_ai").setLabel("🤖 AI Menang!").setStyle(ButtonStyle.Danger),
      );
      const msg=await interaction.editReply({embeds:[new EmbedBuilder().setColor(0xe74c3c).setTitle(`🗣️ DEBAT — ${topik}`)
        .addFields(
          {name:`👤 ${interaction.user.username}:`,value:`> ${posisi}`},
          {name:"🤖 AI Counter-Argument:",value:aiArg.slice(0,900)},
        ).setDescription("Vote siapa yang menangnya! ⏱️ 60 detik")],components:[row],fetchReply:true});
      const votes={user:new Set(),ai:new Set()};
      const col=msg.createMessageComponentCollector({time:60_000});
      col.on("collect",async btn=>{
        votes.user.delete(btn.user.id);votes.ai.delete(btn.user.id);
        if(btn.customId==="da_user")votes.user.add(btn.user.id);else votes.ai.add(btn.user.id);
        await btn.update({embeds:[new EmbedBuilder().setColor(0xe74c3c).setTitle(`🗣️ DEBAT — ${topik}`).addFields({name:`👤 ${interaction.user.username}:`,value:`> ${posisi}`},{name:"🤖 AI Counter-Argument:",value:aiArg.slice(0,900)},{name:"🗳️ Vote",value:`👤 ${votes.user.size} | 🤖 ${votes.ai.size}`})],components:[row]});
      });
      col.on("end",async()=>{
        const winner=votes.user.size>=votes.ai.size?`👤 ${interaction.user.username}`:"🤖 AI";
        await msg.edit({embeds:[new EmbedBuilder().setColor(votes.user.size>=votes.ai.size?0x5865f2:0xed4245).setTitle(`🏆 Hasil Debat — ${topik}`)
          .addFields({name:`👤 ${interaction.user.username}:`,value:`> ${posisi}`},{name:"🤖 AI:",value:aiArg.slice(0,600)},{name:"🏆 Pemenang",value:`**${winner}** (${votes.user.size} vs ${votes.ai.size} vote)`})],components:[]});
      });
    } catch {
      await interaction.editReply("❌ AI tidak bisa diakses saat ini.");
    }
  }
};
