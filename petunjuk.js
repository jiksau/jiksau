// =====================================================================
// Petunjuk (5 Des 2026) — hanya untuk Peta Petualangan (tidak ada poin peringkat).
// Data ikut di users/{uid}.pantry (lihat makanan.js & isValidPantry):
//   h    = jumlah Petunjuk (0-10)
//   hs   = hadiah pembuka (2 Petunjuk) sudah diambil
//   hg   = jumlah hadiah "3 bintang" yang sudah diberikan
//   hday, hb = hari & jumlah Petunjuk dibeli hari itu (maks. 3)
//   spent = koin belanja (dipakai bersama Biskuit; naik 10 per beli)
// Disimpan per field ("pantry.h", dst.) agar tidak menimpa data makanan.
// =====================================================================
export const HINT_MAX = 10;
export const HINT_PRICE = 10;
export const HINT_BUY_MAX = 3;
export const HINT_START = 2;
export const HINT_PER_STOP = 1;
export const HINT_PER_BOSS = 2;
export const HINT_STAR_CAP = 2;

export const HINT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="#fff7dc" stroke="#b7791f" stroke-width="2.4"/><path d="M15 15l5.5 5.5" stroke="#b7791f" stroke-width="3" stroke-linecap="round"/><path d="M7.5 8.5a3 3 0 0 1 3-2.2" stroke="#f2b623" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';

export const hintCount = (p) => Number(p?.h) || 0;

// Jumlah titik/bos dengan 3 bintang di semua peta
export function threeStarCount(adventure) {
    return Object.values(adventure || {}).reduce((n, list) => n + (Array.isArray(list) ? list.filter((s) => s === 3).length : 0), 0);
}

// Hadiah Petunjuk yang belum diambil -> { updates, got } (updates: field "pantry.x" untuk updateDoc)
export function claimHints(p, adventure) {
    const updates = {};
    let h = hintCount(p), got = 0;
    const add = (n) => { const before = h; h = Math.min(HINT_MAX, h + n); got += h - before; };
    if (!p?.hs) { updates["pantry.hs"] = true; add(HINT_START); }
    const stars3 = threeStarCount(adventure), given = Number(p?.hg) || 0;
    if (stars3 > given) { updates["pantry.hg"] = stars3; add(stars3 - given); }
    if (got) updates["pantry.h"] = h;
    return { updates, got, h };
}

export function buyHint(p, today, coins) {
    const bought = p?.hday === today ? Number(p.hb) || 0 : 0;
    if (bought >= HINT_BUY_MAX || coins < HINT_PRICE || hintCount(p) >= HINT_MAX) return null;
    return {
        "pantry.hday": today,
        "pantry.hb": bought + 1,
        "pantry.h": hintCount(p) + 1,
        "pantry.spent": (Number(p?.spent) || 0) + HINT_PRICE,
    };
}
export const hintsBoughtToday = (p, today) => (p?.hday === today ? Number(p.hb) || 0 : 0);

// Soal menulis: huruf pertama tiap kata + garis bawah, mis. "b _ _ _ _"
export function letterHint(word) {
    return String(word || "").trim().split(/\s+/).map((w) => [...w].map((c, i) => (i === 0 || !/[a-z]/i.test(c) ? c : "_")).join(" ")).join("   ");
}
// Soal pilihan: indeks 2 jawaban salah yang disembunyikan
export function wrongToHide(options, answer, n = 2) {
    const wrong = options.map((o, i) => i).filter((i) => options[i] !== answer);
    for (let i = wrong.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [wrong[i], wrong[j]] = [wrong[j], wrong[i]]; }
    return wrong.slice(0, n);
}
