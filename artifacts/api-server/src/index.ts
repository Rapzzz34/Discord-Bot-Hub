import app from "./app";
import { logger } from "./lib/logger";
import { spawn } from "child_process";
import path from "path";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

// ── Jalankan Discord Bot di production ─────────────────────
if (process.env.NODE_ENV === "production") {
  const workspaceRoot = path.resolve(__dirname, "../../..");
  const botDir        = path.join(workspaceRoot, "discord-bot");
  const botEntry      = path.join(botDir, "index.js");

  function startBot() {
    logger.info("🤖 Menjalankan Discord Bot...");
    const bot = spawn(process.execPath, [botEntry], {
      cwd:   botDir,
      env:   { ...process.env, PORT: "3001" },
      stdio: "inherit",
    });
    bot.on("exit", (code) => {
      logger.warn(`Discord Bot mati (code ${code}), restart dalam 5 detik...`);
      setTimeout(startBot, 5000);
    });
    bot.on("error", (err) => {
      logger.error({ err }, "Discord Bot gagal start");
      setTimeout(startBot, 5000);
    });
  }

  startBot();
}
