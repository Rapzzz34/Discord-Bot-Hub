const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const ROWS = 6, COLS = 7;
const activeGames = new Map();

const emptyBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));

function renderBoard(board, p1, p2) {
  const nums = ["1️⃣","2️⃣","3️⃣","4️⃣","5️⃣","6️⃣","7️⃣"];
  const cells = ["⬛","🔴","🟡"];
  const rows = board.map(row => row.map(c => cells[c]).join("")).join("\n");
  return `${rows}\n${nums.join("")}\n\n🔴 <@${p1}> vs 🟡 <@${p2}>`;
}

function dropPiece(board, col, piece) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) { board[r][col] = piece; return r; }
  }
  return -1;
}

function checkWin(board, piece) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      if ([0,1,2,3].every(i => board[r][c+i] === piece)) return true;
    }
  }
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS; c++) {
      if ([0,1,2,3].every(i => board[r+i][c] === piece)) return true;
    }
  }
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      if ([0,1,2,3].every(i => board[r+i][c+i] === piece)) return true;
      if ([0,1,2,3].every(i => board[r+i][c+3-i] === piece)) return true;
    }
  }
  return false;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kolom")
    .setDescription("🔴🟡 Connect Four — susun 4 sejajar dulu! 2 pemain")
    .addUserOption(o => o.setName("lawan").setDescription("Siapa lawanmu?").setRequired(true)),

  async execute(interaction) {
    const cid = interaction.channelId;
    if (activeGames.has(cid)) return interaction.reply({ content: "❌ Sudah aktif!", ephemeral: true });

    const p1 = interaction.user.id;
    const p2 = interaction.options.getUser("lawan").id;
    if (p1 === p2) return interaction.reply({ content: "❌ Tidak bisa lawan diri sendiri!", ephemeral: true });
    if (p2 === interaction.client.user.id) return interaction.reply({ content: "❌ Bot tidak bisa main ini!", ephemeral: true });

    const board = emptyBoard();
    const game = { p1, p2, board, turn: 1, piece: { [p1]: 1, [p2]: 2 } };
    activeGames.set(cid, game);

    const colRow = () => new ActionRowBuilder().addComponents(
      ...[0,1,2,3,4,5,6].map(c => new ButtonBuilder().setCustomId(`kl_${c}`).setLabel(`${c+1}`).setStyle(ButtonStyle.Secondary))
    );

    const embed = (msg = "") => new EmbedBuilder().setColor(0x3498db)
      .setTitle("🔴🟡 CONNECT FOUR")
      .setDescription(renderBoard(board, p1, p2) + (msg ? `\n\n${msg}` : `\n\n${game.turn === 1 ? "🔴" : "🟡"} Giliran <@${game.turn === 1 ? p1 : p2}>!`));

    const gameMsg = await interaction.reply({ embeds: [embed()], components: [colRow()], fetchReply: true });
    const rc = gameMsg.createMessageComponentCollector({ time: 10 * 60 * 1000 });

    rc.on("collect", async btn => {
      const g = activeGames.get(cid);
      if (!g) return btn.deferUpdate();
      const current = g.turn === 1 ? p1 : p2;
      if (btn.user.id !== current) return btn.reply({ content: "❌ Bukan giliranmu!", ephemeral: true });

      const col = parseInt(btn.customId.replace("kl_", ""));
      const row = dropPiece(g.board, col, g.piece[current]);
      if (row === -1) return btn.reply({ content: "❌ Kolom penuh!", ephemeral: true });

      if (checkWin(g.board, g.piece[current])) {
        rc.stop();
        activeGames.delete(cid);
        const fs = require("fs"), path = require("path");
        const EDATA = path.join(__dirname, "../../data/economy.json");
        let econ = {}; try { econ = JSON.parse(fs.readFileSync(EDATA,"utf8")); } catch {}
        if (!econ[current]) econ[current] = { coins: 0 };
        econ[current].coins = (econ[current].coins||0) + 70;
        fs.writeFileSync(EDATA, JSON.stringify(econ,null,2));
        return btn.update({ embeds: [embed(`🏆 <@${current}> **MENANG!** 4 berjajar! 🎉\n\n💰 +70 koin!`)], components: [] });
      }

      if (g.board.every(r => r.every(c => c !== 0))) {
        rc.stop();
        activeGames.delete(cid);
        return btn.update({ embeds: [embed("🤝 **SERI!** Papan penuh!")], components: [] });
      }

      g.turn = g.turn === 1 ? 2 : 1;
      await btn.update({ embeds: [embed()], components: [colRow()] });
    });

    rc.on("end", async (_, r) => { if (r !== "stop") { activeGames.delete(cid); gameMsg.edit({ components: [] }).catch(()=>{}); } });
  },
};
