// =====================================================================
//  profil.js - Jendela profil teman (dipakai Peringkat & Duel)
// ---------------------------------------------------------------------
//  openProfile({ uid, name, level, xp, pet, myUid, duels, canChallenge, onChallenge })
//    pet   : data pets/{uid} (species, name, equipped, badges) atau null
//    duels : daftar duel milik saya (window.loadMyDuels) untuk rekor "kamu vs dia"
//    canChallenge : tampilkan tombol Tantang (hanya siswa, bukan diri sendiri)
//    onChallenge  : fungsi saat Tantang diketuk (bawaan: buka duel.html?lawan=uid)
//  Hanya menampilkan data yang memang terbuka untuk sesama siswa:
//  nama pendek, jenjang, hewan, tier/XP, lencana petualangan.
// =====================================================================

import { escapeHtml, shortName, levelLabel, ADVENTURE_MAPS, adventureBadgeSvg } from "./ec-common.js?v=2026-12-06-2";
import { tierFor, tierBadge, duelOutcome, TIERS } from "./tiers.js?v=2026-12-06-2";
import { petSvg, stageForTier, itemSvg, PET_SPECIES, STAGES } from "./pets.js?v=2026-12-06-2";

const CSS = `
.pf-ov { position: fixed; inset: 0; z-index: 60; background: rgba(16,24,40,.45); display: grid; align-items: end; justify-items: center; animation: pfIn .15s ease; }
@media (min-width: 560px) { .pf-ov { align-items: center; } }
@keyframes pfIn { from { opacity: 0; } }
.pf-card { width: min(440px, 100%); max-height: 92vh; overflow: auto; background: var(--surface, #fff); color: var(--text, #1f2a44); border-radius: 22px 22px 0 0; padding: 0 0 18px; box-shadow: 0 -8px 30px rgba(0,0,0,.18); }
@media (min-width: 560px) { .pf-card { border-radius: 22px; } }
.pf-top { position: relative; height: 200px; overflow: hidden; background: linear-gradient(160deg, #cfe8ff, #eaf5ff); line-height: 0; }
.pf-top .scene { position: absolute; inset: 0; }
.pf-top .scene svg { width: 100%; height: 100%; }
.pf-top .pet { position: absolute; left: 50%; bottom: 6px; transform: translateX(-50%); }
.pf-x { position: absolute; top: 10px; right: 10px; z-index: 2; width: 34px; height: 34px; border-radius: 50%; border: 0; background: rgba(255,255,255,.92); font-size: 20px; line-height: 1; cursor: pointer; color: #1f2a44; }
.pf-id { position: relative; display: flex; align-items: flex-start; gap: 12px; padding: 0 18px; margin-top: -32px; }
.pf-shield { flex: none; width: 64px; height: 64px; border-radius: 50%; background: var(--surface, #fff); display: grid; place-items: center; box-shadow: 0 4px 12px rgba(0,0,0,.15); }
.pf-name { min-width: 0; padding-top: 38px; }
.pf-name b { display: block; font-size: 21px; letter-spacing: .02em; overflow-wrap: anywhere; }
.pf-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.pf-chips span { font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 99px; background: var(--soft, #eef2f0); color: var(--muted, #4b5563); }
.pf-body { padding: 14px 18px 0; display: grid; gap: 14px; }
.pf-tier { padding: 12px 14px; border-radius: 16px; background: var(--soft, #eef2f0); }
.pf-tier .r { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; font-variant-numeric: tabular-nums; }
.pf-tier .r b { font-size: 15px; }
.pf-tier .bar { height: 10px; border-radius: 99px; background: var(--surface, #fff); margin-top: 8px; overflow: hidden; }
.pf-tier .bar i { display: block; height: 100%; border-radius: 99px; }
.pf-tier small { display: block; margin-top: 6px; color: var(--muted, #667); font-size: 12px; }
.pf-sec { display: flex; justify-content: space-between; font-size: 13px; font-weight: 800; color: var(--muted, #667); margin: 0 2px -6px; }
.pf-sec span { color: #b7791f; }
.pf-badges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pf-badges div { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 12px 4px 10px; border-radius: 16px; background: linear-gradient(180deg, #fff7dc, #fff); border: 1px solid #f1dc9a; color: #1f2a44; text-align: center; font-size: 11.5px; font-weight: 800; line-height: 1.25; }
.pf-badges div.off { background: var(--soft, #f4f6f5); border: 1px dashed var(--line-strong, #cfd6d2); color: var(--muted, #8a948f); font-weight: 600; }
.pf-duel { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 16px; background: #f3f0ff; color: #1f2a44; }
.pf-duel .s { font-size: 22px; font-weight: 900; color: #5b3fd0; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pf-duel .t { font-size: 12.5px; color: #556; }
.pf-duel .t b { display: block; color: #1f2a44; font-size: 13.5px; }
.pf-btn { display: block; width: 100%; border: 0; border-radius: 14px; padding: 13px; font: inherit; font-weight: 800; font-size: 15px; cursor: pointer; background: #6a4fd6; color: #fff; }
`;

function ensureCss() {
    if (document.getElementById("pf-css")) return;
    const st = document.createElement("style");
    st.id = "pf-css";
    st.textContent = CSS;
    document.head.appendChild(st);
}

// Rekor duel saya melawan uid
export function headToHead(duels, myUid, uid) {
    const r = { win: 0, lose: 0, draw: 0 };
    (duels || []).forEach((d) => {
        const pair = (d.from === myUid && d.to === uid) || (d.from === uid && d.to === myUid);
        const o = pair ? duelOutcome(d) : null;
        if (!o) return;
        if (o === "draw") r.draw++;
        else if ((o === "from") === (d.from === myUid)) r.win++;
        else r.lose++;
    });
    return r;
}

export function openProfile({ uid, name, level, xp = 0, pet = null, myUid = null, duels = null, canChallenge = false, onChallenge = null }) {
    ensureCss();
    document.querySelector(".pf-ov")?.remove();
    const tier = tierFor(xp);
    const next = TIERS[tier.index + 1];
    const stage = pet ? stageForTier(tier.index) : 0;
    const wear = stage ? { ...(pet?.equipped || {}) } : {};
    const bg = wear.bg; delete wear.bg;
    const scene = bg ? itemSvg(bg, 440).replace(/clip-path="url\(#[^)]*\)"/g, "").replace("<svg ", '<svg preserveAspectRatio="xMidYMax slice" ') : "";
    const species = PET_SPECIES.find((s) => s.key === pet?.species);
    const petLine = pet ? `${escapeHtml(pet.name || species?.name || "")}${species ? ` · ${species.name} ${(STAGES[stage] || "").toLowerCase()}` : ""}` : "Belum memilih hewan";
    const badges = Array.isArray(pet?.badges) ? pet.badges : [];
    const me = myUid && uid === myUid;
    const ov = document.createElement("div");
    ov.className = "pf-ov";
    const got = ADVENTURE_MAPS.filter((m) => badges.includes(m.key)).length;
    const nextColor = next ? next.color : tier.color;
    const chips = [level ? escapeHtml(levelLabel(level)) : "", petLine].filter(Boolean);
    ov.innerHTML = `<div class="pf-card" role="dialog" aria-modal="true" aria-label="Profil ${escapeHtml(shortName(name))}">
        <div class="pf-top"><div class="scene">${scene}</div><div class="pet">${petSvg(pet?.species || "none", stage, 165, "pet-svg", wear)}</div><button type="button" class="pf-x" aria-label="Tutup">×</button></div>
        <div class="pf-id"><div class="pf-shield">${tierBadge(tier, 46)}</div><div class="pf-name"><b>${escapeHtml(shortName(name).toUpperCase())}${me ? " (kamu)" : ""}</b><div class="pf-chips">${chips.map((c) => `<span>${c}</span>`).join("")}</div></div></div>
        <div class="pf-body">
            <div class="pf-tier"><div class="r"><b>${escapeHtml(tier.label)}</b><span>${xp.toLocaleString("id-ID")}${next ? ` / ${next.xp.toLocaleString("id-ID")}` : ""} XP</span></div>
                <div class="bar"><i style="width:${Math.max(3, Math.round(tierFor(xp).progress * 100))}%;background:linear-gradient(90deg, ${tier.color}, ${nextColor})"></i></div>
                <small>${next ? `${(next.xp - xp).toLocaleString("id-ID")} XP lagi ke ${escapeHtml(next.label)}` : "Tier tertinggi"}</small></div>
            <div class="pf-sec">Lencana petualangan<span>${got} / ${ADVENTURE_MAPS.length}</span></div>
            <div class="pf-badges">${ADVENTURE_MAPS.map((m) => {
                const on = badges.includes(m.key);
                return `<div class="${on ? "" : "off"}">${adventureBadgeSvg(m.key, 50, on)}<span>${on ? `Penjelajah ${escapeHtml(m.name)}` : `Kalahkan ${escapeHtml(m.boss)}`}</span></div>`;
            }).join("")}</div>
            <div id="pfH2h"></div>
            ${canChallenge && !me ? '<button type="button" class="pf-btn" id="pfDuel">Tantang duel</button>' : ""}
        </div></div>`;
    document.body.appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest(".pf-x")) close(); });
    ov.querySelector("#pfDuel")?.addEventListener("click", () => {
        close();
        if (onChallenge) onChallenge(uid);
        else location.href = `duel.html?lawan=${encodeURIComponent(uid)}`;
    });
    // Rekor duel kamu vs dia (duels bisa berupa Promise)
    if (myUid && !me && duels) {
        Promise.resolve(duels).then((list) => {
            const h = headToHead(list, myUid, uid);
            const box = ov.querySelector("#pfH2h");
            if (!box) return;
            const total = h.win + h.lose + h.draw;
            const who = escapeHtml(shortName(name).split(" ")[0]);
            const head = !total ? "Belum pernah duel" : h.win > h.lose ? `Kamu unggul atas ${who}` : h.lose > h.win ? `${who} unggul atas kamu` : "Masih imbang";
            box.innerHTML = `<div class="pf-duel"><span class="s">${h.win} – ${h.lose}</span><span class="t"><b>${head}</b>${h.win} menang · ${h.lose} kalah · ${h.draw} seri</span></div>`;
        }).catch(() => {});
    }
    ov.querySelector(".pf-x").focus();
}
