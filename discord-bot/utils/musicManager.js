const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  getVoiceConnection,
} = require("@discordjs/voice");
const play = require("play-dl");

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

async function addSong(guildId, voiceChannel, textChannel, query) {
  const queue = getQueue(guildId);
  queue.textChannel = textChannel;

  let songInfo;
  try {
    if (play.yt_validate(query) === "video") {
      const info = await play.video_info(query);
      songInfo = {
        title: info.video_details.title,
        url: info.video_details.url,
        duration: info.video_details.durationRaw,
        thumbnail: info.video_details.thumbnails?.[0]?.url,
        requestedBy: null,
      };
    } else {
      const results = await play.search(query, { limit: 1 });
      if (!results || results.length === 0) return null;
      songInfo = {
        title: results[0].title,
        url: results[0].url,
        duration: results[0].durationRaw,
        thumbnail: results[0].thumbnails?.[0]?.url,
        requestedBy: null,
      };
    }
  } catch (err) {
    console.error("Error fetching song:", err.message);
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
    queue.player = createAudioPlayer();
    connection.subscribe(queue.player);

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
      console.error("Player error:", err.message);
      queue.songs.shift();
      if (queue.songs.length > 0) playSong(guildId);
    });

    await playSong(guildId);
  }

  return songInfo;
}

async function playSong(guildId) {
  const queue = getQueue(guildId);
  if (!queue.songs.length || !queue.connection) return;

  const song = queue.songs[0];
  try {
    const stream = await play.stream(song.url, { quality: 2 });
    const resource = createAudioResource(stream.stream, {
      inputType: stream.type,
    });
    queue.player.play(resource);
    queue.playing = true;
  } catch (err) {
    console.error("Error playing song:", err.message);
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
