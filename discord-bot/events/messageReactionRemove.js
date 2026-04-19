const { getConfig } = require("../utils/config");

module.exports = {
  name: "messageReactionRemove",
  async execute(reaction, user, client) {
    if (user.bot) return;
    if (reaction.partial) { try { await reaction.fetch(); } catch { return; } }

    const guild  = reaction.message.guild;
    if (!guild) return;
    const config = getConfig(guild.id);
    if (!config.reactionRoles) return;

    const msgId = reaction.message.id;
    const data  = config.reactionRoles[msgId];
    if (!data) return;

    const emoji = reaction.emoji.toString();
    const pair  = data.pairs.find(p => p.emoji === emoji);
    if (!pair) return;

    try {
      const member = await guild.members.fetch(user.id);
      await member.roles.remove(pair.roleId);
    } catch (e) { console.error("reactionRemove:", e.message); }
  },
};
