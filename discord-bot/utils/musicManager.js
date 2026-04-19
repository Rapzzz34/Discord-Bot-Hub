const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  StreamType,
  NoSubscriberBehavior,
} = require("@discordjs/voice");
const { spawn } = require("child_process");

const queues = new Map();

function getQueue(guildId) {
  if (!queues.has(guildId)) {
    queues.set(guildId, {
      songs: [],
      player: null,
      connection: null,
      textChannel: null,
      playing: false,
    });
  }
  return queues.get(guildId);
}

async function searchYoutube(query) {
  return new Promise((resolve, reject) => {
    const isUrl = query.startsWith("http://") || query.startsWith("https://");
    const searchQuery = isUrl ? query : `ytsearch1:${query}`;

    const args = [
      "--no-playlist",
      "--print", "title",
      "--print", "webpage_url",
      "--print", "duration_string",
      "--print", "thumbnail",
      searchQuery,
    ];

    const proc = spawn("yt-dlp", args);
    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));

    proc.on("close", (code) => {
      const lines = stdout.trim().split("\n").filter(Boolean);
      if (lines.length >= 2) {
        resolve({
          title: lines[0],
          url: lines[1],
          duration: lines[2] || "?",
          thumbnail: lines[3] || null,
        });
      } else {
        reject(new Error("Lagu tidak ditemukan"));
      }
    });

    proc.on("error", reject);
    setTimeout(() => { proc.kill(); reject(new Error("Timeout")); }, 15000);
  });
}

async function getStreamUrl(videoUrl) {
  return new Promise((resolve, reject) => {
    const args = [
      "--no-playlist",
      "-f", "bestaudio/best",
      "--get-url",
      videoUrl,
    ];

    const proc = spawn("yt-dlp", args);
    let stdout = "";

    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.on("close", () => {
      const url = stdout.trim().split("\n")[0];
      if (url && url.startsWith("http")) {
        resolve(url);
      } else {
        reject(new Error("Gagal dapat URL stream"));
      }
    });
    proc.on("error", reject);
    setTimeout(() => { proc.kill(); reject(new Error("Timeout")); }, 15000);
  });
}

async function addSong(guildId, voiceChannel, textChannel, query) {
  const queue = getQueue(guildId);
  queue.textChannel = textChannel;

  let songInfo;
  try {
    songInfo = await searchYoutube(query);
  } catch (err) {
    console.error("Error mencari lagu:", err.message);
    return null;
  }

  queue.songs.push(songInfo);

  if (!queue.connection) {
    const connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
    });
    queue.connection = connection;

    queue.player = createAudioPlayer({
      behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
    });
    connection.subscribe(queue.player);

    // Logging state player
    queue.player.on("stateChange", (oldState, newState) => {
      console.log(`🎛️ Player: ${oldState.status} → ${newState.status}`);
    });

    queue.player.on(AudioPlayerStatus.Idle, () => {
      queue.songs.shift();
      if (queue.songs.length > 0) {
        playSong(guildId);
      } else {
        queue.playing = false;
        queue.connection?.destroy();
        queue.connection = null;
        queues.delete(guildId);
      }
    });

    queue.player.on("error", (err) => {
      console.error("❌ Player error:", err.message);
      queue.songs.shift();
      if (queue.songs.length > 0) playSong(guildId);
    });

    // Tunggu koneksi voice benar-benar siap sebelum mulai putar
    try {
      await entersState(connection, VoiceConnectionStatus.Ready, 15_000);
      console.log("✅ Voice connection Ready!");
    } catch (err) {
      console.error("❌ Voice connection gagal Ready:", err.message);
      connection.destroy();
      queue.connection = null;
      queues.delete(guildId);
      return songInfo;
    }

    await playSong(guildId);
  }

  return songInfo;
}

async function playSong(guildId) {
  const queue = getQueue(guildId);
  if (!queue.songs.length || !queue.connection) return;

  const song = queue.songs[0];
  try {
    console.log(`🎵 Memuat: ${song.title}`);
    const streamUrl = await getStreamUrl(song.url);
    console.log(`✅ Stream URL didapat`);

    // Output OggOpus — encode pakai libopus ffmpeg langsung, paling kompatibel
    const ffmpeg = spawn("ffmpeg", [
      "-reconnect", "1",
      "-reconnect_streamed", "1",
      "-reconnect_delay_max", "5",
      "-i", streamUrl,
      "-vn",
      "-acodec", "libopus",
      "-b:a", "128k",
      "-ar", "48000",
      "-ac", "2",
      "-f", "ogg",
      "pipe:1",
    ], { stdio: ["ignore", "pipe", "pipe"] });

    ffmpeg.stderr.on("data", (data) => {
      const msg = data.toString();
      if (msg.includes("error") && !msg.includes("speed=")) {
        console.error("FFmpeg:", msg.trim().slice(0, 200));
      }
    });

    ffmpeg.on("error", (err) => console.error("FFmpeg spawn error:", err.message));

    const resource = createAudioResource(ffmpeg.stdout, {
      inputType: StreamType.OggOpus,
    });

    queue.player.play(resource);
    queue.playing = true;
    console.log(`▶️ Memutar: ${song.title}`);
  } catch (err) {
    console.error("Error play song:", err.message);
    queue.songs.shift();
    if (queue.songs.length > 0) playSong(guildId);
  }
}

function skipSong(guildId) {
  const queue = queues.get(guildId);
  if (!queue || !queue.player) return false;
  queue.player.stop();
  return true;
}

function stopQueue(guildId) {
  const queue = queues.get(guildId);
  if (!queue) return false;
  queue.songs = [];
  queue.player?.stop();
  queue.connection?.destroy();
  queues.delete(guildId);
  return true;
}

function getQueueInfo(guildId) {
  return queues.get(guildId) || null;
}

module.exports = { addSong, skipSong, stopQueue, getQueueInfo };
