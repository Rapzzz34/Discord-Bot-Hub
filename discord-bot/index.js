require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Collection,
  Partials,
  REST,
  Routes,
} = require("discord.js");
const fs = require("fs");
const path = require("path");

if (!process.env.DISCORD_TOKEN) {
  console.error("❌ ERROR: DISCORD_TOKEN tidak ditemukan!");
  process.exit(1);
}

// ─── Buat Client ────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// ─── Load Commands ──────────────────────────────────────
client.commands = new Collection();
const slashCommands = [];

const commandFolders = fs.readdirSync(path.join(__dirname, "commands"));
for (const folder of commandFolders) {
  const commandFiles = fs
    .readdirSync(path.join(__dirname, "commands", folder))
    .filter((f) => f.endsWith(".js"));

  for (const file of commandFiles) {
    try {
      const command = require(path.join(__dirname, "commands", folder, file));
      if ("data" in command && "execute" in command) {
        client.commands.set(command.data.name, command);
        slashCommands.push(command.data.toJSON());
        console.log(`✅ Command dimuat: /${command.data.name}`);
      }
    } catch (err) {
      console.log(`⚠️ Gagal load command ${file}: ${err.message}`);
    }
  }
}

// ─── Daftarkan Slash Commands ───────────────────────────
const rest = new REST().setToken(process.env.DISCORD_TOKEN);
(async () => {
  try {
    console.log("⏳ Mendaftarkan slash commands...");
    if (process.env.DISCORD_GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(
          process.env.DISCORD_CLIENT_ID,
          process.env.DISCORD_GUILD_ID
        ),
        { body: slashCommands }
      );
      console.log(`✅ ${slashCommands.length} slash commands terdaftar!`);
    }
  } catch (error) {
    console.error("❌ Gagal daftarkan commands:", error.message);
  }
})();

// ─── Load Events ────────────────────────────────────────
const eventFiles = fs
  .readdirSync(path.join(__dirname, "events"))
  .filter((f) => f.endsWith(".js"));

for (const file of eventFiles) {
  const event = require(path.join(__dirname, "events", file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
  console.log(`✅ Event dimuat: ${event.name}`);
}

// ─── Handle Interaksi ───────────────────────────────────
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction, client);
  } catch (error) {
    console.error(`❌ Error /${interaction.commandName}:`, error.message);
    const msg = { content: "❌ Terjadi error saat menjalankan perintah!", ephemeral: true };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(msg);
    } else {
      await interaction.reply(msg);
    }
  }
});

// ─── Login Bot ──────────────────────────────────────────
client.login(process.env.DISCORD_TOKEN);
