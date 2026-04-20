require("dotenv").config();
const { Client, GatewayIntentBits } = require("discord.js");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("ready", async () => {
  const guild = client.guilds.cache.get(process.env.DISCORD_GUILD_ID);
  if (!guild) { console.log("Guild not found"); process.exit(1); }

  const channels = guild.channels.cache
    .sort((a, b) => (a.rawPosition ?? 0) - (b.rawPosition ?? 0))
    .map(c => `${c.type === 4 ? "📁 CATEGORY" : "💬 CHANNEL"} | id:${c.id} | pos:${c.rawPosition} | name: ${c.name}`)
    .join("\n");

  console.log(channels);
  process.exit(0);
});

client.login(process.env.DISCORD_TOKEN);
