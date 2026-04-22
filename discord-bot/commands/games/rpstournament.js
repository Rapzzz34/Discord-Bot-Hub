const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const PILIHAN = ["✊ Batu","✋ Kertas","✌️ Gunting"];
const beats = { 0: 2, 1: 0, 2: 1 }; // batu>gunting, kertas>batu, gunting>kertas

const activeGames = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rpstournament")
    .setDescription("🏆 Turnamen Suit — siapa yang paling jago? Min 2 pemain"),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const players = [interaction.user.id];
    const joinRow = () => new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("rpt_join").setLabel("✋ Ikut!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("rpt_start").setLabel("▶️ Mulai").setStyle(ButtonStyle.Primary),
    );
    const joinEmbed = () => new EmbedBuilder().setColor(0xe74c3c).setTitle("🏆 TURNAMEN SUIT")
      .setDescription(`Klik ✋ untuk ikut!\n\n**Pemain (${players.length}):**\n${players.map(id=>`<@${id}>`).join(" ")}`)
      .setFooter({ text: "Semua main bareng — paling banyak menang di turnamen round robin!" });

    const msg = await interaction.reply({ embeds: [joinEmbed()], components: [joinRow()], fetchReply: true });
    const col = msg.createMessageComponentCollector({ time: 60_000 });
    let started = false;

    col.on("collect", async btn => {
      if (btn.customId === "rpt_join") {
        if (!players.includes(btn.user.id)) players.push(btn.user.id);
        return btn.update({ embeds: [joinEmbed()], components: [joinRow()] });
      }
      if (btn.customId === "rpt_start") {
        if (btn.user.id !== interaction.user.id) return btn.reply({ content: "❌ Hanya host!", ephemeral: true });
        if (players.length < 2) return btn.reply({ content: "❌ Min 2 pemain!", ephemeral: true });
        if (started) return btn.deferUpdate();
        started = true; col.stop("started");

        // Buat semua pasangan matchup
        const matchups = [];
        for (let i = 0; i < players.length; i++)
          for (let j = i + 1; j < players.length; j++)
            matchups.push([players[i], players[j]]);

        const scores = Object.fromEntries(players.map(id => [id, 0]));
        activeGames.set(cid, { players: [...players], scores, matchups, matchIdx: 0 });
        await btn.deferUpdate();
        await playMatch(cid, interaction.channel);
      }
    });
    col.on("end", async (_, r) => { if (r !== "started") { activeGames.delete(cid); msg.edit({ components: [] }).catch(()=>{}); } });
  },
};

async function playMatch(cid, channel) {
  const game = activeGames.get(cid);
  if (!game || game.matchIdx >= game.matchups.length) {
    activeGames.delete(cid);
    const sorted = Object.entries(game?.scores || {}).sort(([,a],[,b]) => b-a);
    const REWARDS = [90, 45, 20];
    const fs = require("fs"), path = require("path");
    const EDATA = path.join(__dirname, "../../data/economy.json");
    let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
    sorted.forEach(([id],i) => { const r=REWARDS[i]||0; if(r>0){ if(!econ[id])econ[id]={coins:0}; econ[id].coins=(econ[id].coins||0)+r; } });
    fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
    return channel.send({ embeds: [new EmbedBuilder().setColor(0xe74c3c).setTitle("🏆 Turnamen Suit Selesai!")
      .setDescription(sorted.map(([id,s],i) => `${["🥇","🥈","🥉"][i]||"•"} <@${id}> — **${s} menang**${REWARDS[i]?` (+${REWARDS[i]} koin 💰)`:""}`).join("\n"))] });
  }

  const [p1, p2] = game.matchups[game.matchIdx];
  game.matchIdx++;
  const choices = {};

  const rpsRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("rpt_0").setLabel("✊ Batu").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("rpt_1").setLabel("✋ Kertas").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("rpt_2").setLabel("✌️ Gunting").setStyle(ButtonStyle.Danger),
  );

  const matchMsg = await channel.send({
    embeds: [new EmbedBuilder().setColor(0xe74c3c)
      .setTitle(`⚔️ Match ${game.matchIdx}/${game.matchups.length}`)
      .setDescription(`<@${p1}> **VS** <@${p2}>\n\nPilih dalam **10 detik** (pilihan dirahasiakan!)`)],
    components: [rpsRow],
  });

  const rc = matchMsg.createMessageComponentCollector({ filter: m => [p1, p2].includes(m.user.id), time: 10_000 });

  rc.on("collect", async btn => {
    choices[btn.user.id] = parseInt(btn.customId.replace("rpt_", ""));
    await btn.reply({ content: `✅ Pilihan kamu: **${PILIHAN[choices[btn.user.id]]}** (rahasia!)`, ephemeral: true });
    if (Object.keys(choices).length >= 2) rc.stop("done");
  });

  rc.on("end", async () => {
    const c1 = choices[p1] ?? Math.floor(Math.random() * 3);
    const c2 = choices[p2] ?? Math.floor(Math.random() * 3);
    let result;
    if (c1 === c2) result = "draw";
    else if (beats[c1] === c2) { result = "p1"; game.scores[p1]++; }
    else { result = "p2"; game.scores[p2]++; }

    await matchMsg.edit({
      embeds: [new EmbedBuilder().setColor(result === "draw" ? 0xfee75c : 0xe74c3c)
        .setTitle(`⚔️ Match ${game.matchIdx} — ${result === "draw" ? "SERI!" : `<@${result === "p1" ? p1 : p2}> MENANG!`}`)
        .setDescription(`<@${p1}>: **${PILIHAN[c1]}**\n<@${p2}>: **${PILIHAN[c2]}**\n\nSkor: ${Object.entries(game.scores).map(([id,s])=>`<@${id}>: ${s}`).join(" | ")}`)],
      components: [],
    });
    setTimeout(() => playMatch(cid, channel), 3000);
  });
}
