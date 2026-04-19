# 🤖 Discord Bot Template

Template bot Discord lengkap dengan fitur musik, moderasi, welcome otomatis, dan setup server otomatis!

## ✨ Fitur

### 🎵 Musik
| Perintah | Deskripsi |
|----------|-----------|
| `/play [lagu]` | Putar lagu dari YouTube atau Spotify |
| `/skip` | Skip lagu yang sedang diputar |
| `/stop` | Hentikan musik dan kosongkan antrian |
| `/queue` | Lihat antrian lagu |
| `/nowplaying` | Info lagu yang sedang diputar |

### 🛡️ Moderasi
| Perintah | Deskripsi |
|----------|-----------|
| `/ban [user] [alasan]` | Ban member dari server |
| `/kick [user] [alasan]` | Kick member dari server |
| `/mute [user] [durasi]` | Mute/timeout member |
| `/warn [user] [alasan]` | Beri peringatan ke member |
| `/clear [jumlah]` | Hapus pesan dalam jumlah tertentu |

### ℹ️ Umum
| Perintah | Deskripsi |
|----------|-----------|
| `/help` | Tampilkan semua perintah |
| `/ping` | Cek latensi bot |
| `/serverinfo` | Info lengkap server |
| `/userinfo [user]` | Info lengkap member |

### 👋 Auto Events
- **Welcome Message** — Sambut member baru dengan embed cantik
- **Goodbye Message** — Ucapkan selamat tinggal saat member keluar
- **Auto-Role** — Otomatis beri role Member ke anggota baru

## 🚀 Cara Setup

### 1. Buat Bot Discord
1. Pergi ke [discord.com/developers/applications](https://discord.com/developers/applications)
2. Klik **New Application** → beri nama → **Create**
3. Klik **Bot** di sidebar → **Reset Token** → copy tokennya
4. Aktifkan semua **Privileged Gateway Intents**:
   - ✅ Presence Intent
   - ✅ Server Members Intent
   - ✅ Message Content Intent

### 2. Invite Bot ke Server
1. Di sidebar klik **OAuth2 → URL Generator**
2. Centang: `bot` dan `applications.commands`
3. Di Bot Permissions centang: `Administrator`
4. Copy URL → buka di browser → pilih server → Authorize

### 3. Konfigurasi .env
```bash
# Salin file .env.example menjadi .env
cp .env.example .env
```

Isi file `.env`:
```env
DISCORD_TOKEN=token_bot_kamu
DISCORD_CLIENT_ID=application_id_kamu
DISCORD_GUILD_ID=server_id_kamu
PREFIX=!
```

### 4. Install Dependensi
```bash
npm install
```

### 5. Setup Server Otomatis (Opsional)
Jalankan script ini sekali untuk membuat semua channel dan role secara otomatis:
```bash
node setup.js
```

Ini akan membuat:
- 8 Role (Owner, Admin, Moderator, dll)
- 8 Kategori channel
- 25+ Text channel
- 6 Voice channel

### 6. Jalankan Bot
```bash
npm start
```

## 📁 Struktur File

```
discord-bot/
├── index.js              # File utama bot
├── setup.js              # Script setup server otomatis
├── .env.example          # Template konfigurasi
├── package.json
├── commands/
│   ├── music/            # Command musik
│   │   ├── play.js
│   │   ├── skip.js
│   │   ├── queue.js
│   │   ├── stop.js
│   │   └── nowplaying.js
│   ├── moderation/       # Command moderasi
│   │   ├── ban.js
│   │   ├── kick.js
│   │   ├── mute.js
│   │   ├── warn.js
│   │   └── clear.js
│   └── general/          # Command umum
│       ├── help.js
│       ├── ping.js
│       ├── serverinfo.js
│       └── userinfo.js
├── events/               # Event handler
│   ├── ready.js
│   ├── guildMemberAdd.js
│   └── guildMemberRemove.js
└── utils/
    └── embed.js          # Helper embed Discord
```

## ⚠️ Catatan Penting
- Bot harus punya role dengan **permission yang cukup** di server
- Untuk fitur musik, bot perlu di voice channel yang sama dengan user
- Fitur mute menggunakan Discord Timeout (bukan role mute)
