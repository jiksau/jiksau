// =====================================================================
//  tiers.js - Tier siswa berdasarkan XP sepanjang masa
// ---------------------------------------------------------------------
//  XP = jumlah poin mingguan dari semua minggu (paket soal guru, hasil
//  terbaik per paket per minggu; sama dengan papan peringkat). Bonus musim
//  tidak dihitung. XP tidak pernah berkurang, jadi tier tidak pernah turun.
//  Ubah batas XP di TIERS bila terlalu cepat/lambat.
// =====================================================================

import { escapeHtml, weekBonus } from "./ec-common.js?v=2026-12-04-20";

// Kelompok tier: warna lencana tetap sama di mode terang & gelap
export const TIER_GROUPS = [
    { key: "perunggu", name: "Perunggu", color: "#b26b34", light: "#e0a46f" },
    { key: "perak", name: "Perak", color: "#7d8a93", light: "#c3ccd2" },
    { key: "emas", name: "Emas", color: "#c48a0c", light: "#f2cf5b" },
    { key: "platinum", name: "Platinum", color: "#24938c", light: "#7fd6cf" },
    { key: "berlian", name: "Berlian", color: "#4a6fd8", light: "#a9bff5" },
];

// Batas XP tiap tier (urut naik). Berlian tanpa tingkat.
export const TIERS = [
    { group: 0, step: "I", xp: 0 },
    { group: 0, step: "II", xp: 50 },
    { group: 0, step: "III", xp: 100 },
    { group: 1, step: "I", xp: 200 },
    { group: 1, step: "II", xp: 300 },
    { group: 1, step: "III", xp: 450 },
    { group: 2, step: "I", xp: 600 },
    { group: 2, step: "II", xp: 800 },
    { group: 2, step: "III", xp: 1000 },
    { group: 3, step: "I", xp: 1300 },
    { group: 3, step: "II", xp: 1600 },
    { group: 3, step: "III", xp: 2000 },
    { group: 4, step: "", xp: 2500 },
].map((t, i) => ({ ...t, index: i, ...TIER_GROUPS[t.group], label: `${TIER_GROUPS[t.group].name}${t.step ? " " + t.step : ""}` }));

// Tier untuk sejumlah XP, plus kemajuan ke tier berikutnya
export function tierFor(xp = 0) {
    let i = 0;
    while (i + 1 < TIERS.length && xp >= TIERS[i + 1].xp) i++;
    const tier = TIERS[i];
    const next = TIERS[i + 1] || null;
    const progress = next ? (xp - tier.xp) / (next.xp - tier.xp) : 1;
    return { ...tier, xp, next, need: next ? next.xp - xp : 0, progress };
}

// XP semua siswa. weeks: [{week, ranking}] (riwayat minggu selesai),
// current: peringkat minggu ini ([{uid, points}]). Hasil: { uid: xp }
export function xpByUser(weeks, current = []) {
    const xp = {};
    const add = (r) => { xp[r.uid] = (xp[r.uid] || 0) + (r.points || 0); };
    (weeks || []).forEach((w) => (w.ranking || []).forEach(add));
    (current || []).forEach(add);
    return xp;
}

// Koin yang pernah didapat seorang siswa: 1 koin per poin mingguan
// + bonus peringkat 1-5 Semua Jenjang di minggu yang sudah selesai
// (sama dengan bonus musim). Koin terpakai = harga barang yang dimiliki.
export function coinsEarned(weeks, current, uid) {
    let c = 0;
    (weeks || []).forEach((w) => (w.ranking || []).forEach((r) => { if (r.uid === uid) c += (r.points || 0) + weekBonus(r.rank); }));
    (current || []).forEach((r) => { if (r.uid === uid) c += r.points || 0; });
    return c;
}

// ---------- Duel & koin tantangan ----------
// Koin tantangan berpindah dari yang kalah ke yang menang saat duel selesai.
// Tidak disimpan terpisah: dihitung ulang dari dokumen duels (seri,
// ditolak, atau kedaluwarsa = tidak ada koin berpindah).
export const DUEL_STAKES = [0, 10, 20, 50];
export const DUEL_EXPIRE_MS = 3 * 86400000;
const duelCreated = (d) => d.createdAt?.toMillis?.() || Date.now();
export const duelExpired = (d, now = Date.now()) => !d.toScore && !d.declined && now > duelCreated(d) + DUEL_EXPIRE_MS;
export const duelOpen = (d, now = Date.now()) => !d.toScore && !d.declined && !duelExpired(d, now);
// "from" | "to" | "draw" | null (belum selesai)
export function duelOutcome(d) {
    const f = d.fromScore, t = d.toScore;
    if (!f || !t) return null;
    if (f.correct !== t.correct) return f.correct > t.correct ? "from" : "to";
    if (f.ms !== t.ms) return f.ms < t.ms ? "from" : "to";
    return "draw";
}
// Laba/rugi koin seorang siswa dari semua duel yang selesai
export function duelCoins(duels, uid) {
    let c = 0;
    (duels || []).forEach((d) => {
        const stake = Number(d.stake) || 0, o = duelOutcome(d);
        if (!stake || !o || o === "draw") return;
        const winner = o === "from" ? d.from : d.to;
        if (winner === uid) c += stake;
        else if (d.from === uid || d.to === uid) c -= stake;
    });
    return c;
}
// Koin yang sedang dipasang di tantangan keluar yang belum dijawab
export function pendingStake(duels, uid) {
    return (duels || []).filter((d) => d.from === uid && duelOpen(d)).reduce((n, d) => n + (Number(d.stake) || 0), 0);
}

export const COIN_ICON = '<svg class="coin-ico" width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#f6cf4a" stroke="#c9961a" stroke-width="1.5"/><circle cx="10" cy="10" r="5.2" fill="none" stroke="#c9961a" stroke-width="1.2" opacity=".7"/><path d="M8.6 6.8h2.8M10 6.8v6.4M8.6 13.2h2.8" stroke="#a87a0f" stroke-width="1.4" stroke-linecap="round"/></svg>';

// Lencana tier (perisai SVG). size dalam px.
export function tierBadge(tier, size = 40) {
    const id = `tg${tier.index}x${Math.random().toString(36).slice(2, 7)}`;
    const roman = tier.step;
    const gem = tier.key === "berlian"
        ? `<path d="M20 13l6 6-6 9-6-9z" fill="#fff" opacity=".92"/>`
        : `<text x="20" y="${roman.length > 2 ? 26 : 26.5}" text-anchor="middle" font-family="Plus Jakarta Sans,system-ui,sans-serif" font-weight="800" font-size="${roman.length > 2 ? 10.5 : 12}" fill="#fff">${roman}</text>`;
    return `<svg class="tier-badge" width="${size}" height="${size}" viewBox="0 0 40 40" role="img" aria-label="${escapeHtml(tier.label)}">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tier.light}"/><stop offset="1" stop-color="${tier.color}"/></linearGradient></defs>
        <path d="M20 3l14 5v11c0 9-6 15-14 18C12 34 6 28 6 19V8z" fill="url(#${id})" stroke="${tier.color}" stroke-width="1.5"/>
        <path d="M20 7l10 3.6V19c0 6.6-4.3 11.2-10 13.6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>
        ${gem}
    </svg>`;
}
