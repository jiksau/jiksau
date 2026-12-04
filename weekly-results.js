// =====================================================================
//  weekly-results.js - Hasil akhir tiap minggu (rekap & riwayat juara)
// ---------------------------------------------------------------------
//  Website tidak punya server, jadi hasil minggu yang sudah selesai
//  "dibekukan" ke koleksi weeklyResults/{Senin} oleh admin: otomatis
//  setiap kali admin membuka admin.html atau papan peringkat.
//  Selama belum dibekukan, hasil dihitung langsung dari gameScores.
//
//  weeklyResults/{week}: week, ranking [{uid, name, level, points, packs, rank}],
//  players, savedAt. ranking = papan Semua Jenjang; papan per jenjang
//  diturunkan dengan levelRanking().
// =====================================================================

import { getApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import {
    getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, arrayUnion, query, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { weeklyPoints, rankPlayers, finishedWeeks, seasonWeeks, weekKeyFor, weekEndMs, seasonRanking, HOLIDAY, FIRST_WEEK, TEAM, teamProgress } from "./ec-common.js?v=2026-12-04-16";

const db = () => getFirestore(getApp());
const slim = (r) => ({ uid: r.uid, name: r.name || "Siswa", level: r.level || null, points: r.points, packs: r.packs, rank: r.rank });

// Hitung langsung dari skor (dipakai sebelum minggu dibekukan)
export async function computeWeek(key) {
    const snap = await getDocs(query(collection(db(), "gameScores"), where("week", "==", key)));
    return rankPlayers(weeklyPoints(snap.docs.map((d) => d.data()))).map(slim);
}

// Peringkat akhir Semua Jenjang untuk satu minggu yang sudah selesai
export async function getWeekResult(key) {
    try {
        const snap = await getDoc(doc(db(), "weeklyResults", key));
        if (snap.exists()) return snap.data().ranking || [];
    } catch (e) {
        console.warn("Gagal membaca hasil minggu:", e);
    }
    return computeWeek(key);
}

// Semua minggu yang sudah selesai, terbaru dulu: [{week, ranking}].
// Minggu yang belum dibekukan dihitung langsung (maks. 4 terbaru).
export async function loadHistory() {
    const saved = {};
    try {
        const snap = await getDocs(collection(db(), "weeklyResults"));
        snap.docs.forEach((d) => { saved[d.id] = d.data().ranking || []; });
    } catch (e) {
        console.warn("Gagal membaca riwayat juara:", e);
    }
    const weeks = finishedWeeks();
    const missing = weeks.filter((k) => !saved[k]).slice(0, 4);
    const live = await Promise.all(missing.map((k) => computeWeek(k).catch(() => null)));
    missing.forEach((k, i) => { if (live[i]) saved[k] = live[i]; });
    return weeks.filter((k) => saved[k]).map((k) => ({ week: k, ranking: saved[k] }));
}

// Peringkat tiap minggu dalam satu musim yang sudah berjalan: [{week, ranking}].
// Minggu ini selalu dihitung langsung; minggu yang akan datang dilewati.
export async function loadSeasonWeeks(season) {
    const now = weekKeyFor();
    const keys = seasonWeeks(season).filter((k) => k <= now && k >= FIRST_WEEK);
    const lists = await Promise.all(keys.map((k) => k === now ? computeWeek(k) : getWeekResult(k)));
    return keys.map((k, i) => ({ week: k, ranking: lists[i] }));
}

// Khusus admin: bekukan minggu selesai yang belum tersimpan
export async function archiveFinishedWeeks() {
    const have = new Set((await getDocs(collection(db(), "weeklyResults"))).docs.map((d) => d.id));
    let saved = 0;
    // Minggu lalu baru dibekukan 1 jam setelah Senin 00.00: skor yang tertunda
    // karena offline masih boleh masuk selama 1 jam itu (lihat firestore.rules).
    for (const key of finishedWeeks(new Date(Date.now() - 60 * 60 * 1000))) {
        if (have.has(key)) continue;
        const ranking = await computeWeek(key);
        await setDoc(doc(db(), "weeklyResults", key), { week: key, ranking, players: ranking.length, savedAt: serverTimestamp() });
        saved++;
    }
    return saved;
}

// Khusus admin: hadiah Juara Musim Liburan (HOLIDAY.prize, tidak dijual) untuk
// juara 1-3 Semua Jenjang (peringkat kembar ikut). Berjalan setelah musim
// selesai + 1 jam kelonggaran skor offline, sesudah archiveFinishedWeeks.
// Aman dijalankan berkali-kali: siswa yang sudah punya barangnya dilewati;
// setelah selesai ditandai di browser admin agar tidak dicek lagi.
export async function awardHolidayPrize() {
    const weeks = seasonWeeks(HOLIDAY.season);
    if (Date.now() < weekEndMs(weeks[weeks.length - 1]) + 60 * 60 * 1000) return 0;
    const mark = `ec-prize-${HOLIDAY.season}`;
    try { if (localStorage.getItem(mark)) return 0; } catch { /* abaikan */ }
    const winners = seasonRanking(await loadSeasonWeeks(HOLIDAY.season), weekKeyFor()).filter((r) => r.rank <= 3);
    let given = 0;
    for (const r of winners) {
        const snap = await getDoc(doc(db(), "users", r.uid));
        if (!snap.exists() || (snap.data().items || []).includes(HOLIDAY.prize)) continue;
        await updateDoc(snap.ref, { items: arrayUnion(HOLIDAY.prize) });
        given++;
    }
    try { localStorage.setItem(mark, "1"); } catch { /* abaikan */ }
    return given;
}

// Tantangan Bersama: peringkat tiap minggu yang sudah berjalan [{week, ranking}].
// currentRanking (opsional): peringkat minggu ini yang sudah dihitung halaman,
// supaya gameScores minggu ini tidak dibaca dua kali.
export async function loadTeamWeeks(currentRanking = null) {
    const now = weekKeyFor();
    const keys = TEAM.weeks.filter((k) => k <= now);
    const lists = await Promise.all(keys.map((k) => k === now
        ? (currentRanking ? Promise.resolve(currentRanking) : computeWeek(k))
        : getWeekResult(k)));
    return keys.map((k, i) => ({ week: k, ranking: lists[i] }));
}

// Khusus admin: hadiah Tantangan Bersama (TEAM.prize) untuk semua siswa yang
// menyumbang minimal 1 poin, HANYA jika total mencapai TEAM.target. Berjalan
// setelah minggu terakhir selesai + 1 jam kelonggaran, sesudah archiveFinishedWeeks.
// Aman dijalankan berkali-kali (yang sudah punya dilewati; ditandai di browser admin).
export async function awardTeamPrize() {
    if (!(TEAM.target > 0)) return 0;
    if (Date.now() < weekEndMs(TEAM.weeks[TEAM.weeks.length - 1]) + 60 * 60 * 1000) return 0;
    const mark = `ec-team-prize-${HOLIDAY.season}`;
    try { if (localStorage.getItem(mark)) return 0; } catch { /* abaikan */ }
    const { total, uids } = teamProgress(await loadTeamWeeks());
    let given = 0;
    if (total >= TEAM.target) {
        for (const uid of uids) {
            const snap = await getDoc(doc(db(), "users", uid));
            if (!snap.exists() || (snap.data().items || []).includes(TEAM.prize)) continue;
            await updateDoc(snap.ref, { items: arrayUnion(TEAM.prize) });
            given++;
        }
    }
    try { localStorage.setItem(mark, "1"); } catch { /* abaikan */ }
    return given;
}
