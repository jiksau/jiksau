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

import { escapeHtml, shortName, levelLabel, ADVENTURE_MAPS, adventureBadgeSvg } from "./ec-common.js?v=2026-12-04-20";
import { tierFor, tierBadge, duelOutcome, TIERS } from "./tiers.js?v=2026-12-04-20";
import { petSvg, stageForTier, itemSvg, PET_SPECIES, STAGES } from "./pets.js?v=2026-12-04-20";

const CSS = `
.pf-ov { position: fixed; inset: 0; z-index: 60; background: rgba(16,24,40,.45); display: grid; align-items: end; justify-items: center; animation: pfIn .15s ease; }
@media (min-width: 560px) { .pf-ov { align-items: center; } }
@keyframes pfIn { from { opacity: 0; } }
.pf-card { width: min(440px, 100%); max-height: 92vh; overflow: auto; background: var(--surface, #fff); color: var(--text, #1f2a44); border-radius: 22px 22px 0 0; padding: 0 0 16px; box-shadow: 0 -8px 30px rgba(0,0,0,.18); }
@media (min-width: 560px) { .pf-card { border-radius: 22px; } }
.pf-top { position: relative; height: 150px; overflow: hidden; background: linear-gradient(160deg, #cfe8ff, #eaf5ff); line-height: 0; }
.pf-top .scene { position: absolute; inset: 0; }
.pf-top .scene svg { width: 100%; height: 100%; }
.pf-top .pet { position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); }
.pf-x { position: absolute; top: 10px; right: 10px; z-index: 2; width: 34px; height: 34px; border-radius: 50%; border: 0; background: rgba(255,255,255,.9); font-size: 20px; line-height: 1; cursor: pointer; color: #1f2a44; }
.pf-body { padding: 12px 16px 0; display: grid; gap: 12px; }
.pf-name { text-align: center; }
.pf-name b { display: block; font-size: 20px; letter-spacing: .02em; }
.pf-name small { color: var(--muted, #667); font-size: 13px; }
.pf-tier { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; background: var(--soft, #eef2f0); }
.pf-tier b { display: block; font-size: 15px; }
.pf-tier small { color: var(--muted, #667); font-size: 12.5px; }
.pf-sec { font-size: 13px; font-weight: 800; color: var(--muted, #667); margin: 2px 2px -4px; }
.pf-badges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pf-badges div { display: grid; justify-items: center; gap: 4px; padding: 10px 4px; border-radius: 14px; background: var(--soft, #eef2f0); text-align: center; font-size: 11.5px; font-weight: 700; line-height: 1.25; }
.pf-badges div.off { color: var(--muted, #889); font-weight: 600; }
.pf-h2h { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; text-align: center; }
.pf-h2h div { padding: 8px 4px; border-radius: 14px; background: var(--soft, #eef2f0); }
.pf-h2h b { display: block; font-size: 20px; }
.pf-h2h small { color: var(--muted, #667); font-size: 12px; }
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
    ov.innerHTML = `<div class="pf-card" role="dialog" aria-modal="true" aria-label="Profil ${escapeHtml(shortName(name))}">
        <div class="pf-top"><div class="scene">${scene}</div><div class="pet">${petSvg(pet?.species || "none", stage, 130, "pet-svg", wear)}</div><button type="button" class="pf-x" aria-label="Tutup">×</button></div>
        <div class="pf-body">
            <div class="pf-name"><b>${escapeHtml(shortName(name).toUpperCase())}${me ? " (kamu)" : ""}</b><small>${level ? escapeHtml(levelLabel(level)) + " · " : ""}${petLine}</small></div>
            <div class="pf-tier">${tierBadge(tier, 40)}<span><b>${escapeHtml(tier.label)}</b><small>${xp.toLocaleString("id-ID")} XP${next ? ` · ${(next.xp - xp).toLocaleString("id-ID")} XP lagi ke ${escapeHtml(next.label)}` : " · tier tertinggi"}</small></span></div>
            <div class="pf-sec">Lencana petualangan</div>
            <div class="pf-badges">${ADVENTURE_MAPS.map((m) => {
                const on = badges.includes(m.key);
                return `<div class="${on ? "" : "off"}">${adventureBadgeSvg(m.key, 38, on)}<span>${on ? `Penjelajah ${escapeHtml(m.name)}` : "Belum"}</span></div>`;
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
            box.innerHTML = `<div class="pf-sec" style="margin-bottom:8px">Duel kamu vs dia</div><div class="pf-h2h"><div><b>${h.win}</b><small>kamu menang</small></div><div><b>${h.lose}</b><small>kamu kalah</small></div><div><b>${h.draw}</b><small>seri</small></div></div>`;
        }).catch(() => {});
    }
    ov.querySelector(".pf-x").focus();
}
