// Hálózatok 14–15 — Minimalista iOS stílusú Tanári Megfigyelő Felület (0 emoji)
(function () {
  const VALID_PINS = ["tanar2026", "dori123"];
  const ROOM = window.getNetQuestRoom();
  const LOCK_STORAGE_KEY = "netquest_finished_lock_v1_" + ROOM;
  const BREAK_START_SEC = 10 * 3600 + 10 * 60; // 10:10:00
  const BREAK_END_SEC = 10 * 3600 + 20 * 60;   // 10:20:00
  // Az egyes pályák kumulatív maximális pontjai (curriculum.js alapján, 0..12 pálya)
  const CUMULATIVE_STAGE_MAX = [0, 289, 626, 905, 1308, 1578, 1863, 2092, 2285, 2604, 2935, 3300, 3815];
  const TIE_GAP_PCT = 1.5; // 1,5%-on belüli különbségnél megosztott helyezés
  const ico = (name, size = 15) => window.IOS_ICONS.svg(name, size);

  // Megosztott helyezések kiosztása (1,5%-on belül azonos helyezés, verseny-sorszámozással)
  function assignSharedPlaces(sortedList, getScore) {
    const placeCounts = new Map();
    const places = [];
    let anchorScore = null;
    let currentPlace = 1;

    sortedList.forEach((item, idx) => {
      const sc = getScore(item);
      if (idx === 0) {
        currentPlace = 1;
        anchorScore = sc;
      } else if (sc > 0 && anchorScore !== null && (anchorScore - sc) <= TIE_GAP_PCT) {
        // Megosztott helyezés: marad az aktuális helyezés
      } else {
        currentPlace = idx + 1;
        anchorScore = sc;
      }
      places.push(currentPlace);
      placeCounts.set(currentPlace, (placeCounts.get(currentPlace) || 0) + 1);
    });

    return sortedList.map((item, idx) => ({
      item,
      place: places[idx],
      isShared: (placeCounts.get(places[idx]) || 0) > 1
    }));
  }

  function nowSecOfDay() {
    const d = new Date();
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  }

  function isBreakTimeNow() {
    const s = nowSecOfDay();
    return s >= BREAK_START_SEC && s < BREAK_END_SEC;
  }

  function parseTimeStrToSec(str) {
    const m = String(str || "").match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return null;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0);
  }

  // Kiszámolja, hogy egy [startSec, endSec] távol töltött intervallumból
  // hány másodperc esett a 10:10–10:20 szüneten KÍVÜLRE.
  function outsideBreakSeconds(startSec, endSec) {
    const total = Math.max(0, endSec - startSec);
    if (total === 0) return 0;
    const overlapStart = Math.max(startSec, BREAK_START_SEC);
    const overlapEnd = Math.min(endSec, BREAK_END_SEC);
    const overlap = Math.max(0, overlapEnd - overlapStart);
    return Math.max(0, total - overlap);
  }

  function effectiveAwayLogSec(logEntry) {
    const rawSec = Number(logEntry && logEntry.sec) || 0;
    if (rawSec <= 0) return 0;
    const endSec = parseTimeStrToSec(logEntry.at);
    if (endSec == null) return rawSec;
    const startSec = Math.max(0, endSec - rawSec);
    return outsideBreakSeconds(startSec, endSec);
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    if (s < 60) return `${s} mp`;
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}p ${r}mp`;
  }

  function beepAlert() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 840;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => { osc.stop(); ctx.close(); }, 160);
    } catch {}
  }

  const TeacherApp = {
    authenticated: false,
    sync: null,
    syncStatus: { state: "connecting", text: "Csatlakozás..." },
    students: new Map(),
    finishedLocks: new Map(), // name -> lezárt 12/12 pillanatkép (utána nem számolunk kilépést)
    filter: "all",
    sortBy: "away_first",
    soundAlert: true,
    cheatLocked: false,
    clearedBeforeTs: 0,
    showFullRanking: true,
    tickTimer: null,

    init() {
      try {
        if (sessionStorage.getItem("netquest_teacher_auth") === "1") {
          this.authenticated = true;
        }
        const savedCtrl = localStorage.getItem("netquest_control_" + ROOM);
        if (savedCtrl) {
          const c = JSON.parse(savedCtrl);
          if (typeof c.cheatLocked === "boolean") this.cheatLocked = c.cheatLocked;
        }
        const savedLocks = localStorage.getItem(LOCK_STORAGE_KEY);
        if (savedLocks) {
          const parsed = JSON.parse(savedLocks);
          const minTs = Date.now() - 3 * 60 * 60 * 1000;
          if (parsed && typeof parsed === "object") {
            Object.entries(parsed).forEach(([k, v]) => {
              if (v && (v.lockedAt || 0) >= minTs) {
                this.finishedLocks.set(k, v);
                this.students.set(k, v);
              }
            });
          }
        }
      } catch {}

      if (this.authenticated) this.startLive();
      else this.renderPinGate();
    },

    saveFinishedLocks() {
      try {
        const obj = {};
        this.finishedLocks.forEach((v, k) => { obj[k] = v; });
        localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(obj));
      } catch {}
    },

    renderPinGate(errMsg = "") {
      const root = document.getElementById("teacherRoot");
      root.innerHTML = `
        <div class="pin-gate">
          <div class="pin-icon">${ico("lock", 22)}</div>
          <h1>Tanári felület</h1>
          <p>14–15. modul felkészítő — élő pontszám és fókuszfigyelés</p>
          ${errMsg ? `<div class="pin-err">${esc(errMsg)}</div>` : ""}
          <form id="pinForm">
            <input id="pinInput" class="pin-input" type="password" placeholder="Tanári PIN kód" autofocus />
            <button type="submit" class="t-btn primary" style="width:100%;justify-content:center;padding:12px;font-size:15px">Belépés</button>
          </form>
          <div style="margin-top:16px">
            <a href="index.html" style="color:var(--blue);font-size:13.5px;text-decoration:none;font-weight:500">Vissza a diák oldalra</a>
          </div>
        </div>`;

      document.getElementById("pinForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const val = (document.getElementById("pinInput").value || "").trim().toLowerCase();
        if (VALID_PINS.includes(val)) {
          this.authenticated = true;
          try { sessionStorage.setItem("netquest_teacher_auth", "1"); } catch {}
          this.startLive();
        } else {
          this.renderPinGate("Hibás tanári PIN kód.");
        }
      });
    },

    startLive() {
      this.sync = new window.ClassroomSync("teacher", {
        room: ROOM,
        onStatusChange: (state, text) => {
          this.syncStatus = { state, text };
          this.render();
        },
        onControlUpdate: (ctrl) => {
          if (!ctrl) return;
          if (typeof ctrl.cheatLocked === "boolean") this.cheatLocked = ctrl.cheatLocked;
          this.render();
        },
        onStudentUpdate: (payload) => {
          if (!payload || !payload.name) return;
          if (!window.RosterUtil.isValidStudent(payload.name)) return;

          // Ha a diák már végzett (12/12) és le lett zárva, többé ne módosítsuk és ne számoljuk a kilépéseit!
          if (this.finishedLocks.has(payload.name)) return;

          if (payload._lwtOffline) {
            const existing = this.students.get(payload.name);
            if (existing) {
              existing.focusState = "offline";
              existing.lastSeen = payload.disconnectedAt || Date.now();
              this.render();
            }
            return;
          }

          // Csak az elmúlt 3 óra üzeneteit és az aktuális munkamenetben történt nullázás utániakat mutatjuk
          const msgTs = payload.lastSeen || Date.now();
          const minTs = Math.max(Date.now() - 3 * 60 * 60 * 1000, this.clearedBeforeTs || 0);
          if (msgTs < minTs) return;

          const prev = this.students.get(payload.name);
          if (prev && prev.lastSeen && payload.lastSeen && payload.lastSeen < prev.lastSeen) return;

          // Ha most érte el a 12/12-t, azonnal lezárjuk az állapotát!
          const totalStages = payload.totalStages || 12;
          if ((payload.completedCount || 0) >= totalStages) {
            const lockedSnap = {
              ...payload,
              focusState: "finished",
              awaySince: null,
              lockedAt: payload.lastSeen || Date.now(),
              _finishedLocked: true
            };
            this.finishedLocks.set(payload.name, lockedSnap);
            this.students.set(payload.name, lockedSnap);
            this.saveFinishedLocks();
            this.render();
            return;
          }

          // Szünetben (10:10–10:20) ne sípoljon elkalandozásra
          if (!isBreakTimeNow() && this.soundAlert && payload.focusState === "away" && (!prev || prev.focusState !== "away")) {
            beepAlert();
          }

          this.students.set(payload.name, payload);
          this.render();
        }
      });

      const minLocalTs = Date.now() - 3 * 60 * 60 * 1000;
      this.sync.loadLocalMirror().forEach((p) => {
        if (window.RosterUtil.isValidStudent(p.name) && (p.lastSeen || 0) >= minLocalTs) {
          this.students.set(p.name, p);
        }
      });

      this.render();
      clearInterval(this.tickTimer);
      this.tickTimer = setInterval(() => this.render(), 2000);
    },

    // Sebességtől független, modulonkénti %-os és pontosság-alapú rangsor-kalkulátor
    // (csak az >5 mp-es, 10:10–10:20 szüneten kívüli elhagyásokat bünteti)
    computeRankMetrics(data) {
      if (!data) {
        return {
          rawXP: 0,
          accuracyPct: 0,
          stagePct: 0,
          qualityPct: 0,
          completedCount: 0,
          sigAwayCount: 0,
          sigAwaySec: 0,
          minorAwayCount: 0,
          breakIgnoredCount: 0,
          penaltyPct: 0,
          finalScore: 0,
          eligibleTop3: false
        };
      }

      const rawXP = data.totalXP || 0;
      const accuracyPct = data.accuracyPct || 0;
      const completedCount = Math.max(0, Math.min(12, data.completedCount || 0));
      const logs = Array.isArray(data.awayLog) ? data.awayLog : [];

      let sigAwayCount = 0;
      let sigAwaySec = 0;
      let minorAwayCount = 0;
      let breakIgnoredCount = 0;

      for (const l of logs) {
        const rawSec = Number(l && l.sec) || 0;
        const effSec = effectiveAwayLogSec(l);
        if (rawSec > 0 && effSec === 0) {
          breakIgnoredCount += 1;
        } else if (effSec > 5) {
          sigAwayCount += 1;
          sigAwaySec += effSec;
        } else if (effSec > 0) {
          minorAwayCount += 1;
        }
      }

      // Ha épp MOST van távol (és még nem végzett 12/12-vel!), csak a szüneten KÍVÜLI >5 mp számít
      const isFinished = data._finishedLocked || completedCount >= (data.totalStages || 12);
      if (!isFinished && data.focusState === "away" && data.awaySince) {
        const startDate = new Date(data.awaySince);
        const startSec = startDate.getHours() * 3600 + startDate.getMinutes() * 60 + startDate.getSeconds();
        const endSec = nowSecOfDay();
        const liveEffSec = endSec >= startSec
          ? outsideBreakSeconds(startSec, endSec)
          : (isBreakTimeNow() ? 0 : Math.round((Date.now() - data.awaySince) / 1000));
        if (liveEffSec > 5) {
          sigAwayCount += 1;
          sigAwaySec += liveEffSec;
        }
      }

      // 1) Modulonkénti pont-teljesítmény % (NEM a nyers összpont, így a gyors végigpörgetés nem ad előnyt!)
      // Ha pl. 5 pályát csinált meg, az 5 pálya elméleti maximumához viszonyítjuk a pontját.
      const expectedMax = completedCount > 0 ? CUMULATIVE_STAGE_MAX[completedCount] : 0;
      const stagePct = expectedMax > 0
        ? Math.min(100, Math.round((rawXP / expectedMax) * 100))
        : (rawXP > 0 ? Math.min(100, accuracyPct) : 0);

      // 2) Minőségi teljesítmény %: Pontosság (60%) + Modulonkénti pont % (40%)
      // Ha a 12. vizsgapályát is megcsinálta, a vizsga % is beleszámít (50% pontosság + 25% modul% + 25% vizsga%)
      let qualityPct = 0;
      if (completedCount === 0 && rawXP === 0) {
        qualityPct = 0;
      } else if (data.examPct != null) {
        qualityPct = Math.round(accuracyPct * 0.50 + stagePct * 0.25 + data.examPct * 0.25);
      } else if (completedCount > 0) {
        qualityPct = Math.round(accuracyPct * 0.60 + stagePct * 0.40);
      } else {
        qualityPct = accuracyPct;
      }

      // 3) Előrehaladás-szorzó: 0.55 + 0.45 * (kész / 12)
      // Így a minőség (%) a fő szempont, de aki 3x több pályát csinált meg jól,
      // az megelőzi azt, aki csak harmadannyinál jár — míg a 60%-os végigpörgetés továbbra sem nyer!
      const totalStages = data.totalStages || 12;
      const progressFactor = 0.55 + 0.45 * Math.min(1, completedCount / totalStages);
      const weightedQuality = qualityPct * progressFactor;

      // 4) Progresszív büntetés kizárólag az >5 mp-es (szüneten kívüli) elhagyásokra
      let countPenalty = 0;
      if (sigAwayCount === 1) countPenalty = 10;
      else if (sigAwayCount === 2) countPenalty = 22;
      else if (sigAwayCount === 3) countPenalty = 38;
      else if (sigAwayCount === 4) countPenalty = 55;
      else if (sigAwayCount >= 5) countPenalty = Math.min(85, 55 + (sigAwayCount - 4) * 12);

      const timePenalty = sigAwayCount > 0 ? Math.min(20, Math.floor(sigAwaySec / 30) * 3) : 0;
      const penaltyPct = sigAwayCount === 0 ? 0 : Math.min(90, countPenalty + timePenalty);

      // Végső rangsor-eredmény 0..100 skálán (100 = 12/12 pálya, 100% minőség, 0 elhagyás)
      const finalScore = Math.max(0, Math.round(weightedQuality * (1 - penaltyPct / 100) * 10) / 10);

      // Top 3 / 5-ös jogosultság: legalább 2 kész pálya + max 2 db >5 mp elhagyás + <60 mp távol
      const eligibleTop3 = completedCount >= 2 && sigAwayCount <= 2 && sigAwaySec < 60;

      return {
        rawXP,
        accuracyPct,
        stagePct,
        qualityPct,
        completedCount,
        sigAwayCount,
        sigAwaySec,
        minorAwayCount,
        breakIgnoredCount,
        penaltyPct,
        finalScore,
        eligibleTop3
      };
    },

    classifyStudent(name) {
      const data = this.students.get(name);
      if (!data) {
        return {
          name, joined: false, liveState: "notjoined",
          badgeText: "Nem lépett be", badgeCls: "sb-none", cardCls: "st-notjoined",
          priority: 5, data: null
        };
      }

      const now = Date.now();
      const ageSec = Math.max(0, Math.round((now - (data.lastSeen || now)) / 1000));
      const liveState = data.focusState || "active";

      // 12/12 kész -> lezárva, többé nem figyeljük a kilépéseit
      if (data._finishedLocked || (data.completedCount || 0) >= (data.totalStages || 12)) {
        return {
          name, joined: true, liveState: "finished",
          badgeText: "Lezárva (12/12 kész)", badgeCls: "sb-active", cardCls: "st-active",
          priority: 4, data
        };
      }

      // Szünet (10:10–10:20) alatt ne riasszon pirossal
      if (isBreakTimeNow() && (liveState === "away" || liveState === "blur" || liveState === "offline" || ageSec > 38)) {
        return {
          name, joined: true, liveState: "break",
          badgeText: "Szünet (10:10–10:20)", badgeCls: "sb-offline", cardCls: "",
          priority: 4, data
        };
      }

      if (liveState === "away") {
        const awayLiveSec = data.awaySince ? Math.max(1, Math.round((now - data.awaySince) / 1000)) : ageSec;
        return {
          name, joined: true, liveState: "away",
          badgeText: `Más app / fül (${fmtDur(awayLiveSec)})`, badgeCls: "sb-away", cardCls: "st-away",
          priority: 0, data
        };
      }
      if (liveState === "blur") {
        return {
          name, joined: true, liveState: "blur",
          badgeText: "Fókusz elveszett", badgeCls: "sb-blur", cardCls: "st-blur",
          priority: 1, data
        };
      }
      if (liveState === "offline" || ageSec > 38) {
        return {
          name, joined: true, liveState: "offline",
          badgeText: `Nincs jel (${fmtDur(ageSec)})`, badgeCls: "sb-offline", cardCls: "st-notjoined",
          priority: 2, data
        };
      }
      if (liveState === "idle") {
        return {
          name, joined: true, liveState: "idle",
          badgeText: "Tétlen (>90 mp)", badgeCls: "sb-idle", cardCls: "st-idle",
          priority: 3, data
        };
      }
      return {
        name, joined: true, liveState: "active",
        badgeText: "Aktív", badgeCls: "sb-active", cardCls: "st-active",
        priority: 4, data
      };
    },

    exportCsv() {
      const headers = [
        "Helyezés", "Név", "Állapot", "Rangsor eredmény (%)", "Top 3 jogosult",
        "Modul-teljesítmény (%)", "Pontosság (%)", "Nyers pont", "Haladás (%)", "Kész pályák",
        "14. Modul pont", "15. Modul pont", "Dolgozat-szimulátor %", "Javasolt jegy",
        "Elhagyás (>5 mp) db", "Elhagyás (>5 mp) mp", "Büntetés (%)", "Összes elhagyás (<=5mp is)", "Aktuális pálya"
      ];

      const enriched = window.STUDENT_ROSTER.map((name) => {
        const info = this.classifyStudent(name);
        const rm = this.computeRankMetrics(info.data);
        return { name, info, rm };
      }).sort((a, b) => {
        const aHas = a.rm.completedCount > 0 ? 1 : 0;
        const bHas = b.rm.completedCount > 0 ? 1 : 0;
        if (bHas !== aHas) return bHas - aHas;
        if (b.rm.finalScore !== a.rm.finalScore) return b.rm.finalScore - a.rm.finalScore;
        if (b.rm.accuracyPct !== a.rm.accuracyPct) return b.rm.accuracyPct - a.rm.accuracyPct;
        if (b.rm.completedCount !== a.rm.completedCount) return b.rm.completedCount - a.rm.completedCount;
        return a.name.localeCompare(b.name, "hu");
      });

      const joinedEnriched = enriched.filter((e) => e.info.joined);
      const placedMap = new Map();
      assignSharedPlaces(joinedEnriched, (e) => e.rm.finalScore).forEach((p) => {
        placedMap.set(p.item.name, p);
      });

      const rows = enriched.map(({ name, info, rm }) => {
        const d = info.data;
        if (!d) {
          return ["—", name, "Nem lépett be", 0, "Nem", 0, 0, 0, 0, "0/12", 0, 0, "", "", 0, 0, 0, 0, ""];
        }
        const pl = placedMap.get(name);
        const placeLabel = pl ? (pl.isShared ? `${pl.place}. (megosztott)` : `${pl.place}.`) : "—";
        return [
          placeLabel, name, info.badgeText, rm.finalScore, rm.eligibleTop3 ? "Igen" : "Kizárva",
          rm.stagePct, d.accuracyPct || 0, d.totalXP || 0, d.progressPct || 0,
          `${d.completedCount || 0}/${d.totalStages || 12}`,
          d.m14Points || 0, d.m15Points || 0,
          d.examPct != null ? d.examPct : "", d.examGrade != null ? d.examGrade : "",
          rm.sigAwayCount, rm.sigAwaySec, rm.penaltyPct, d.awayCount || 0, d.currentStage || ""
        ];
      });

      const csvBody = [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
        .join("\r\n");

      const blob = new Blob(["\uFEFF" + csvBody], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `14_15_modul_eredmenyek_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    resetAllStudents() {
      if (!confirm("Új órát indítasz és nullázod az összes diák eddigi pontját és elkalandozás-naplóját?")) return;
      this.clearedBeforeTs = Date.now();
      this.students.clear();
      this.finishedLocks.clear();
      try { localStorage.removeItem(LOCK_STORAGE_KEY); } catch {}
      window.STUDENT_ROSTER.forEach((n) => this.sync.clearStudentRetained(n));
      this.sync.sendTeacherControl({ resetEpoch: this.clearedBeforeTs, cheatLocked: this.cheatLocked });
      this.render();
    },

    toggleCheatLock() {
      this.cheatLocked = !this.cheatLocked;
      this.sync.sendTeacherControl({ cheatLocked: this.cheatLocked });
      this.render();
    },

    openAwayModal(name) {
      const d = this.students.get(name);
      const rm = this.computeRankMetrics(d);
      const logs = (d && Array.isArray(d.awayLog)) ? d.awayLog : [];
      const bg = document.createElement("div");
      bg.className = "modal-bg";
      bg.innerHTML = `
        <div class="modal-panel">
          <div class="modal-hdr">
            <span>${esc(name)} — Elkalandozás napló</span>
            <button class="t-btn" id="closeLogBtn" aria-label="Bezárás">${ico("x", 15)}</button>
          </div>
          <div class="modal-content">
            <div style="margin-bottom:12px;color:var(--label-2);line-height:1.5">
              Számított (&gt;5 mp, szüneten kívüli) elhagyás: <b style="color:${rm.sigAwayCount > 0 ? "var(--red)" : "#1E7B34"}">${rm.sigAwayCount} db (${fmtDur(rm.sigAwaySec)})</b><br>
              Rangsor-büntetés: <b style="color:${rm.penaltyPct > 0 ? "var(--red)" : "#1E7B34"}">-${rm.penaltyPct}%</b> •
              Top 3 jogosultság: <b>${rm.eligibleTop3 ? "Jogosult" : "Kizárva"}</b><br>
              <span style="font-size:12px">A 10:10–10:20 közötti szünetben (${rm.breakIgnoredCount || 0} db), a &le;5 mp-es eseteknél (${rm.minorAwayCount} db), valamint 12/12 befejezés után a rendszer nem büntet.</span>
            </div>
            ${logs.length === 0
              ? `<div style="color:#1E7B34;font-weight:600">Nincs rögzített elkalandozás ennél a diáknál.</div>`
              : logs.map((l) => {
                const effSec = effectiveAwayLogSec(l);
                const isBreakSkip = (Number(l.sec) || 0) > 0 && effSec === 0;
                const isSig = effSec > 5;
                const tag = isBreakSkip ? "(10:10–10:20 szünet, nem számít)" : (!isSig ? "(&le;5 mp, nem büntetett)" : "");
                return `
                <div class="log-row" style="${isSig ? "border-left:3px solid var(--red)" : "opacity:0.6"}">
                  <div style="font-weight:500">${esc(l.at)} — ${esc(l.stage || "")} ${tag ? `<span style="font-size:11px;color:var(--label-2)">${tag}</span>` : ""}</div>
                  <div style="color:${isSig ? "var(--red)" : "var(--label-2)"};font-weight:700;white-space:nowrap">${fmtDur(l.sec)}</div>
                </div>`;
              }).join("")}
          </div>
        </div>`;
      document.body.appendChild(bg);
      bg.querySelector("#closeLogBtn").addEventListener("click", () => bg.remove());
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });
    },

    render() {
      const root = document.getElementById("teacherRoot");
      if (!root) return;

      const all = window.STUDENT_ROSTER.map((n) => {
        const info = this.classifyStudent(n);
        info.rank = this.computeRankMetrics(info.data);
        return info;
      });
      const joinedList = all.filter((s) => s.joined);
      const activeCount = all.filter((s) => s.liveState === "active").length;
      const awayNowList = all.filter((s) => s.liveState === "away" || s.liveState === "blur");
      const notJoinedCount = all.filter((s) => !s.joined).length;
      const avgXp = joinedList.length > 0
        ? Math.round(joinedList.reduce((acc, s) => acc + (s.data.totalXP || 0), 0) / joinedList.length)
        : 0;
      const avgProg = joinedList.length > 0
        ? Math.round(joinedList.reduce((acc, s) => acc + (s.data.progressPct || 0), 0) / joinedList.length)
        : 0;

      // Élő rangsor: NEM a gyorsaság számít, hanem a modulonkénti % + pontosság − >5 mp elhagyás-büntetés!
      const rankedJoined = joinedList.slice().sort((a, b) => {
        // Akinek még 0 kész pályája van, kerüljön a legaljára
        const aHas = a.rank.completedCount > 0 ? 1 : 0;
        const bHas = b.rank.completedCount > 0 ? 1 : 0;
        if (bHas !== aHas) return bHas - aHas;
        if (b.rank.finalScore !== a.rank.finalScore) return b.rank.finalScore - a.rank.finalScore;
        if (b.rank.accuracyPct !== a.rank.accuracyPct) return b.rank.accuracyPct - a.rank.accuracyPct;
        if (b.rank.completedCount !== a.rank.completedCount) return b.rank.completedCount - a.rank.completedCount;
        if (a.rank.sigAwayCount !== b.rank.sigAwayCount) return a.rank.sigAwayCount - b.rank.sigAwayCount;
        return a.name.localeCompare(b.name, "hu");
      });

      // Megosztott helyezések kiszámítása a teljes rangsorra (1,5%-on belül azonos helyezés)
      const rankedWithPlaces = assignSharedPlaces(rankedJoined, (s) => s.rank.finalScore);

      // Top 3 tiszta dobogó: KIZÁRÓLAG jogosult diákok (min. 2 pálya, max 2 db >5 mp elhagyás, <60 mp)
      // Megosztott helyezésekkel: minden olyan jogosult diák felkerül a dobogóra, akinek a helyezése <= 3!
      const eligibleSorted = rankedJoined.filter((s) => s.rank.eligibleTop3);
      const cleanTop3 = assignSharedPlaces(eligibleSorted, (s) => s.rank.finalScore)
        .filter((entry) => entry.place <= 3);
      const top3Names = new Set(cleanTop3.map((e) => e.item.name));

      let visible = all.filter((s) => {
        if (this.filter === "away") return s.liveState === "away" || s.liveState === "blur" || s.rank.sigAwayCount > 0;
        if (this.filter === "active") return s.liveState === "active";
        if (this.filter === "notjoined") return !s.joined;
        if (this.filter === "done") return s.data && (s.data.completedCount || 0) >= (s.data.totalStages || 12);
        return true;
      });

      visible.sort((a, b) => {
        if (this.sortBy === "rank_desc") {
          if (b.rank.finalScore !== a.rank.finalScore) return b.rank.finalScore - a.rank.finalScore;
          return b.rank.accuracyPct - a.rank.accuracyPct || a.name.localeCompare(b.name, "hu");
        }
        if (this.sortBy === "away_first") {
          if (a.priority !== b.priority) return a.priority - b.priority;
          return b.rank.finalScore - a.rank.finalScore || a.name.localeCompare(b.name, "hu");
        }
        if (this.sortBy === "xp_desc") return (b.data?.totalXP || -1) - (a.data?.totalXP || -1) || a.name.localeCompare(b.name, "hu");
        if (this.sortBy === "progress_desc") return (b.data?.progressPct || -1) - (a.data?.progressPct || -1) || a.name.localeCompare(b.name, "hu");
        if (this.sortBy === "away_count") return b.rank.sigAwayCount - a.rank.sigAwayCount || b.rank.sigAwaySec - a.rank.sigAwaySec;
        return a.name.localeCompare(b.name, "hu");
      });

      root.innerHTML = `
        <div class="t-wrap">
          <header class="t-header">
            <div class="t-title">
              <h1>Tanári megfigyelő — 14–15. modul</h1>
              <div class="t-sub">
                <span class="live-pill ${this.syncStatus.state === "connected" ? "" : "warn"}">
                  <span class="live-dot"></span> ${esc(this.syncStatus.text)}
                </span>
                ${isBreakTimeNow() ? `<span class="live-pill warn">Szünet aktív (10:10–10:20) — kilépések szüneteltetve</span>` : ""}
                <span>Szoba: <b>${esc(ROOM)}</b></span>
                <a href="index.html" style="color:var(--blue);text-decoration:none;font-weight:500">Diák nézet</a>
              </div>
            </div>
            <div class="t-actions">
              <button class="t-btn ${this.soundAlert ? "active-toggle" : ""}" id="toggleSoundBtn">${this.soundAlert ? ico("bell") : ico("bellOff")}<span>${this.soundAlert ? "Hang BE" : "Hang KI"}</span></button>
              <button class="t-btn ${this.cheatLocked ? "active-toggle" : ""}" id="toggleCheatBtn">${this.cheatLocked ? ico("lock") : ico("unlock")}<span>${this.cheatLocked ? "Jegyzet tiltva" : "Jegyzet engedve"}</span></button>
              <button class="t-btn primary" id="exportCsvBtn">${ico("download")}<span>CSV export</span></button>
              <button class="t-btn" id="printBtn">${ico("printer")}<span>Nyomtatás</span></button>
              <button class="t-btn danger" id="resetBtn">${ico("refresh")}<span>Nullázás</span></button>
            </div>
          </header>

          <section class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-val">${joinedList.length} / ${all.length}</div>
              <div class="kpi-lbl">Bejelentkezve</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-val" style="color:#1E7B34">${activeCount}</div>
              <div class="kpi-lbl">Aktívan dolgozik</div>
            </div>
            <div class="kpi-card ${awayNowList.length > 0 ? "alert-red" : ""}">
              <div class="kpi-val" style="color:${awayNowList.length > 0 ? "var(--red)" : "var(--label)"}">${awayNowList.length}</div>
              <div class="kpi-lbl">Más appban / fülön most</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-val">${avgXp} pont</div>
              <div class="kpi-lbl">Átlag (haladás: ${avgProg}%)</div>
            </div>
          </section>

          <section class="rank-panel">
            <div class="rank-header">
              <div>
                <h2>Élő Rangsor — Top 3 (5-ösre jogosultak)</h2>
                <div class="rank-rule">
                  Számítás: <b>Minőség%</b> (60% Pontosság + 40% Modul-%) × <b>Haladás-szorzó</b> (55% → 100%) − <b>&gt;5 mp elhagyás büntetés</b>. <b>Megosztott helyezés:</b> 1,5%-on belüli különbségnél. A 10:10–10:20 szünet és a 12/12 utáni kilépés <b>nem</b> számít.
                </div>
              </div>
              <button class="t-btn" id="toggleRankTableBtn">${this.showFullRanking ? "Táblázat elrejtése" : "Teljes rangsor mutatása"}</button>
            </div>

            ${cleanTop3.length === 0
              ? `<div style="font-size:13px;color:var(--label-2);padding:8px 0">Még nincs legalább 2 kész pályával és tiszta munkával vezető diák.</div>`
              : `<div class="podium-grid">
                  ${cleanTop3.map(({ item: s, place, isShared }) => `
                    <div class="podium-card place-${place}">
                      <div class="podium-num">${place}</div>
                      <div class="podium-info">
                        <div class="podium-name">${esc(s.name)} ${isShared ? `<span class="pen-tag pen-clean" style="margin-left:4px;font-size:10px">Megosztott ${place}.</span>` : ""}</div>
                        <div class="podium-meta">${s.rank.completedCount}/12 pálya • Pontosság: ${s.rank.accuracyPct}% • Modul: ${s.rank.stagePct}% • ${s.rank.sigAwayCount === 0 ? "0 elhagyás" : `${s.rank.sigAwayCount}x (-${s.rank.penaltyPct}%)`}</div>
                      </div>
                      <div class="podium-score">${s.rank.finalScore}%</div>
                    </div>`).join("")}
                </div>`}

            ${this.showFullRanking && rankedWithPlaces.length > 0 ? `
              <div class="rank-table-wrap">
                <table class="rank-table">
                  <thead>
                    <tr>
                      <th>Hely</th>
                      <th>Diák</th>
                      <th>Kész</th>
                      <th>Modul %</th>
                      <th>Pontosság</th>
                      <th>&gt;5 mp elhagyás</th>
                      <th>Büntetés</th>
                      <th>Eredmény %</th>
                      <th>Státusz</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rankedWithPlaces.map(({ item: s, place, isShared }) => {
                      const r = s.rank;
                      const isTop = top3Names.has(s.name);
                      const statusHtml = isTop
                        ? `<span class="pen-tag pen-clean">${isShared ? `Megosztott ${place}. (Top 3)` : "Top 3 jogosult"}</span>`
                        : (r.sigAwayCount >= 3 || r.sigAwaySec >= 60)
                          ? `<span class="pen-tag pen-dq">Kizárva Top 3-ból</span>`
                          : r.completedCount < 2
                            ? `<span class="pen-tag pen-warn">Min. 2 pálya kell</span>`
                            : r.sigAwayCount > 0
                              ? `<span class="pen-tag pen-warn">Büntetett (-${r.penaltyPct}%)</span>`
                              : `<span class="pen-tag pen-clean">Tiszta</span>`;
                      return `
                        <tr class="${isTop ? "is-top3" : (r.sigAwayCount >= 3 || r.sigAwaySec >= 60) ? "is-penalized" : ""}">
                          <td>
                            <b>${place}.</b>
                            ${isShared ? `<div style="font-size:10px;color:var(--blue);font-weight:600">megosztott</div>` : ""}
                          </td>
                          <td>
                            <div style="font-weight:600">${esc(s.name)}</div>
                            <div style="font-size:11px;color:var(--label-2)">${r.rawXP} pont • ${esc(s.data.currentStage || "Áttekintés")}</div>
                          </td>
                          <td>${r.completedCount}/12</td>
                          <td><b>${r.stagePct}%</b></td>
                          <td><b>${r.accuracyPct}%</b></td>
                          <td style="color:${r.sigAwayCount > 0 ? "var(--red)" : "#1E7B34"};font-weight:${r.sigAwayCount > 0 ? "600" : "500"}">
                            <button class="away-stat ${r.sigAwayCount > 0 ? "has-away" : ""}" data-log="${esc(s.name)}" style="padding:2px 6px">
                              ${r.sigAwayCount}x (${fmtDur(r.sigAwaySec)})
                            </button>
                          </td>
                          <td style="color:${r.penaltyPct > 0 ? "var(--red)" : "var(--label-2)"};font-weight:600">${r.penaltyPct > 0 ? `-${r.penaltyPct}%` : "0%"}</td>
                          <td style="font-weight:700;font-size:14.5px;color:var(--label)">${r.finalScore}%</td>
                          <td>${statusHtml}</td>
                        </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>` : ""}
          </section>

          <section class="controls-bar">
            <div class="filter-chips">
              <button class="chip ${this.filter === "all" ? "active" : ""}" data-f="all">Mind (${all.length})</button>
              <button class="chip red ${this.filter === "away" ? "active" : ""}" data-f="away">Elkalandozók &gt;5mp (${all.filter((s) => s.liveState === "away" || s.liveState === "blur" || s.rank.sigAwayCount > 0).length})</button>
              <button class="chip ${this.filter === "active" ? "active" : ""}" data-f="active">Aktívak (${activeCount})</button>
              <button class="chip ${this.filter === "notjoined" ? "active" : ""}" data-f="notjoined">Nem lépett be (${notJoinedCount})</button>
              <button class="chip ${this.filter === "done" ? "active" : ""}" data-f="done">Kész (${all.filter((s) => s.data && s.data.completedCount >= 12).length})</button>
            </div>
            <select id="sortSelect" class="sort-select">
              <option value="away_first" ${this.sortBy === "away_first" ? "selected" : ""}>Rendezés: Elkalandozók elöl</option>
              <option value="rank_desc" ${this.sortBy === "rank_desc" ? "selected" : ""}>Rendezés: Élő rangsor (büntetéssel)</option>
              <option value="xp_desc" ${this.sortBy === "xp_desc" ? "selected" : ""}>Rendezés: Nyers pontszám</option>
              <option value="progress_desc" ${this.sortBy === "progress_desc" ? "selected" : ""}>Rendezés: Haladás %</option>
              <option value="away_count" ${this.sortBy === "away_count" ? "selected" : ""}>Rendezés: &gt;5 mp elhagyások</option>
              <option value="name" ${this.sortBy === "name" ? "selected" : ""}>Rendezés: Névsor (A–Z)</option>
            </select>
          </section>

          <section class="students-grid">
            ${visible.map((s) => {
              const d = s.data;
              const xp = d ? d.totalXP || 0 : 0;
              const prog = d ? d.progressPct || 0 : 0;
              const done = d ? d.completedCount || 0 : 0;
              const tot = d ? d.totalStages || 12 : 12;
              const acc = d ? d.accuracyPct || 0 : 0;
              const r = s.rank;
              const examStr = d && d.examPct != null ? `${d.examPct}% (${d.examGrade})` : "—";
              return `
                <article class="stu-card ${s.cardCls}">
                  <div class="stu-top">
                    <div>
                      <div class="stu-name">${esc(s.name)}</div>
                      <div class="stu-stage">${d ? esc(d.currentStage || "Áttekintés") : "Még nem nyitotta meg"}</div>
                    </div>
                    <span class="status-badge ${s.badgeCls}"><span class="status-dot"></span>${esc(s.badgeText)}</span>
                  </div>

                  <div class="stu-pbar"><div class="stu-pfill" style="width:${prog}%"></div></div>

                  <div class="stu-metrics">
                    <div class="sm-box"><div class="sm-val">${r.finalScore}%</div><div class="sm-lbl">Rangsor</div></div>
                    <div class="sm-box"><div class="sm-val">${done}/${tot}</div><div class="sm-lbl">Modul: ${r.stagePct}%</div></div>
                    <div class="sm-box"><div class="sm-val">${acc}%</div><div class="sm-lbl">Pontosság</div></div>
                    <div class="sm-box"><div class="sm-val" style="color:var(--blue)">${examStr}</div><div class="sm-lbl">Vizsga</div></div>
                  </div>

                  ${d ? `
                    <div style="font-size:11.5px;color:var(--label-2);display:flex;justify-content:space-between">
                      <span>14. Modul: <b style="color:var(--label)">${d.m14Points || 0} pont</b></span>
                      <span>15. Modul: <b style="color:var(--label)">${d.m15Points || 0} pont</b></span>
                    </div>` : ""}

                  <div class="stu-footer">
                    <button class="away-stat ${r.sigAwayCount > 0 ? "has-away" : ""}" data-log="${esc(s.name)}">
                      ${r.sigAwayCount > 0 ? `${r.sigAwayCount}x (>5mp, -${r.penaltyPct}%) — Napló` : "0 elhagyás (>5mp)"}
                    </button>
                    ${s.joined ? `<button class="nudge-btn" data-nudge="${esc(s.name)}">${ico("bell", 13)}<span>Figyelmeztet</span></button>` : ""}
                  </div>
                </article>`;
            }).join("")}
          </section>
        </div>`;

      document.getElementById("toggleSoundBtn").addEventListener("click", () => {
        this.soundAlert = !this.soundAlert;
        if (this.soundAlert) beepAlert();
        this.render();
      });
      document.getElementById("toggleCheatBtn").addEventListener("click", () => this.toggleCheatLock());
      document.getElementById("exportCsvBtn").addEventListener("click", () => this.exportCsv());
      document.getElementById("printBtn").addEventListener("click", () => window.print());
      document.getElementById("resetBtn").addEventListener("click", () => this.resetAllStudents());
      document.getElementById("toggleRankTableBtn").addEventListener("click", () => {
        this.showFullRanking = !this.showFullRanking;
        this.render();
      });
      document.getElementById("sortSelect").addEventListener("change", (e) => {
        this.sortBy = e.target.value;
        this.render();
      });
      root.querySelectorAll(".chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.filter = btn.dataset.f;
          this.render();
        });
      });
      root.querySelectorAll("[data-log]").forEach((btn) => {
        btn.addEventListener("click", () => this.openAwayModal(btn.dataset.log));
      });
      root.querySelectorAll("[data-nudge]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nm = btn.dataset.nudge;
          this.sync.sendTeacherNudge(nm);
          btn.innerHTML = `${ico("check", 13)}<span>Elküldve</span>`;
          setTimeout(() => { btn.innerHTML = `${ico("bell", 13)}<span>Figyelmeztet</span>`; }, 2000);
        });
      });
    }
  };

  window.addEventListener("DOMContentLoaded", () => TeacherApp.init());
})();
