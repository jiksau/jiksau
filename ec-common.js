// =====================================================================
//  ec-common.js - Pengaturan bersama website ExtraCourse
// ---------------------------------------------------------------------
//  Dipakai oleh index.html, user-dashboard.html, admin.html dan
//  game-scores.js, supaya konfigurasi tidak perlu disalin ke banyak file.
// =====================================================================

export const FIREBASE_VERSION = "9.23.0";

export const firebaseConfig = {
    apiKey: "AIzaSyA-EoipgOVg9prfbYJ5VoYjA8rqk-RDW5U",
    authDomain: "extra-course-d02c2.firebaseapp.com",
    projectId: "extra-course-d02c2",
    storageBucket: "extra-course-d02c2.firebasestorage.app",
    messagingSenderId: "40624772967",
    appId: "1:40624772967:web:d022eb7b2c2f4785a641c2",
};

// Email admin. Jika diganti, ubah juga fungsi isAdmin() di firestore.rules.
export const ADMIN_EMAIL = "admin@extracourse.com";

// Jenjang siswa. "value" disimpan di database, "label" ditampilkan.
export const LEVELS = [
    { value: "SD", label: "SD" },
    { value: "SMP", label: "SMP" },
    { value: "SMA", label: "SMA" },
    { value: "S1", label: "Kuliah S1" },
    { value: "S2", label: "Kuliah S2" },
    { value: "UMUM", label: "Umum" },
];

export function levelLabel(value) {
    return LEVELS.find((l) => l.value === value)?.label || "Belum diatur";
}

// ---------- Akun tanpa email (dibuat admin) ----------
// Siswa tanpa email login dengan "nama pengguna". Di belakang layar,
// Firebase tetap butuh format email, jadi nama pengguna diubah menjadi
// <nama>@<USERNAME_DOMAIN>. Domain ini milik Firebase (tidak menerima email),
// sehingga tidak bisa dipakai orang lain.
export const USERNAME_DOMAIN = "siswa.extra-course-d02c2.firebaseapp.com";
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._]{2,29}$/;

export function normalizeUsername(text) {
    return String(text || "").trim().toLowerCase();
}

// Mengubah isian login ("budi.smp" atau "budi@gmail.com") menjadi email Firebase.
export function loginIdToEmail(text) {
    const id = String(text || "").trim();
    if (id.includes("@")) return id;
    return `${normalizeUsername(id)}@${USERNAME_DOMAIN}`;
}

export function isUsernameEmail(email) {
    return String(email || "").toLowerCase().endsWith("@" + USERNAME_DOMAIN);
}

export function usernameFromEmail(email) {
    return isUsernameEmail(email) ? email.split("@")[0] : null;
}

// Kode kelas: huruf besar & angka, 4-12 karakter.
export const CLASS_CODE_PATTERN = /^[A-Z0-9]{4,12}$/;

export function normalizeClassCode(text) {
    return String(text || "").trim().toUpperCase().replace(/\s+/g, "");
}

export function escapeHtml(text) {
    return String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Pesan error Firebase dalam Bahasa Indonesia.
export function friendlyAuthError(error) {
    const code = error?.code || "";
    const map = {
        "auth/email-already-in-use": "Email atau nama pengguna ini sudah terdaftar.",
        "auth/invalid-email": "Format email tidak valid.",
        "auth/weak-password": "Password minimal 6 karakter.",
        "auth/user-not-found": "Akun tidak ditemukan. Periksa kembali email atau nama pengguna.",
        "auth/wrong-password": "Password salah.",
        "auth/invalid-credential": "Email/nama pengguna atau password salah.",
        "auth/invalid-login-credentials": "Email/nama pengguna atau password salah.",
        "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
        "auth/network-request-failed": "Koneksi internet bermasalah. Coba lagi.",
        "permission-denied": "Akses ditolak oleh server.",
    };
    return map[code] || error?.message || "Terjadi kesalahan. Coba lagi.";
}

// ---------- Minggu peringkat (Senin 00.00 - Minggu 23.59 WIB) ----------
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Kunci minggu = tanggal Senin (WIB) dalam format "YYYY-MM-DD".
export function weekKeyFor(date = new Date()) {
    const wib = new Date(date.getTime() + WIB_OFFSET_MS);
    const daysSinceMonday = (wib.getUTCDay() + 6) % 7;
    const monday = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() - daysSinceMonday);
    return new Date(monday).toISOString().slice(0, 10);
}

// Kunci hari (WIB) "YYYY-MM-DD", dipakai Tantangan Harian.
export function dayKeyFor(date = new Date()) {
    return new Date(date.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}
// Waktu (ms) saat hari itu dimulai (00.00 WIB).
export function dayStartMs(key) {
    return Date.parse(key + "T00:00:00Z") - WIB_OFFSET_MS;
}
export function previousDayKey(key) {
    return new Date(Date.parse(key + "T00:00:00Z") - DAY_MS).toISOString().slice(0, 10);
}

export function previousWeekKey(key) {
    return new Date(Date.parse(key + "T00:00:00Z") - 7 * DAY_MS).toISOString().slice(0, 10);
}

// Waktu (ms) saat minggu berakhir / peringkat direset.
export function weekEndMs(key) {
    return Date.parse(key + "T00:00:00Z") + 7 * DAY_MS - WIB_OFFSET_MS;
}

// Contoh: "13–19 Okt 2026" atau "28 Sep – 4 Okt 2026"
export function weekRangeLabel(key) {
    const start = new Date(Date.parse(key + "T00:00:00Z"));
    const end = new Date(start.getTime() + 6 * DAY_MS);
    const month = (d) => d.toLocaleDateString("id-ID", { month: "short", timeZone: "UTC" });
    const sameMonth = start.getUTCMonth() === end.getUTCMonth();
    const left = sameMonth ? `${start.getUTCDate()}` : `${start.getUTCDate()} ${month(start)} `;
    return `${left}–${sameMonth ? "" : " "}${end.getUTCDate()} ${month(end)} ${end.getUTCFullYear()}`;
}

// ---------- Paket soal (bank soal dari guru) ----------
// Disimpan di koleksi questionPacks. Hanya permainan dengan paket soal
// yang menambah poin di papan peringkat.
export const PACK_ALL_LEVELS = "SEMUA";
export const PACK_MAX_ITEMS = 200;
// Batas soal untuk paket buatan guru (juga ditegakkan di firestore.rules).
export const TEACHER_PACK_MAX_ITEMS = 30;
// Level kesulitan paket di dalam satu jenjang (1 = paling mudah).
export const PACK_TIERS = [1, 2, 3, 4, 5];

// Label tag paket, contoh: ["SMP", "Level 2"] atau ["Semua jenjang", "Level 1"]
export function packTags(pack) {
    const tags = [packLevelLabel(pack?.level)];
    if (pack?.tier) tags.push(`Level ${pack.tier}`);
    return tags;
}

// Game yang bisa memakai tiap jenis paket (untuk admin & notifikasi siswa).
// href boleh ditambah ?paket=<id> agar paket langsung terpilih.
export const PACK_GAMES = {
    kosakata: [
        { name: "Kuis Kosakata", href: "kosakata%202.html" },
        { name: "Kartu Hafalan", href: "kosakata%203.html" },
        { name: "Hafalan Tanpa Salah", href: "kosakata%205.html" },
        { name: "Cocokkan Pasangan", href: "cocokkan.html" },
        { name: "Pilihan Ganda Cepat", href: "pilihan-ganda.html" },
    ],
    verb: [{ name: "Kata Kerja V1-V2-V3", href: "kosakata%204.html" }],
    kalimat: [{ name: "Susun Kalimat", href: "scramble.html" }],
};
const gameNames = (type) => PACK_GAMES[type].map((g) => g.name).join(", ");

export const PACK_TYPES = [
    {
        value: "kosakata", label: "Kosakata (kata = arti)",
        hint: "Satu pasang per baris: kata = arti. Jika ada beberapa jawaban benar, pisahkan dengan / (contoh: big = besar / luas).",
        example: "apple = apel\nbook = buku\nbig = besar / luas",
        games: gameNames("kosakata"),
    },
    {
        value: "verb", label: "Kata kerja (V1, V2, V3 = arti)",
        hint: "Satu kata kerja per baris: V1, V2, V3 = arti. Jika ada dua bentuk benar, pisahkan dengan / (contoh: learn, learnt / learned, learnt / learned = belajar).",
        example: "eat, ate, eaten = makan\ngo, went, gone = pergi\nlearn, learnt / learned, learnt / learned = belajar",
        games: gameNames("verb"),
    },
    {
        value: "kalimat", label: "Kalimat (untuk susun kalimat)",
        hint: "Satu kalimat per baris, 2–20 kata.",
        example: "I go to school every day.\nShe is reading a book.",
        games: gameNames("kalimat"),
    },
];

export function packTypeLabel(value) {
    return PACK_TYPES.find((t) => t.value === value)?.label || value;
}

export function packLevelLabel(value) {
    return value === PACK_ALL_LEVELS ? "Semua jenjang" : levelLabel(value);
}

// Status paket (admin & guru). Dihitung dari data yang sudah ada:
//   draft: true (selalu active false)        → "draft"     Draf
//   active false                              → "inactive"  Nonaktif
//   active true, publishedAt di masa depan    → "scheduled" Terjadwal
//   active true lainnya (termasuk paket lama) → "published" Terbit
// Paket dengan ownerId = buatan guru; tanpa ownerId = paket admin.
export const PACK_STATUS_LABEL = { draft: "Draf", scheduled: "Terjadwal", published: "Terbit", inactive: "Nonaktif" };
export function packStatus(pack, now = Date.now()) {
    if (pack?.draft === true) return "draft";
    if (pack?.active !== true) return "inactive";
    return (pack.publishedAt?.toMillis?.() ?? 0) > now ? "scheduled" : "published";
}

// Mengubah teks yang ditempel admin/guru menjadi daftar soal.
// maxItems: batas soal (admin 200, guru TEACHER_PACK_MAX_ITEMS).
// Hasil: { items: [...], errors: ["Baris 3: ..."] }
export function parsePackText(type, text, maxItems = PACK_MAX_ITEMS) {
    const items = [];
    const errors = [];
    const clean = (s) => String(s || "").trim().replace(/\s+/g, " ");
    String(text || "").split(/\r?\n/).forEach((raw, i) => {
        const line = clean(raw);
        if (!line) return;
        const at = `Baris ${i + 1}`;
        if (type === "kalimat") {
            const words = line.split(" ").length;
            if (words < 2 || words > 20) errors.push(`${at}: kalimat harus 2–20 kata.`);
            else if (line.length > 200) errors.push(`${at}: kalimat terlalu panjang (maks. 200 huruf).`);
            else items.push({ text: line });
            return;
        }
        const eq = line.indexOf("=");
        if (eq < 0) { errors.push(`${at}: tanda = tidak ditemukan.`); return; }
        const left = clean(line.slice(0, eq));
        const right = clean(line.slice(eq + 1));
        if (!left || !right) { errors.push(`${at}: sisi kiri dan kanan tanda = harus diisi.`); return; }
        if (left.length > 80 || right.length > 80) { errors.push(`${at}: terlalu panjang (maks. 80 huruf per sisi).`); return; }
        if (type === "verb") {
            const forms = left.split(",").map(clean);
            if (forms.length !== 3 || forms.some((f) => !f)) { errors.push(`${at}: tulis tiga bentuk dipisah koma, contoh: eat, ate, eaten = makan.`); return; }
            items.push({ v1: forms[0], v2: forms[1], v3: forms[2], arti: right });
        } else {
            items.push({ q: left, a: right });
        }
    });
    if (items.length > maxItems) errors.push(`Maksimal ${maxItems} soal per paket (sekarang ${items.length}).`);
    return { items, errors };
}

// Kebalikan parsePackText, untuk mengubah paket yang sudah ada.
export function packToText(type, items) {
    return (items || []).map((it) => type === "kalimat" ? it.text
        : type === "verb" ? `${it.v1}, ${it.v2}, ${it.v3} = ${it.arti}`
        : `${it.q} = ${it.a}`).join("\n");
}

// ---------- Bobot poin: level paket x jenis game ----------
// Poin per jawaban benar = bobot level x bobot game.
// Level paket (packTier di skor): 1-2 = 1, 3-4 = 2, 5 = 3 (tanpa level = 1).
// Game menulis/menyusun = x2, game memilih = x1.
// Berlaku untuk skor mulai minggu WEIGHT_FROM_WEEK; sebelum itu semua 1 poin.
// Game baru: tambahkan di GAME_WEIGHT (tanpa entri = x1).
export const LEVEL_WEIGHT = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3 };
export const GAME_WEIGHT = {
    "kosakata-2": 2,     // Kuis Kosakata
    "kosakata-3": 2,     // Kartu Hafalan
    "kosakata-5": 2,     // Hafalan Tanpa Salah
    "kosakata-4": 2,     // Kata Kerja V1-V2-V3
    "scramble": 2,       // Susun Kalimat
    "cocokkan": 1,       // Cocokkan Pasangan
    "pilihan-ganda": 1,  // Pilihan Ganda Cepat
    "harian": 2,         // Tantangan Harian (tanpa level paket)
};
export const WEIGHT_FROM_WEEK = "2026-11-02";
// Poin maksimal satu paket dalam seminggu (dengan game berbobot tertinggi)
export function packMaxPoints(pack, week = weekKeyFor()) {
    const n = Number(pack.itemCount) || 0;
    if (!(week >= WEIGHT_FROM_WEEK)) return n;
    return n * (LEVEL_WEIGHT[pack.tier] || 1) * Math.max(...Object.values(GAME_WEIGHT));
}
// ---------- Batas 2 minggu per paket ----------
// Setiap paket hanya memberi poin kepada seorang siswa di 2 minggu kalender
// pertama ia memainkannya (minggu packStart dan minggu berikutnya). Minggu
// ke-3 dan seterusnya = latihan: skor tersimpan, tetapi 0 poin (juga 0 koin
// dan 0 XP, karena semuanya dari weeklyPoints). Berlaku untuk skor mulai
// minggu PACK_LIMIT_FROM_WEEK; skor lama (atau tanpa packStart) tidak berubah.
// packStart = Senin minggu pertama siswa memainkan paket itu (disimpan di
// setiap skor berpaket, dicek firestore.rules lewat packStarts/{uid}_{packId}).
export const PACK_LIMIT_FROM_WEEK = "2026-11-30";
export const PACK_POINT_WEEKS = 2;
export function nextWeekKey(key, n = 1) {
    return new Date(Date.parse(key + "T00:00:00Z") + n * 7 * DAY_MS).toISOString().slice(0, 10);
}
export function isPracticeWeek(packStart, week = weekKeyFor()) {
    return !!packStart && week >= PACK_LIMIT_FROM_WEEK && week >= nextWeekKey(packStart, PACK_POINT_WEEKS);
}
export const PRACTICE_TEXT = "Latihan: poin paket ini sudah habis";
// Kalimat untuk paket yang sudah poin penuh minggu ini: minggu depan masih
// berpoin -> "lagi Senin"; minggu ini minggu terakhirnya -> menjadi latihan.
export function nextWeekPointsText(packStart, week = weekKeyFor()) {
    return isPracticeWeek(packStart, nextWeekKey(week)) ? "Minggu depan paket ini menjadi latihan." : "Poin bisa didapat lagi Senin.";
}

export function scorePoints(s) {
    if (s.packId && isPracticeWeek(s.packStart, s.week)) return 0;
    if (!(s.week >= WEIGHT_FROM_WEEK)) return Number(s.correct) || 0;
    return (Number(s.correct) || 0) * (LEVEL_WEIGHT[s.packTier] || 1) * (GAME_WEIGHT[s.gameId] || 1);
}

// ---------- Hitung poin mingguan ----------
// Hanya skor dari paket soal guru (punya packId) dan Tantangan Harian
// (daily = tanggal, sekali per hari) yang dihitung.
// Jika satu paket dimainkan berkali-kali dalam seminggu (di game mana pun),
// yang dihitung hanya hasil terbaiknya (setelah bobot, lihat scorePoints).
// Paket yang sudah lewat 2 minggu bagi siswa itu = latihan (isPracticeWeek).
// Latihan dengan kata sendiri tidak menambah poin.
// scores: array data dokumen gameScores. Hasil: array per siswa.
export function weeklyPoints(scores) {
    const by = {};
    scores.forEach((s) => {
        // Kunci: paket soal, atau satu hari Tantangan Harian
        const key = s?.packId || (s?.daily && s.gameId === "harian" ? `harian:${s.daily}` : null);
        if (!key) return;
        const r = by[s.userId] ||= { uid: s.userId, name: s.userName, level: s.level || null, best: {}, points: 0, games: 0, last: 0 };
        // Latihan (paket lewat 2 minggu): tanpa poin & tidak menambah jumlah "Paket"
        if (!(s.packId && isPracticeWeek(s.packStart, s.week))) r.best[key] = Math.max(r.best[key] || 0, scorePoints(s));
        r.games += 1;
        const t = s.timestamp?.toMillis?.() ?? Date.now();
        if (t >= r.last) { r.last = t; r.name = s.userName || r.name; r.level = s.level || r.level; }
    });
    return Object.values(by).map((r) => {
        r.points = Object.values(r.best).reduce((a, b) => a + b, 0);
        r.packs = Object.keys(r.best).filter((k) => !k.startsWith("harian:")).length;
        delete r.best;
        return r;
    });
}

// Urutkan hasil weeklyPoints menjadi peringkat (hanya yang punya poin).
// Poin sama = peringkat sama (1, 2, 2, 4, ...).
export function rankPlayers(rows) {
    const list = rows.filter((r) => r.points > 0)
        .sort((a, b) => b.points - a.points || b.packs - a.packs || shortName(a.name).localeCompare(shortName(b.name), "id"));
    list.forEach((r, i) => { r.rank = i > 0 && r.points === list[i - 1].points ? list[i - 1].rank : i + 1; });
    return list;
}

// Peringkat satu jenjang dari peringkat semua jenjang
export function levelRanking(ranking, level) {
    return rankPlayers((ranking || []).filter((r) => r.level === level).map((r) => ({ ...r })));
}

// ---------- Riwayat mingguan ----------
// Senin minggu pertama papan peringkat; riwayat juara dimulai dari sini.
export const FIRST_WEEK = "2026-10-12";

// Minggu yang sudah selesai, terbaru dulu (tidak termasuk minggu ini).
export function finishedWeeks(now = new Date()) {
    const out = [];
    for (let k = previousWeekKey(weekKeyFor(now)); k >= FIRST_WEEK; k = previousWeekKey(k)) out.push(k);
    return out;
}

// ---------- Musim bulanan ----------
// Satu musim = satu bulan, berisi minggu-minggu yang hari Seninnya jatuh
// di bulan itu (satu minggu tidak pernah terbelah dua musim).
// Kunci musim = "YYYY-MM". Poin musim = jumlah poin mingguan.
export const seasonKeyFor = (weekKey) => weekKey.slice(0, 7);

// Senin-Senin dalam satu musim, urut dari awal
export function seasonWeeks(season) {
    const [y, m] = season.split("-").map(Number);
    const out = [];
    for (let d = 1; d <= 31; d++) {
        const t = new Date(Date.UTC(y, m - 1, d));
        if (t.getUTCMonth() !== m - 1) break;
        if (t.getUTCDay() === 1) out.push(t.toISOString().slice(0, 10));
    }
    return out;
}

// "Oktober 2026"
export function seasonLabel(season) {
    return new Date(Date.parse(season + "-01T00:00:00Z")).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
}

// Nama musim untuk ditampilkan: "Oktober", atau nama khusus (SEASON_NAMES).
export const SEASON_NAMES = { "2026-12": "Liburan" };
export function seasonName(season) {
    return SEASON_NAMES[season] || seasonLabel(season).split(" ")[0];
}

// ---------- Event Musim Liburan Akhir Tahun ----------
// Event (tanda Beranda, barang edisi terbatas di Toko) berjalan start-end;
// poin Musim Liburan = musim "2026-12" biasa (minggu Senin 7, 14, 21, 28 Des,
// jadi 7 Des - 3 Jan). Hitungan musim tidak diubah: minggu 30 Nov - 6 Des
// tetap milik Musim November. Waktu sama dengan firestore.rules (isValidNewItems).
export const HOLIDAY = {
    title: "Musim Liburan Akhir Tahun",
    season: "2026-12",
    start: Date.parse("2026-12-01T00:00:00+07:00"),
    end: Date.parse("2027-01-04T00:00:00+07:00"), // 3 Jan 23.59 WIB
    edition: "liburan-2026",
    editionLabel: "Edisi Liburan 2026",
    prize: "topi-santa-emas", // hadiah juara 1-3 Semua Jenjang (tidak dijual)
};
export const isHolidayTime = (now = Date.now()) => now >= HOLIDAY.start && now < HOLIDAY.end;
// Dekorasi musiman (dekorasi.js): "liburan" 1-30 Des (salju), "tahunbaru"
// 31 Des - 3 Jan (kembang api), null di luar event.
HOLIDAY.newYear = Date.parse("2026-12-31T00:00:00+07:00");
export function holidayPhase(now = Date.now()) {
    if (!isHolidayTime(now)) return null;
    return now >= HOLIDAY.newYear ? "tahunbaru" : "liburan";
}
export const isHolidaySeason = (season) => season === HOLIDAY.season;

// ---------- Peta Petualangan (petualangan.html) ----------
// Hewan peliharaan berjalan di peta; tiap titik = kuis pendek dari kata
// paket kosakata yang sudah terbit (jenjang siswa + Semua jenjang).
// Tidak memberi poin peringkat/koin: hadiahnya bintang & lencana.
// Progres: users/{uid}.adventure = { <key peta>: [bintang titik 1..n, bintang bos] },
// tiap angka 0-3 (0 = belum lulus). Aturan isValidAdventure di firestore.rules
// (key peta dan panjang daftar harus sama dengan di sini).
// tiers: level paket yang diutamakan untuk soal peta itu (paket tanpa level = 1);
// written: jumlah soal menulis per titik (sisanya pilihan ganda); prize: barang
// Toko (pets.js) yang didapat saat bos dikalahkan.
export const ADVENTURE_MAPS = [
    { key: "pantai", name: "Pantai", stops: 6, tiers: [1, 2], written: [0, 1, 2, 3, 3, 4], boss: "Raja Kepiting", prize: "kacamata-pantai" },
    { key: "hutan", name: "Hutan", stops: 6, tiers: [2, 3], written: [1, 2, 3, 3, 4, 4], boss: "Burung Hantu Tua", prize: "topi-penjelajah" },
    { key: "salju", name: "Gunung Salju", stops: 6, tiers: [3, 4, 5], written: [2, 3, 4, 4, 5, 5], boss: "Yeti Salju", prize: "latar-gunung-salju" },
];
// Peta berikutnya terbuka setelah bos peta sebelumnya dikalahkan.
export const ADVENTURE_STOP_SIZE = 8;   // soal per titik
export const ADVENTURE_BOSS_SIZE = 12;  // soal bos
export const ADVENTURE_BOSS_LIVES = 3;  // nyawa bos
// Bintang titik: semua benar 3, salah maks. 2 -> 2, minimal separuh benar 1, kurang = belum lulus.
export function stopStars(correct, total) {
    if (correct >= total) return 3;
    if (correct >= total - 2) return 2;
    if (correct >= Math.ceil(total / 2)) return 1;
    return 0;
}
// Bintang bos = sisa nyawa (0 = kalah)
export const bossStars = (livesLeft) => Math.max(0, Math.min(3, livesLeft));
// Rapikan progres dari Firestore/localStorage: daftar panjang stops+1, angka 0-3,
// titik terkunci (sebelum titik sebelumnya lulus) dianggap 0.
export function adventureProgress(raw, map) {
    const list = Array.from({ length: map.stops + 1 }, (_, i) => {
        const n = Number(Array.isArray(raw) ? raw[i] : 0);
        return Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0;
    });
    for (let i = 1; i < list.length; i++) if (!list[i - 1]) list[i] = 0;
    return list;
}

// Lencana Penjelajah yang sudah didapat (bos peta dikalahkan), mis. ["pantai"].
// Disalin ke pets/{uid}.badges agar bisa dilihat teman di profil.
export function adventureBadges(adventure) {
    return ADVENTURE_MAPS.filter((m) => adventureProgress(adventure?.[m.key], m)[m.stops] > 0).map((m) => m.key);
}
// Gambar lencana tiap peta: lingkaran emas dengan simbol peta
const BADGE_ICON = {
    pantai: `<path d="M20 29c-6 0-9.5-4.5-9.5-9.5S14.5 11 20 11s9.5 3.5 9.5 8.5S26 29 20 29z" fill="#fff6d6" stroke="#b7791f" stroke-width="1.6"/><path d="M20 29V12M15 28l-2.5-14M25 28l2.5-14" stroke="#d6a128" stroke-width="1.4" fill="none"/>`,
    hutan: `<path d="M20 9l8 11h-4l6 8H10l6-8h-4z" fill="#3f8f5a" stroke="#2c6b42" stroke-width="1.4" stroke-linejoin="round"/><rect x="18.5" y="28" width="3" height="4" fill="#8a5a2b"/>`,
    salju: `<path d="M8 29l9-15 4 6 3-4 8 13z" fill="#fff" stroke="#6f8fb0" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 22l3-8 3 5" fill="#cfe0f2"/>`,
};
// Medali: emas berpita (sudah didapat) atau abu-abu bergembok (belum).
// px = lebar; tinggi mengikuti (58:66).
export function adventureBadgeSvg(key, px = 34, on = true) {
    const h = Math.round(px * 66 / 58);
    return `<svg width="${px}" height="${h}" viewBox="0 0 58 66" aria-hidden="true">
        ${on ? '<path d="M18 40l-6 24 9-5 6 7 4-24z" fill="#d64545"/><path d="M40 40l6 24-9-5-6 7-4-24z" fill="#b83232"/>' : ''}
        <circle cx="29" cy="27" r="24" fill="${on ? '#f2c33f' : '#e3e7e5'}" stroke="${on ? '#b7791f' : '#c3cbc7'}" stroke-width="2.5"/>
        <circle cx="29" cy="27" r="18" fill="${on ? '#ffe08a' : '#eef1ef'}" stroke="${on ? '#d9a12b' : '#d3d9d6'}" stroke-width="1.5"/>
        ${on ? '<path d="M15 16a17 17 0 0 1 12-7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>' : ''}
        <g transform="translate(9 7)"${on ? '' : ' opacity=".45" style="filter:grayscale(1)"'}>${BADGE_ICON[key] || ''}</g>
        ${on ? '' : '<g transform="translate(40 37)"><circle r="9" fill="#fff" stroke="#c3cbc7"/><rect x="-4" y="-1" width="8" height="6" rx="1.5" fill="#8a948f"/><path d="M-2.5-1v-2a2.5 2.5 0 0 1 5 0v2" stroke="#8a948f" stroke-width="1.6" fill="none"/></g>'}
    </svg>`;
}

// ---------- Tantangan Bersama (Musim Liburan Tahap 2) ----------
// Semua siswa mengumpulkan poin bersama selama Musim Liburan (minggu Senin
// 7, 14, 21, 28 Des = 7 Des - 3 Jan). Poin = poin mingguan biasa (paket guru
// hasil terbaik + Tantangan Harian, tanpa bonus musim; latihan dan Kata
// Sendiri tidak dihitung). Jika total mencapai target, semua siswa yang
// menyumbang minimal 1 poin mendapat TEAM.prize (diberikan saat admin membuka
// admin.html setelah minggu terakhir TEAM.weeks selesai + 1 jam).
// Diperpanjang pemilik 17 Des 2026 sampai 31 Jan 2027 (tambah minggu 4, 11, 18,
// 25 Jan) karena banyak siswa libur les; target tetap 8.500. Musim Liburan,
// dekorasi, dan barang Toko tetap berakhir 3 Jan (HOLIDAY.end).
// target: ditetapkan pemilik 7 Des 2026 = 8.500 poin (saran tab Skor admin
// dari minggu 30 Nov - 6 Des: 2.653 x 4 x 80% = 8.490, dibulatkan).
// Nama event disetujui pemilik 4 Des: "Misi Kembang Api".
// 0 = belum ditetapkan, bilah di Beranda belum tampil.
export const TEAM = {
    title: "Misi Kembang Api",
    weeks: [...seasonWeeks(HOLIDAY.season), ...seasonWeeks("2027-01")],
    end: Date.parse("2027-02-01T00:00:00+07:00"), // 31 Jan 23.59 WIB
    endLabel: "31 Jan",
    target: 8500,
    prize: "syal-kembang-api",
    prizeName: "Syal kembang api",
};
// Misi sedang berjalan? (dipakai banner Beranda, juga setelah Musim Liburan selesai)
export const isTeamTime = (now = Date.now()) => TEAM.target > 0 && weekKeyFor(new Date(now)) >= TEAM.weeks[0] && now < TEAM.end;
// weeks: [{week, ranking}] -> { total, players } (players = jumlah penyumbang)
export function teamProgress(weeks) {
    const uids = new Set();
    let total = 0;
    weeks.forEach((w) => (w.ranking || []).forEach((r) => {
        if (!(r.points > 0)) return;
        total += r.points;
        uids.add(r.uid);
    }));
    return { total, players: uids.size, uids: [...uids] };
}
// Saran target dari total poin semua siswa dalam satu minggu: 4 minggu x 80%,
// dibulatkan ke puluhan terdekat.
export const teamTargetSuggestion = (weekTotal) => Math.round((weekTotal * 4 * 0.8) / 10) * 10;

// "5 Okt – 1 Nov 2026" (Senin pertama sampai Minggu terakhir musim)
export function seasonRangeLabel(season) {
    const weeks = seasonWeeks(season);
    const start = new Date(Date.parse(weeks[0] + "T00:00:00Z"));
    const end = new Date(Date.parse(weeks[weeks.length - 1] + "T00:00:00Z") + 6 * DAY_MS);
    const f = (d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
    return `${f(start)} – ${f(end)} ${end.getUTCFullYear()}`;
}

// Bonus poin musim untuk peringkat 1-5 papan mingguan Semua Jenjang.
// Diberikan setelah minggu itu selesai. Poin sama = peringkat sama = bonus sama.
export const WEEK_BONUS = { 1: 10, 2: 8, 3: 6, 4: 4, 5: 2 };
export const weekBonus = (rank) => WEEK_BONUS[rank] || 0;

// Gabungkan peringkat beberapa minggu menjadi peringkat musim.
// weeks: [{week, ranking}] dengan ranking = papan Semua Jenjang.
// Poin musim = jumlah poin mingguan + bonus peringkat (hanya minggu yang
// sudah selesai, yaitu sebelum currentWeek).
// Hasil: peringkat dengan points (total), weekPoints, bonus, packs, weeks.
// level: jika diisi, hanya siswa jenjang itu (total poin tetap sama).
export function seasonRanking(weeks, currentWeek = weekKeyFor(), level = null) {
    const by = {};
    weeks.forEach((w) => (w.ranking || []).forEach((r) => {
        const s = by[r.uid] ||= { uid: r.uid, name: r.name, level: r.level, points: 0, weekPoints: 0, bonus: 0, packs: 0, weeks: 0, last: "" };
        s.weekPoints += r.points; s.packs += r.packs || 0; s.weeks += 1;
        if (w.week < currentWeek) s.bonus += weekBonus(r.rank);
        if (w.week >= s.last) { s.last = w.week; s.name = r.name || s.name; s.level = r.level || s.level; }
    }));
    const all = Object.values(by).map((s) => ({ ...s, points: s.weekPoints + s.bonus }));
    return rankPlayers(level ? all.filter((s) => s.level === level) : all);
}

// "Aisyah Putri Ramadhani" -> "Aisyah P." (privasi di papan peringkat)
export function shortName(name) {
    const parts = String(name || "Siswa").trim().split(/\s+/);
    return parts.length > 1 ? `${parts[0]} ${parts[1][0].toUpperCase()}.` : parts[0];
}

// ---------- Pengumuman ----------
export const ANNOUNCE_TITLE_MAX = 80;
export const ANNOUNCE_BODY_MAX = 2000;

// Teks pengumuman -> HTML aman. Paragraf dipisah baris kosong;
// baris yang diawali "- " menjadi daftar berpoin.
export function announcementHtml(text) {
    return String(text || "").trim().split(/\n\s*\n/).map((block) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const out = [];
        let list = [];
        const flush = () => { if (list.length) { out.push(`<ul>${list.join("")}</ul>`); list = []; } };
        let para = [];
        const flushPara = () => { if (para.length) { out.push(`<p>${para.join("<br>")}</p>`); para = []; } };
        lines.forEach((l) => {
            if (l.startsWith("- ")) { flushPara(); list.push(`<li>${escapeHtml(l.slice(2))}</li>`); }
            else { flush(); para.push(escapeHtml(l)); }
        });
        flushPara(); flush();
        return out.join("");
    }).join("");
}
