const { ActivityType } = require("discord.js");

module.exports = {
  name: "ready",
  once: true,
  async execute(client) {
    console.log(`\n✅ Bot berhasil login sebagai: ${client.user.tag}`);
    console.log(`📊 Melayani ${client.guilds.cache.size} server`);
    console.log(`👥 Total ${client.users.cache.size} user\n`);

    // Set status bot berputar
    const statuses = [
      { name: "🎵 Musik bareng kalian!", type: ActivityType.Listening },
      { name: "🛡️ Menjaga server...", type: ActivityType.Watching },
      { name: "/help untuk bantuan", type: ActivityType.Playing },
      { name: "👥 Komunitas Discord", type: ActivityType.Watching },
    ];

    let i = 0;
    setInterval(() => {
      const status = statuses[i % statuses.length];
      client.user.setPresence({
        activities: [{ name: status.name, type: status.type }],
        status: "online",
      });
      i++;
    }, 10000);

    // Stats channel — update tiap 10 menit
    const { updateStats }  = require("../commands/admin/statschannel");
    const { loadConfig }   = require("../utils/config");
    setInterval(async () => {
      for (const guild of client.guilds.cache.values()) {
        const cfg = loadConfig(guild.id);
        if (cfg.statsChannel) await updateStats(guild, cfg);
      }
    }, 10 * 60 * 1000);
  },
};
