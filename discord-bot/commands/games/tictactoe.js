const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../../data/economy.json");

const active = new Map();
module.exports.active = active;

function cekMenang(b) {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for(const [a,bb,c] of lines) if(b[a]&&b[a]===b[bb]&&b[a]===b[c]) return b[a];
  return null;
}
function buildBoard(g) {
  const simbol = { X:"❌", O:"⭕", null:"⬜" };
  const rows = [];
  for(let r=0;r<3;r++) {
    const row = new ActionRowBuilder();
    for(let c=0;c<3;c++) {
      const i=r*3+c;
      row.addComponents(new ButtonBuilder()
        .setCustomId(`ttt_${i}_${g.id}`)
        .setLabel(g.board[i]||" ")
        .setEmoji(simbol[g.board[i]])
        .setStyle(g.board[i]==="X"?ButtonStyle.Danger:g.board[i]==="O"?ButtonStyle.Primary:ButtonStyle.Secondary)
        .setDisabled(!!g.board[i]||g.selesai)
      );
    }
    rows.push(row);
  }
  return rows;
}

module.exports = {
  active,
  data: new SlashCommandBuilder()
    .setName("tictactoe")
    .setDescription("⭕ Main Tic Tac Toe lawan user lain!")
    .addUserOption(o=>o.setName("lawan").setDescription("User yang diajak main").setRequired(true))
    .addIntegerOption(o=>o.setName("taruhan").setDescription("Taruhan koin (0 = gratis)").setMinValue(0).setMaxValue(2000)),

  async handleMove(interaction, idx, gameId) {
    const g = active.get(gameId);
    if (!g) return interaction.reply({content:"❌ Game sudah selesai!",ephemeral:true});
    if (interaction.user.id !== g.giliran)
      return interaction.reply({content:`❌ Bukan giliranmu! Tunggu **${interaction.guild.members.cache.get(g.giliran)?.displayName}**`,ephemeral:true});
    if (g.board[idx]) return interaction.reply({content:"❌ Kotak sudah terisi!",ephemeral:true});

    g.board[idx] = g.giliran===g.p1 ? "X":"O";
    const menang = cekMenang(g.board);
    const seri   = !menang && g.board.every(b=>b);
    g.selesai    = !!(menang||seri);

    let desc = `Giliran: <@${g.giliran===g.p1?g.p2:g.p1}> (${g.giliran===g.p1?"⭕":"❌"})`;
    let color = 0x5865f2;
    if(menang) {
      color = 0x57f287; desc = `🎉 **<@${g.giliran}> MENANG!**`;
      if(g.taruhan>0) {
        let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
        data[g.giliran].coins=(data[g.giliran].coins||0)+g.taruhan;
        const loser = g.giliran===g.p1?g.p2:g.p1;
        data[loser].coins=Math.max(0,(data[loser].coins||0)-g.taruhan);
        fs.writeFileSync(DATA,JSON.stringify(data,null,2));
        desc += `\n+**${g.taruhan} koin** dari <@${loser}>`;
      }
      active.delete(gameId);
    } else if(seri) {
      color=0xfee75c; desc="🤝 **SERI!**"; active.delete(gameId);
    } else {
      g.giliran = g.giliran===g.p1?g.p2:g.p1;
    }
    await interaction.update({
      embeds:[new EmbedBuilder().setColor(color).setTitle("⭕❌ TIC TAC TOE")
        .setDescription(`❌ = <@${g.p1}> | ⭕ = <@${g.p2}>\n\n${desc}`)],
      components: buildBoard(g),
    });
  },

  async execute(interaction) {
    const lawan   = interaction.options.getUser("lawan");
    const taruhan = interaction.options.getInteger("taruhan")||0;
    if(lawan.id===interaction.user.id) return interaction.reply({content:"❌ Masa lawan diri sendiri 😅",ephemeral:true});
    if(lawan.bot) return interaction.reply({content:"❌ Nggak bisa lawan bot!",ephemeral:true});

    if(taruhan>0) {
      let data={}; try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
      if((data[interaction.user.id]?.coins||0)<taruhan||(data[lawan.id]?.coins||0)<taruhan)
        return interaction.reply({content:"❌ Salah satu pemain koin nggak cukup!",ephemeral:true});
    }

    const gameId = `${interaction.user.id}_${Date.now()}`;
    const g = { id:gameId, p1:interaction.user.id, p2:lawan.id, board:Array(9).fill(null), giliran:interaction.user.id, taruhan, selesai:false };
    active.set(gameId, g);

    await interaction.reply({
      embeds:[new EmbedBuilder().setColor(0x5865f2).setTitle("⭕❌ TIC TAC TOE")
        .setDescription(`❌ = <@${g.p1}> | ⭕ = <@${g.p2}>\n\nGiliran: <@${g.p1}> (❌)${taruhan?`\nTaruhan: **${taruhan} koin**`:""}`)],
      components: buildBoard(g),
    });
    setTimeout(()=>active.delete(gameId), 10*60*1000);
  },
};
