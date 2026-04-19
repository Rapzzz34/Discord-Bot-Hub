import { useState } from "react";

const sections = [
  { id: "overview", label: "📋 Overview", icon: "📋" },
  { id: "channels", label: "📢 Channels", icon: "📢" },
  { id: "roles", label: "👑 Roles", icon: "👑" },
  { id: "bots", label: "🤖 Bots", icon: "🤖" },
  { id: "welcome", label: "👋 Welcome", icon: "👋" },
  { id: "rules", label: "📜 Rules", icon: "📜" },
  { id: "tips", label: "💡 Tips", icon: "💡" },
];

const channels = [
  {
    category: "📌 INFORMASI",
    color: "hsl(235 86% 65%)",
    list: [
      { name: "📢│pengumuman", desc: "Pengumuman resmi dari admin & moderator" },
      { name: "📜│rules", desc: "Peraturan server yang wajib dipatuhi semua member" },
      { name: "🎉│giveaway", desc: "Info giveaway dan hadiah menarik" },
      { name: "📰│berita", desc: "Update berita terkini seputar topik server" },
    ],
  },
  {
    category: "💬 OBROLAN",
    color: "hsl(142 71% 45%)",
    list: [
      { name: "💬│general", desc: "Obrolan umum untuk semua member" },
      { name: "😂│meme", desc: "Kirim meme lucu dan hiburan" },
      { name: "🖼️│media", desc: "Share foto, video, dan konten menarik" },
      { name: "🌏│off-topic", desc: "Topik apapun yang tidak masuk kategori lain" },
    ],
  },
  {
    category: "🎵 MUSIK",
    color: "hsl(38 92% 60%)",
    list: [
      { name: "🎵│music-bot", desc: "Perintah bot musik — play, skip, queue" },
      { name: "🎶│request-lagu", desc: "Request lagu favoritmu di sini" },
      { name: "📻│playlist", desc: "Share playlist favoritmu" },
    ],
  },
  {
    category: "🎮 GAMING",
    color: "hsl(271 91% 65%)",
    list: [
      { name: "🎮│gaming-chat", desc: "Obrolan seputar game favorit" },
      { name: "🏆│leaderboard", desc: "Papan skor dan ranking member" },
      { name: "🔍│cari-squad", desc: "Cari teman main bareng" },
    ],
  },
  {
    category: "🤝 KOMUNITAS",
    color: "hsl(328 86% 65%)",
    list: [
      { name: "👋│perkenalan", desc: "Perkenalkan dirimu ke seluruh member" },
      { name: "🎂│ulang-tahun", desc: "Ucapkan selamat ulang tahun ke member" },
      { name: "🌟│showcase", desc: "Pamerkan karya, achievement, atau keahlianmu" },
    ],
  },
  {
    category: "🔊 VOICE CHANNELS",
    color: "hsl(180 70% 50%)",
    list: [
      { name: "🔊│General Voice", desc: "Ngobrol santai bareng semua member" },
      { name: "🎵│Music Lounge", desc: "Dengerin musik bareng-bareng" },
      { name: "🎮│Gaming Room 1", desc: "Main game bareng squad" },
      { name: "🎮│Gaming Room 2", desc: "Room gaming tambahan" },
      { name: "📚│Study Room", desc: "Fokus belajar bareng (no mic)" },
    ],
  },
];

const roles = [
  { emoji: "👑", name: "Owner", color: "#FFD700", desc: "Pemilik server — kendali penuh", level: 10 },
  { emoji: "⚙️", name: "Admin", color: "#FF4444", desc: "Pengelola server & pengambil keputusan", level: 9 },
  { emoji: "🛡️", name: "Moderator", color: "#FF6B35", desc: "Menjaga ketertiban & keamanan server", level: 8 },
  { emoji: "🌟", name: "Senior Member", color: "#7289DA", desc: "Member setia dengan kontribusi tinggi", level: 6 },
  { emoji: "⭐", name: "Member Aktif", color: "#5865F2", desc: "Member yang aktif berpartisipasi", level: 4 },
  { emoji: "🤖", name: "Bot", color: "#5865F2", desc: "Bot resmi server", level: 3 },
  { emoji: "✅", name: "Verified", color: "#57F287", desc: "Member yang sudah diverifikasi", level: 2 },
  { emoji: "👤", name: "Member", color: "#99AAB5", desc: "Member baru yang bergabung", level: 1 },
];

const bots = [
  {
    name: "MEE6",
    emoji: "🤖",
    category: "Moderasi & Level",
    color: "hsl(0 0% 100% / 0.1)",
    border: "hsl(235 86% 65%)",
    features: [
      "⚡ Auto-moderasi & filter pesan",
      "📊 Sistem level & XP otomatis",
      "👋 Pesan welcome/goodbye custom",
      "⏰ Scheduled messages",
      "🎮 Slash commands",
    ],
    commands: [
      { cmd: "!rank", desc: "Lihat rank kamu" },
      { cmd: "!leaderboard", desc: "Papan skor level" },
      { cmd: "!warn @user", desc: "Peringatkan member" },
      { cmd: "!mute @user", desc: "Diam-kan member" },
    ],
    invite: "https://mee6.xyz/",
    badge: "POPULER",
  },
  {
    name: "Rythm / Chip",
    emoji: "🎵",
    category: "Bot Musik",
    color: "hsl(0 0% 100% / 0.1)",
    border: "hsl(38 92% 60%)",
    features: [
      "🎵 Putar musik dari YouTube & Spotify",
      "📋 Sistem antrian lagu (queue)",
      "⏭️ Skip, pause, resume, loop",
      "🔊 Kontrol volume",
      "🎤 Lyrics lagu real-time",
    ],
    commands: [
      { cmd: "!play [lagu]", desc: "Putar lagu" },
      { cmd: "!skip", desc: "Skip lagu" },
      { cmd: "!queue", desc: "Lihat antrian" },
      { cmd: "!loop", desc: "Ulang lagu" },
    ],
    invite: "https://jmusicbot.com/",
    badge: "MUSIK",
  },
  {
    name: "Carl-bot",
    emoji: "🔧",
    category: "Utilitas & Auto-role",
    color: "hsl(0 0% 100% / 0.1)",
    border: "hsl(142 71% 45%)",
    features: [
      "🎭 Reaction roles otomatis",
      "📌 Pesan sticky (pinned)",
      "📊 Auto-moderasi canggih",
      "📝 Custom commands",
      "📈 Logging aktivitas server",
    ],
    commands: [
      { cmd: "!role add", desc: "Tambah reaction role" },
      { cmd: "!autorole", desc: "Set role otomatis" },
      { cmd: "!logs", desc: "Lihat log server" },
      { cmd: "!tag [nama]", desc: "Custom command tag" },
    ],
    invite: "https://carl.gg/",
    badge: "UTILITAS",
  },
  {
    name: "Dyno",
    emoji: "🦕",
    category: "Moderasi Lengkap",
    color: "hsl(0 0% 100% / 0.1)",
    border: "hsl(271 91% 65%)",
    features: [
      "🛡️ Anti-spam & anti-raid",
      "⏲️ Tempmute & tempban",
      "📊 Dashboard web lengkap",
      "🔔 Notifikasi custom",
      "📝 AFK status system",
    ],
    commands: [
      { cmd: "?ban @user", desc: "Ban member" },
      { cmd: "?kick @user", desc: "Kick member" },
      { cmd: "?tempmute", desc: "Mute sementara" },
      { cmd: "?afk [alasan]", desc: "Set status AFK" },
    ],
    invite: "https://dyno.gg/",
    badge: "MODERASI",
  },
  {
    name: "Statbot",
    emoji: "📊",
    category: "Statistik & Analytics",
    color: "hsl(0 0% 100% / 0.1)",
    border: "hsl(180 70% 50%)",
    features: [
      "📈 Statistik server real-time",
      "👥 Counter member live",
      "📊 Grafik aktivitas harian",
      "🏆 Most active members",
      "📉 Channel activity stats",
    ],
    commands: [
      { cmd: "/stats server", desc: "Stat server" },
      { cmd: "/stats user", desc: "Stat personal" },
      { cmd: "/top", desc: "Member teraktif" },
    ],
    invite: "https://statbot.net/",
    badge: "STATS",
  },
  {
    name: "Ticket Tool",
    emoji: "🎫",
    category: "Support Ticket",
    color: "hsl(0 0% 100% / 0.1)",
    border: "hsl(328 86% 65%)",
    features: [
      "🎫 Sistem tiket support",
      "📝 Form tiket custom",
      "👨‍💼 Assign staff ke tiket",
      "📁 Transcript tiket",
      "🔔 Notifikasi tiket baru",
    ],
    commands: [
      { cmd: "/ticket new", desc: "Buat tiket baru" },
      { cmd: "/ticket close", desc: "Tutup tiket" },
      { cmd: "/ticket add @user", desc: "Tambah user ke tiket" },
    ],
    invite: "https://tickettool.xyz/",
    badge: "SUPPORT",
  },
];

const welcomeConfig = {
  message: `✨ **Selamat datang di server!** ✨

Halo {user.mention}! 👋

Senang banget kamu bergabung di **{server.name}**!

📋 **Langkah pertama:**
> 1️⃣ Baca peraturan di #📜│rules
> 2️⃣ Pilih role di #🎭│pilih-role
> 3️⃣ Perkenalkan diri di #👋│perkenalan
> 4️⃣ Mulai ngobrol di #💬│general

🎉 Kamu adalah member ke-**{server.memberCount}**!

Semoga betah ya! ✨`,
};

const rules = [
  { num: "1️⃣", title: "Hormati Sesama Member", desc: "Perlakukan semua orang dengan sopan dan hormat. Tidak ada tempat untuk bullying, diskriminasi, atau ucapan kebencian di server ini." },
  { num: "2️⃣", title: "No Spam & Flood", desc: "Dilarang spam pesan, karakter berulang, atau banjiri chat. Gunakan channel yang sesuai untuk setiap topik." },
  { num: "3️⃣", title: "No NSFW Content", desc: "Konten dewasa, kekerasan, atau grafis secara eksplisit dilarang keras di semua channel." },
  { num: "4️⃣", title: "No Self-Promotion", desc: "Dilarang promosi server lain, link ajakan, atau konten komersial tanpa izin admin." },
  { num: "5️⃣", title: "Gunakan Channel yang Tepat", desc: "Kirim pesan ke channel yang sesuai. Musik di channel musik, gaming di channel gaming, dll." },
  { num: "6️⃣", title: "Patuhi Discord TOS", desc: "Semua member wajib mematuhi Terms of Service Discord. Pelanggaran bisa berujung ban permanen." },
  { num: "7️⃣", title: "No Impersonasi", desc: "Dilarang berpura-pura menjadi admin, moderator, atau member lain dengan tujuan menipu." },
  { num: "8️⃣", title: "Jaga Privasi", desc: "Jangan share informasi pribadi orang lain tanpa izin. Hormati privasi setiap member." },
];

const tips = [
  { icon: "🎨", title: "Custom Status", desc: "Set status custom kamu dengan emoji dan teks unik dari Profile Settings > Custom Status" },
  { icon: "🔔", title: "Notification Settings", desc: "Atur notifikasi per-channel agar tidak terganggu. Klik kanan channel > Notification Settings" },
  { icon: "📱", title: "Mobile App", desc: "Unduh Discord mobile untuk tetap terhubung kapanpun. Tersedia di iOS dan Android" },
  { icon: "🎙️", name: "Push to Talk", desc: "Aktifkan Push-to-Talk di Voice Settings untuk pengalaman voice chat yang lebih baik" },
  { icon: "🌙", title: "Dark Mode", desc: "Aktifkan dark mode di Appearance Settings untuk kenyamanan mata di malam hari" },
  { icon: "⌨️", title: "Keyboard Shortcuts", desc: "Gunakan Ctrl+K untuk cari channel, Ctrl+/ untuk lihat semua shortcut" },
  { icon: "🤝", title: "Invite Teman", desc: "Ajak teman bergabung dengan link invite dari Server Settings > Invites" },
  { icon: "🏷️", title: "Server Boost", desc: "Boost server untuk unlock fitur eksklusif seperti audio quality lebih baik dan custom invite link" },
];

export default function App() {
  const [activeSection, setActiveSection] = useState("overview");
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCmd = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1500);
  };

  return (
    <div className="min-h-screen">
      {/* Hero Header */}
      <header className="relative overflow-hidden border-b border-border/50">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(235_86%_25%/0.4)] via-transparent to-[hsl(271_91%_25%/0.3)]" />
        <div className="relative max-w-6xl mx-auto px-4 py-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="text-5xl">⚡</span>
            <h1 className="text-5xl font-black text-blurple">Discord Server</h1>
            <span className="text-5xl">⚡</span>
          </div>
          <p className="text-2xl font-bold text-foreground mb-2">Panduan Setup Server Terlengkap</p>
          <p className="text-muted-foreground text-base max-w-2xl mx-auto">
            🎉 Semua yang kamu butuhkan untuk membangun server Discord yang keren, aktif, dan well-managed!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            {["🤖 Bot Siap Pakai", "📢 Struktur Channel", "👑 Sistem Role", "👋 Welcome Setup", "📜 Template Rules"].map(tag => (
              <span key={tag} className="px-3 py-1 rounded-full text-sm font-semibold bg-card border border-border text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Navigation Tabs */}
        <nav className="flex flex-wrap gap-2 mb-8 p-1.5 bg-card rounded-xl border border-border">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => setActiveSection(s.id)}
              className={`flex-1 min-w-fit px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                activeSection === s.id
                  ? "badge-blurple text-white shadow-lg"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        {/* OVERVIEW SECTION */}
        {activeSection === "overview" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-blurple mb-2">📋 Overview Server</h2>
              <p className="text-muted-foreground">Panduan lengkap membangun server Discord yang profesional</p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {[
                { icon: "🏗️", title: "Struktur Rapi", desc: "Buat kategori & channel yang terorganisir agar member mudah navigasi", color: "hsl(235 86% 65%)" },
                { icon: "🛡️", title: "Moderasi Kuat", desc: "Gunakan bot moderasi untuk jaga server tetap aman & nyaman", color: "hsl(142 71% 45%)" },
                { icon: "🎉", title: "Komunitas Aktif", desc: "Event rutin, giveaway, dan program member untuk jaga keaktifan", color: "hsl(271 91% 65%)" },
                { icon: "🤖", title: "Bot Berkualitas", desc: "Setup bot yang tepat untuk musik, level, welcome, dan utilitas", color: "hsl(38 92% 60%)" },
                { icon: "🎭", title: "Sistem Role", desc: "Role yang jelas memberi struktur dan motivasi untuk member", color: "hsl(328 86% 65%)" },
                { icon: "💎", title: "Server Boost", desc: "Dorong member untuk boost server demi fitur eksklusif", color: "hsl(180 70% 50%)" },
              ].map((item) => (
                <div key={item.title} className="card-hover bg-card border border-border rounded-xl p-5" style={{ borderTop: `3px solid ${item.color}` }}>
                  <div className="text-3xl mb-3">{item.icon}</div>
                  <h3 className="font-bold text-foreground mb-1">{item.title}</h3>
                  <p className="text-muted-foreground text-sm">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="text-xl font-black text-blurple mb-4">🚀 Quick Start Checklist</h3>
              <div className="grid md:grid-cols-2 gap-3">
                {[
                  "✅ Buat server Discord baru",
                  "✅ Setup kategori & channel",
                  "✅ Buat role hierarchy",
                  "✅ Invite bot MEE6 / Dyno",
                  "✅ Setup bot musik",
                  "✅ Konfigurasi pesan welcome",
                  "✅ Tulis rules server",
                  "✅ Setup reaction roles",
                  "✅ Atur permission tiap channel",
                  "✅ Invite teman & promosikan server",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-foreground bg-secondary/30 rounded-lg px-3 py-2">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-r from-[hsl(235_86%_20%/0.5)] to-[hsl(271_91%_20%/0.5)] border border-[hsl(235_86%_65%/0.3)] rounded-xl p-6">
              <div className="flex items-start gap-4">
                <span className="text-4xl">💡</span>
                <div>
                  <h3 className="text-lg font-bold text-foreground mb-2">Tips dari Pro Discord Admin</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Server Discord yang sukses bukan soal punya banyak channel atau bot — tapi soal <strong className="text-foreground">komunitas yang terlibat aktif</strong>. 
                    Mulai dengan server yang sederhana, dengarkan feedback member, dan berkembang secara organik. 
                    Quality over quantity selalu! ⭐
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHANNELS SECTION */}
        {activeSection === "channels" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-blurple mb-2">📢 Struktur Channel</h2>
              <p className="text-muted-foreground">Organisasi channel yang rapi untuk navigasi yang mudah</p>
            </div>
            {channels.map((cat) => (
              <div key={cat.category} className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-3 flex items-center gap-2" style={{ borderLeft: `4px solid ${cat.color}`, background: `${cat.color}18` }}>
                  <span className="font-black text-sm tracking-widest" style={{ color: cat.color }}>{cat.category}</span>
                </div>
                <div className="divide-y divide-border/50">
                  {cat.list.map((ch) => (
                    <div key={ch.name} className="flex items-center gap-3 px-5 py-3 hover:bg-secondary/20 transition-colors">
                      <span className="text-muted-foreground font-mono text-sm w-48 shrink-0 text-foreground font-medium">{ch.name}</span>
                      <span className="text-muted-foreground text-sm">— {ch.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ROLES SECTION */}
        {activeSection === "roles" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-blurple mb-2">👑 Sistem Role</h2>
              <p className="text-muted-foreground">Hierarki role yang jelas untuk struktur server yang profesional</p>
            </div>

            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="p-4 border-b border-border bg-secondary/20">
                <p className="text-sm text-muted-foreground text-center">🔺 Semakin tinggi di daftar = semakin tinggi permission-nya</p>
              </div>
              <div className="divide-y divide-border/50">
                {roles.map((role) => (
                  <div key={role.name} className="flex items-center gap-4 px-5 py-4 hover:bg-secondary/20 transition-colors">
                    <span className="text-2xl">{role.emoji}</span>
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: role.color, boxShadow: `0 0 8px ${role.color}80` }} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-bold text-foreground" style={{ color: role.color }}>{role.name}</span>
                        {role.name === "Bot" && <span className="bot-tag text-white">BOT</span>}
                      </div>
                      <p className="text-muted-foreground text-sm">{role.desc}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {Array.from({ length: Math.min(role.level, 10) }).map((_, i) => (
                        <div key={i} className="w-1.5 h-4 rounded-sm" style={{ backgroundColor: i < role.level ? role.color : "hsl(230 25% 18%)", opacity: i < role.level ? 1 : 0.3 }} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-card border border-border rounded-xl p-5">
                <h3 className="font-bold text-foreground mb-3">🎭 Reaction Roles Setup</h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>1️⃣ Invite Carl-bot ke server kamu</p>
                  <p>2️⃣ Pergi ke dashboard carl.gg</p>
                  <p>3️⃣ Klik <strong className="text-foreground">Reaction Roles</strong></p>
                  <p>4️⃣ Buat panel dengan role dan emoji</p>
                  <p>5️⃣ Kirim ke channel #pilih-role</p>
                  <p>✅ Member tinggal klik emoji = dapat role!</p>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-5">
                <h3 className="font-bold text-foreground mb-3">⚡ Auto-Role Setup</h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>1️⃣ Gunakan Carl-bot atau MEE6</p>
                  <p>2️⃣ Pergi ke dashboard bot</p>
                  <p>3️⃣ Cari menu <strong className="text-foreground">Auto-Role</strong></p>
                  <p>4️⃣ Set role yang diberikan ke member baru</p>
                  <p>5️⃣ Biasanya role "Member" atau "Verified"</p>
                  <p>✅ Member baru langsung dapat role!</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BOTS SECTION */}
        {activeSection === "bots" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-blurple mb-2">🤖 Rekomendasi Bot</h2>
              <p className="text-muted-foreground">Bot-bot terbaik yang wajib ada di server kamu</p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {bots.map((bot) => (
                <div key={bot.name} className="card-hover bg-card border border-border rounded-xl overflow-hidden" style={{ borderTop: `3px solid ${bot.border}` }}>
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{bot.emoji}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-black text-foreground text-lg">{bot.name}</h3>
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white" style={{ backgroundColor: bot.border }}>{bot.badge}</span>
                          </div>
                          <p className="text-muted-foreground text-xs">{bot.category}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="online-dot w-2 h-2 rounded-full" />
                        <span className="text-xs text-[hsl(142_71%_45%)]">Online</span>
                      </div>
                    </div>

                    <div className="mb-4">
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">✨ Fitur Unggulan</p>
                      <div className="space-y-1">
                        {bot.features.map((f) => (
                          <p key={f} className="text-sm text-foreground">{f}</p>
                        ))}
                      </div>
                    </div>

                    <div className="mb-4">
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">⌨️ Perintah Utama</p>
                      <div className="grid grid-cols-1 gap-1">
                        {bot.commands.map((c) => (
                          <button
                            key={c.cmd}
                            onClick={() => copyCmd(c.cmd)}
                            className="flex items-center gap-2 text-left hover:bg-secondary/40 rounded-lg px-2 py-1.5 transition-colors group"
                          >
                            <code className="text-xs font-mono text-[hsl(235_86%_75%)] bg-secondary/50 px-2 py-0.5 rounded">{c.cmd}</code>
                            <span className="text-xs text-muted-foreground">{c.desc}</span>
                            <span className="ml-auto text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                              {copiedCmd === c.cmd ? "✅ Copied!" : "📋 Copy"}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <a
                      href={bot.invite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full text-center py-2.5 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 hover:scale-[1.02]"
                      style={{ background: `linear-gradient(135deg, ${bot.border}, hsl(235 86% 65%))` }}
                    >
                      🔗 Invite {bot.name} ke Server
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WELCOME SECTION */}
        {activeSection === "welcome" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-blurple mb-2">👋 Setup Welcome Message</h2>
              <p className="text-muted-foreground">Sambut member baru dengan pesan yang berkesan!</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-5">
                <h3 className="font-bold text-foreground mb-4">📝 Template Pesan Welcome</h3>
                <div className="bg-[hsl(230_30%_8%)] rounded-lg p-4 font-mono text-sm text-[hsl(220_15%_75%)] whitespace-pre-wrap leading-relaxed border border-border">
                  {welcomeConfig.message}
                </div>
                <button
                  onClick={() => copyCmd(welcomeConfig.message)}
                  className="mt-3 w-full py-2 rounded-lg text-sm font-bold badge-blurple text-white hover:opacity-90 transition-opacity"
                >
                  {copiedCmd === welcomeConfig.message ? "✅ Tersalin!" : "📋 Copy Template"}
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-card border border-border rounded-xl p-5">
                  <h3 className="font-bold text-foreground mb-3">🔧 Setup dengan MEE6</h3>
                  <div className="space-y-3 text-sm">
                    {[
                      { step: "1", text: "Pergi ke dashboard.mee6.xyz" },
                      { step: "2", text: "Pilih server kamu" },
                      { step: "3", text: 'Klik "Welcome" di sidebar kiri' },
                      { step: "4", text: "Aktifkan fitur Welcome" },
                      { step: "5", text: "Pilih channel #welcome" },
                      { step: "6", text: "Paste template pesan di atas" },
                      { step: "7", text: "Klik Save — selesai! ✅" },
                    ].map((s) => (
                      <div key={s.step} className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full badge-blurple text-white text-xs font-bold flex items-center justify-center shrink-0">{s.step}</span>
                        <span className="text-muted-foreground">{s.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-5">
                  <h3 className="font-bold text-foreground mb-3">✨ Variabel Tersedia</h3>
                  <div className="space-y-2 text-sm">
                    {[
                      { var: "{user.mention}", desc: "Mention user baru" },
                      { var: "{user.name}", desc: "Username member" },
                      { var: "{server.name}", desc: "Nama server" },
                      { var: "{server.memberCount}", desc: "Jumlah member" },
                    ].map((v) => (
                      <div key={v.var} className="flex items-center gap-2">
                        <code className="text-xs font-mono bg-secondary/50 text-[hsl(235_86%_75%)] px-2 py-0.5 rounded">{v.var}</code>
                        <span className="text-muted-foreground">→ {v.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-[hsl(142_71%_15%/0.4)] to-transparent border border-[hsl(142_71%_45%/0.3)] rounded-xl p-5">
                  <h3 className="font-bold text-foreground mb-2">🎉 Tips Welcome Channel</h3>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <p>• Embed gambar/GIF selamat datang yang menarik</p>
                    <p>• Sertakan link ke channel penting</p>
                    <p>• Tambahkan emoji untuk visual yang lebih hidup</p>
                    <p>• Set welcome image dengan avatar user</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* RULES SECTION */}
        {activeSection === "rules" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-blurple mb-2">📜 Peraturan Server</h2>
              <p className="text-muted-foreground">Template peraturan yang bisa langsung digunakan di servermu</p>
            </div>

            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="p-5 border-b border-border badge-blurple">
                <h3 className="font-black text-white text-center text-lg">📜 PERATURAN SERVER — Harap Dibaca!</h3>
              </div>
              <div className="divide-y divide-border/50">
                {rules.map((rule) => (
                  <div key={rule.num} className="flex gap-4 p-5 hover:bg-secondary/20 transition-colors">
                    <span className="text-2xl shrink-0">{rule.num}</span>
                    <div>
                      <h4 className="font-bold text-foreground mb-1">{rule.title}</h4>
                      <p className="text-muted-foreground text-sm leading-relaxed">{rule.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-5 border-t border-border bg-secondary/20">
                <p className="text-center text-muted-foreground text-sm">
                  ⚠️ Melanggar peraturan akan berakibat <strong className="text-foreground">warn → mute → kick → ban</strong> sesuai tingkat pelanggaran.
                </p>
              </div>
            </div>

            <button
              onClick={() => copyCmd(rules.map(r => `${r.num} **${r.title}**\n${r.desc}`).join("\n\n"))}
              className="w-full py-3 rounded-xl font-bold badge-blurple text-white hover:opacity-90 transition-opacity text-sm"
            >
              {copiedCmd ? "✅ Template Tersalin!" : "📋 Copy Semua Rules ke Clipboard"}
            </button>
          </div>
        )}

        {/* TIPS SECTION */}
        {activeSection === "tips" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-black text-blurple mb-2">💡 Tips & Trik Discord</h2>
              <p className="text-muted-foreground">Kumpulan tips berguna untuk admin dan member!</p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {tips.map((tip) => (
                <div key={tip.title || tip.name} className="card-hover bg-card border border-border rounded-xl p-5 flex gap-4">
                  <span className="text-3xl shrink-0">{tip.icon}</span>
                  <div>
                    <h3 className="font-bold text-foreground mb-1">{tip.title || tip.name}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{tip.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-r from-[hsl(235_86%_20%/0.5)] to-[hsl(271_91%_20%/0.5)] border border-[hsl(235_86%_65%/0.3)] rounded-xl p-6">
              <h3 className="text-xl font-black text-blurple mb-4 text-center">🏆 Cara Membangun Komunitas Aktif</h3>
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                {[
                  { icon: "🎉", title: "Adakan Event Rutin", desc: "Game night, movie night, atau giveaway mingguan untuk jaga engagement" },
                  { icon: "🏅", title: "Sistem Reward", desc: "Beri role spesial atau hadiah untuk member paling aktif setiap bulan" },
                  { icon: "📢", title: "Update Berkala", desc: "Posting konten menarik, meme, atau info terbaru secara rutin" },
                ].map((item) => (
                  <div key={item.title} className="text-center p-4 bg-card/50 rounded-xl border border-border/50">
                    <div className="text-3xl mb-2">{item.icon}</div>
                    <h4 className="font-bold text-foreground mb-1">{item.title}</h4>
                    <p className="text-muted-foreground text-xs">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-12 py-6">
        <div className="section-divider mb-6" />
        <p className="text-center text-muted-foreground text-sm">
          ⚡ Discord Server Guide · Dibuat dengan ❤️ · Semoga servermu sukses! 🚀
        </p>
        <p className="text-center text-muted-foreground/50 text-xs mt-1">
          🎮 Gaming · 🎵 Musik · 💬 Komunitas · 🤖 Bot · 👑 Admin
        </p>
      </footer>
    </div>
  );
}
