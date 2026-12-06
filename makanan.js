// =====================================================================
// Makanan hewan (5 Des 2026)
// Data di users/{uid}.pantry (dijaga isValidPantry di firestore.rules):
//   b, f, k, o  = jumlah Biskuit, Buah, Kue jahe, Bola (0-20)
//   day, m      = hari klaim (YYYY-MM-DD) + bit misi yang sudah diklaim
//                 (bit 0-2 = misi 1-3, bit 3 = bonus 3 misi)
//   bday,bought = hari & jumlah Biskuit dibeli hari itu (maks. 3)
//   spent       = total koin untuk membeli makanan (tidak pernah turun)
//   full, fed   = tingkat kenyang (0-5) saat terakhir diberi makan + harinya
//   played      = hari terakhir bermain Bola (sekali sehari)
//   streak      = hari berturut-turut diberi makan
//   reward, rewardAt = total koin hadiah runtunan (+20 tiap 7 hari) + waktunya
//   bp, bh, bs  = Bola peta Pantai / Hutan / Gunung Salju sudah diambil (true)
//                 (6 Des: dulu daftar 'boss', ditolak aturan, diganti tanda per peta)
//   kw          = minggu (Senin) Kue jahe Tantangan Bersama terakhir diambil
//   start       = hadiah pembuka (3 Biskuit) sudah diambil
// Tidak memengaruhi poin/peringkat. Kenyang turun 1 per hari.
// =====================================================================
import { escapeHtml } from "./ec-common.js?v=2026-12-06-5";

export const FOOD_MAX = 20;
export const FULL_MAX = 5;
export const BUY_PRICE = 10;
export const BUY_MAX = 3;
export const STREAK_DAYS = 7;
export const STREAK_COINS = 20;

const SVG = {
    b: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#e9b26a" stroke="#a8692a" stroke-width="2"/><circle cx="14" cy="16" r="2" fill="#7a4518"/><circle cx="23" cy="13" r="2" fill="#7a4518"/><circle cx="25" cy="23" r="2" fill="#7a4518"/><circle cx="16" cy="25" r="2" fill="#7a4518"/></svg>',
    f: '<svg viewBox="0 0 40 40"><path d="M20 12c-8-4-15 2-13 11 2 8 8 11 13 9 5 2 11-1 13-9 2-9-5-15-13-11z" fill="#ef5a5a" stroke="#b83232" stroke-width="2"/><path d="M20 12c0-3 1-6 3-7" stroke="#6b4c1e" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M22 8c4-2 7 0 8 2-4 1-6 0-8-2z" fill="#4caf62"/><path d="M12 17c-2 2-2 5-1 7" stroke="#fff" stroke-width="2.2" fill="none" opacity=".6" stroke-linecap="round"/></svg>',
    k: '<svg viewBox="0 0 40 40"><path d="M20 4a5 5 0 0 1 4 8h6a3 3 0 0 1 0 6h-5l3 12a3 3 0 0 1-6 1l-2-6-2 6a3 3 0 0 1-6-1l3-12h-5a3 3 0 0 1 0-6h6a5 5 0 0 1 4-8z" fill="#c9824a" stroke="#8a5025" stroke-width="2" stroke-linejoin="round"/><circle cx="18" cy="8" r="1.2" fill="#fff"/><circle cx="22" cy="8" r="1.2" fill="#fff"/><path d="M14 15h12" stroke="#fff" stroke-width="1.8" stroke-dasharray="2 2"/></svg>',
    o: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#4a7fe0" stroke="#2c58ad" stroke-width="2"/><path d="M7 16c8 4 18 4 26 0M7 24c8-4 18-4 26 0" stroke="#ffd36a" stroke-width="3" fill="none"/></svg>',
};
export const BOWL_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 15h24a12 9 0 0 1-24 0z" fill="#ef8f4f" stroke="#b85a24" stroke-width="2"/><ellipse cx="16" cy="15" rx="12" ry="3" fill="#ffd9a0" stroke="#b85a24" stroke-width="2"/><circle cx="11" cy="13" r="2.2" fill="#a86232"/><circle cx="17" cy="12" r="2.2" fill="#a86232"/><circle cx="21" cy="14" r="2" fill="#a86232"/></svg>';

// add = tambahan kenyang; toy = tidak habis dipakai (bermain sekali sehari)
export const FOOD = {
    b: { name: "Biskuit", add: 1, note: "+1 kenyang", svg: SVG.b },
    f: { name: "Buah", add: 2, note: "+2 kenyang", svg: SVG.f },
    k: { name: "Kue jahe", add: 2, note: "Edisi liburan", svg: SVG.k },
    o: { name: "Bola", add: 1, note: "Main bersama", svg: SVG.o, toy: true },
};
export const FOOD_KEYS = ["b", "f", "k", "o"];

const dayMs = (d) => Date.parse(`${d}T00:00:00+07:00`);
export const daysBetween = (a, b) => (a && b ? Math.round((dayMs(b) - dayMs(a)) / 864e5) : Infinity);
const cap = (n) => Math.max(0, Math.min(FOOD_MAX, n));
const clone = (p) => ({ ...(p || {}) });
export const BOSS_FLAG = { pantai: "bp", hutan: "bh", salju: "bs" };

// Tingkat kenyang hari ini (turun 1 per hari sejak terakhir diberi makan)
export function fullNow(p, today) {
    if (!p?.fed) return 0;
    return Math.max(0, (Number(p.full) || 0) - Math.max(0, daysBetween(p.fed, today)));
}
export const foodCount = (p) => FOOD_KEYS.reduce((n, k) => n + (FOOD[k].toy ? 0 : Number(p?.[k]) || 0), 0);

// Hadiah makanan yang belum diambil (dihitung di Beranda).
// missions: [bool x3] misi hari ini; bosses: peta yang bosnya kalah;
// holiday: Musim Liburan (bonus 3 misi = Kue jahe); team: { week } bila ikut menyumbang Tantangan Bersama.
export function claimFood(p0, { today, missions = [], bosses = [], holiday = false, team = null }) {
    const p = clone(p0);
    const got = { b: 0, f: 0, k: 0, o: 0 };
    const give = (k, n = 1) => { const before = Number(p[k]) || 0; p[k] = cap(before + n); got[k] += p[k] - before; };
    if (!p.start) { p.start = true; give("b", 3); }
    if (p.day !== today) { p.day = today; p.m = 0; }
    missions.forEach((done, i) => {
        if (done && !(p.m & (1 << i))) { p.m |= 1 << i; give("b"); }
    });
    if (missions.length === 3 && missions.every(Boolean) && !(p.m & 8)) { p.m |= 8; give(holiday ? "k" : "f"); }
    bosses.forEach((key) => { const f = BOSS_FLAG[key]; if (f && !p[f]) { p[f] = true; give("o"); } });
    if (team && p.kw !== team.week) { p.kw = team.week; give("k"); }
    const changed = JSON.stringify(p) !== JSON.stringify(p0 || {});
    return { pantry: p, got, changed };
}

// Beri makan / main bola. Mengembalikan null bila tidak bisa.
export function useFood(p0, key, today) {
    const f = FOOD[key];
    const p = clone(p0);
    if (!f) return null;
    if (f.toy) {
        if (!(Number(p.o) > 0) || p.played === today) return null;
        p.played = today;
    } else {
        if (!(Number(p[key]) > 0)) return null;
        p[key] = Number(p[key]) - 1;
    }
    const before = fullNow(p, today);
    const first = p.fed !== today;
    if (first) p.streak = daysBetween(p.fed, today) === 1 ? (Number(p.streak) || 0) + 1 : 1;
    p.full = Math.min(FULL_MAX, before + f.add);
    p.fed = today;
    let reward = false;
    if (first && p.streak > 0 && p.streak % STREAK_DAYS === 0) {
        p.reward = (Number(p.reward) || 0) + STREAK_COINS;
        reward = true; // rewardAt diisi serverTimestamp saat disimpan
    }
    return { pantry: p, reward };
}

export function buyBiscuit(p0, today, coins) {
    const p = clone(p0);
    if (p.bday !== today) { p.bday = today; p.bought = 0; }
    if (p.bought >= BUY_MAX || coins < BUY_PRICE || (Number(p.b) || 0) >= FOOD_MAX) return null;
    p.bought += 1;
    p.b = (Number(p.b) || 0) + 1;
    p.spent = (Number(p.spent) || 0) + BUY_PRICE;
    return p;
}

// ---------- Tampilan ----------
const CSS = `
.fd-ov { position: fixed; inset: 0; z-index: 70; background: rgba(16,24,40,.45); display: grid; align-items: end; justify-items: center; animation: fdIn .15s ease; }
@media (min-width: 560px) { .fd-ov { align-items: center; } }
@keyframes fdIn { from { opacity: 0; } }
.fd { width: min(440px, 100%); background: var(--surface, #fff); color: var(--text, #1f2a44); border-radius: 22px 22px 0 0; padding: 16px 16px 20px; box-shadow: 0 -8px 30px rgba(0,0,0,.18); }
@media (min-width: 560px) { .fd { border-radius: 22px; } }
.fd .top { display: flex; justify-content: space-between; align-items: start; gap: 10px; }
.fd h3 { margin: 0; font-size: 17px; }
.fd .sub { font-size: 12.5px; color: var(--muted, #667); margin-top: 2px; }
.fd .x { flex: none; width: 32px; height: 32px; border-radius: 50%; border: 0; background: var(--soft, #eef2f0); font-size: 18px; cursor: pointer; color: inherit; }
.fd .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 12px; }
.fd .it { position: relative; display: grid; justify-items: center; gap: 4px; padding: 10px 4px 8px; border-radius: 16px; border: 1.5px solid var(--line, #e6ece9); background: var(--surface, #fff); color: inherit; font: inherit; font-size: 11.5px; font-weight: 800; text-align: center; cursor: pointer; }
.fd .it svg { width: 38px; height: 38px; }
.fd .it.sel { border-color: #ffd36a; background: #fff7dc; box-shadow: 0 0 0 2px #ffd36a; color: #1f2a44; }
.fd .it:disabled { opacity: .45; cursor: default; }
.fd .it .n { position: absolute; top: 6px; right: 6px; font-size: 11px; font-weight: 900; background: #1f2a44; color: #fff; border-radius: 99px; padding: 1px 6px; }
.fd .it small { font-weight: 600; color: var(--muted, #667); font-size: 10.5px; }
.fd .it.sel small { color: #6b5a2a; }
.fd .streak { display: flex; align-items: center; gap: 10px; margin-top: 14px; padding: 10px 12px; border-radius: 14px; background: #f3f0ff; color: #1f2a44; font-size: 12.5px; }
.fd .streak .d { display: flex; gap: 4px; flex: none; }
.fd .streak .d i { width: 18px; height: 18px; border-radius: 50%; background: #e0dbf7; display: grid; place-items: center; font-style: normal; font-size: 10px; color: #fff; font-weight: 900; }
.fd .streak .d i.on { background: #6a4fd6; }
.fd .buy { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; font-size: 12.5px; color: var(--muted, #667); }
.fd .buy button { flex: none; border: 1.5px solid var(--line-strong, #cfd6d2); background: var(--surface, #fff); color: inherit; font: inherit; font-weight: 800; font-size: 12.5px; padding: 7px 12px; border-radius: 99px; cursor: pointer; }
.fd .buy button:disabled { opacity: .45; cursor: default; }
.fd .go { display: block; width: 100%; margin-top: 14px; border: 0; border-radius: 14px; padding: 13px; font: inherit; font-weight: 900; font-size: 15px; background: #ffd36a; color: #3a2b00; box-shadow: 0 4px 0 #e0a92b; cursor: pointer; }
.fd .go:disabled { opacity: .5; cursor: default; box-shadow: none; }
.fd .how { margin-top: 12px; font-size: 12px; color: var(--muted, #667); line-height: 1.45; }
.fd-toast { position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%); z-index: 90; display: flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: 99px; background: #1f2a44; color: #fff; font-size: 13px; font-weight: 800; box-shadow: 0 8px 20px rgba(0,0,0,.25); animation: fdToast 3.2s ease forwards; pointer-events: none; }
.fd-toast svg { width: 22px; height: 22px; }
@keyframes fdToast { 0% { opacity: 0; transform: translate(-50%, 10px); } 10%, 85% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; } }
`;
function injectCss() {
    if (document.getElementById("fd-css")) return;
    const s = document.createElement("style");
    s.id = "fd-css";
    s.textContent = CSS;
    document.head.appendChild(s);
}

export function foodToast(got) {
    const parts = FOOD_KEYS.filter((k) => got[k] > 0);
    if (!parts.length) return;
    injectCss();
    const t = document.createElement("div");
    t.className = "fd-toast";
    t.innerHTML = `${FOOD[parts[0]].svg}<span>Dapat ${parts.map((k) => `${got[k]} ${FOOD[k].name}`).join(", ")}!</span>`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3400);
}

// Jendela "Beri makan". getState() -> { pantry, coins, today, petName };
// onUse(key) dan onBuy() mengembalikan Promise (simpan ke Firestore).
export function openFeed({ getState, onUse, onBuy }) {
    injectCss();
    const ov = document.createElement("div");
    ov.className = "fd-ov";
    let sel = null, busy = false;
    const close = () => { ov.remove(); document.removeEventListener("keydown", esc); };
    const esc = (e) => { if (e.key === "Escape") close(); };
    const draw = () => {
        const { pantry: p = {}, coins, today, petName } = getState();
        const canUse = (k) => FOOD[k].toy ? (Number(p.o) > 0 && p.played !== today) : Number(p[k]) > 0;
        if (!sel || !canUse(sel)) sel = FOOD_KEYS.find(canUse) || null;
        const streak = p.fed && daysBetween(p.fed, today) <= 1 ? Number(p.streak) || 0 : 0;
        const inWeek = streak % STREAK_DAYS;
        const fedToday = p.fed === today;
        const left = STREAK_DAYS - inWeek;
        const bought = p.bday === today ? Number(p.bought) || 0 : 0;
        const name = escapeHtml(petName);
        ov.innerHTML = `<div class="fd" role="dialog" aria-modal="true" aria-label="Beri makan ${name}">
            <div class="top"><div><h3>Beri makan ${name}</h3><div class="sub">Makanan didapat dari Misi hari ini dan Petualangan.</div></div><button type="button" class="x" aria-label="Tutup">×</button></div>
            <div class="grid">${FOOD_KEYS.map((k) => {
                const n = Number(p[k]) || 0;
                const note = FOOD[k].toy && p.played === today ? "Besok lagi" : FOOD[k].note;
                return `<button type="button" class="it${sel === k ? " sel" : ""}" data-k="${k}" ${canUse(k) ? "" : "disabled"}><span class="n">${n}</span>${FOOD[k].svg}${FOOD[k].name}<small>${note}</small></button>`;
            }).join("")}</div>
            <div class="streak"><span class="d">${Array.from({ length: STREAK_DAYS }, (_, i) => `<i class="${i < (inWeek || (streak && fedToday ? STREAK_DAYS : 0)) ? "on" : ""}">${i + 1}</i>`).join("")}</span>
                <span>${streak ? `<b>${streak} hari</b> berturut-turut. ` : ""}${inWeek === 0 && streak && fedToday ? `Dapat <b>${STREAK_COINS} koin</b> hari ini!` : `${left} hari lagi dapat <b>${STREAK_COINS} koin</b>.`}</span></div>
            <div class="buy"><span>Beli Biskuit: ${BUY_PRICE} koin (${BUY_MAX - bought} lagi hari ini)</span><button type="button" id="fdBuy" ${bought >= BUY_MAX || coins < BUY_PRICE || (Number(p.b) || 0) >= FOOD_MAX ? "disabled" : ""}>Beli 1</button></div>
            <button type="button" class="go" id="fdGo" ${sel ? "" : "disabled"}>${sel ? (FOOD[sel].toy ? "Main Bola" : `Beri ${FOOD[sel].name}`) : "Makanan habis"}</button>
            <p class="how">Kenyang turun 1 setiap hari. Beri makan ${STREAK_DAYS} hari berturut-turut untuk mendapat ${STREAK_COINS} koin. Hewan tidak akan sakit kalau lupa, hanya sedih.</p>
        </div>`;
        ov.querySelector(".x").onclick = close;
        ov.querySelectorAll(".it").forEach((b) => (b.onclick = () => { sel = b.dataset.k; draw(); }));
        ov.querySelector("#fdBuy").onclick = async () => {
            if (busy) return;
            busy = true;
            try { await onBuy(); } finally { busy = false; draw(); }
        };
        ov.querySelector("#fdGo").onclick = async () => {
            if (busy || !sel) return;
            busy = true;
            try { if (await onUse(sel)) return close(); } finally { busy = false; }
            draw();
        };
    };
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    document.addEventListener("keydown", esc);
    document.body.appendChild(ov);
    draw();
}
