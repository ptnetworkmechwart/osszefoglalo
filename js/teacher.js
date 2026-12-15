// NetQuest — Valós idejű Tanári Megfigyelő és Értékelő Felület
(function () {
  const VALID_PINS = ["tanar2026", "dori123"];
  const ROOM = window.getNetQuestRoom();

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
      osc.type = "triangle";
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => { osc.stop(); ctx.close(); }, 180);
    } catch {}
  }

  const TeacherApp = {
    authenticated: false,
    sync: null,
    syncStatus: { state: "connecting", text: "Csatlakozás..." },
    students: new Map(), // name -> telemetry payload
    filter: "all", // all | away | active | notjoined | done
    sortBy: "away_first", // away_first | name | xp_desc | progress_desc | away_count
    soundAlert: true,
    cheatLocked: false,
    resetEpoch: 1,
    tickTimer: null,

    init() {
      try {
        if (sessionStorage.getItem("netquest_teacher_auth") === "1") {
          this.authenticated = true;
        }
        const savedCtrl = localStorage.getItem("netquest_control_" + ROOM);
        if (savedCtrl) {
          const c = JSON.parse(savedCtrl);
          if (c.resetEpoch) this.resetEpoch = c.resetEpoch;
          if (typeof c.cheatLocked === "boolean") this.cheatLocked = c.cheatLocked;
        }
      } catch {}

      if (this.authenticated) {
        this.startLive();
      } else {
        this.renderPinGate();
      }
    },

    renderPinGate(errMsg = "") {
      const root = document.getElementById("teacherRoot");
      root.innerHTML = `
        <div class="pin-gate">
          <div style="font-size:40px;margin-bottom:8px">🎓</div>
          <h1>Tanári Megfigyelő Felület</h1>
          <p>14–15. Modul Dolgozatfelkészítő • Élő pontszám &amp; elkalandozás-figyelés</p>
          ${errMsg ? `<div class="pin-err">${esc(errMsg)}</div>` : ""}
          <form id="pinForm">
            <input id="pinInput" class="pin-input" type="password" placeholder="Add meg a tanári PIN kódot..." autofocus />
            <button type="submit" class="t-btn primary" style="width:100%;padding:13px;font-size:15px">Belépés a tanári felületre</button>
          </form>
          <div style="margin-top:16px">
            <a href="index.html" style="color:var(--muted);font-size:13px;text-decoration:none">← Vissza a diák oldalra</a>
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
          this.renderPinGate("❌ Hibás tanári PIN kód!");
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
          if (ctrl.resetEpoch && ctrl.resetEpoch > this.resetEpoch) {
            this.resetEpoch = ctrl.resetEpoch;
          }
          if (typeof ctrl.cheatLocked === "boolean") {
            this.cheatLocked = ctrl.cheatLocked;
          }
          this.render();
        },
        onStudentUpdate: (payload) => {
          if (!payload || !payload.name) return;
          if (!window.RosterUtil.isValidStudent(payload.name)) return;

          // Ha LWT offline esemény jött
          if (payload._lwtOffline) {
            const existing = this.students.get(payload.name);
            if (existing) {
              existing.focusState = "offline";
              existing.lastSeen = payload.disconnectedAt || Date.now();
              this.render();
            }
            return;
          }

          // Régi óra (korábbi epoch) adatainak kiszűrése
          if ((payload.epoch || 1) < this.resetEpoch) return;

          const prev = this.students.get(payload.name);
          // Régebbi üzenet ne írjon felül frissebbet
          if (prev && prev.lastSeen && payload.lastSeen && payload.lastSeen < prev.lastSeen) return;

          // Hangjelzés ha egy diák épp MOST kattintott el másik alkalmazásba!
          if (
            this.soundAlert &&
            payload.focusState === "away" &&
            (!prev || prev.focusState !== "away")
          ) {
            beepAlert();
          }

          this.students.set(payload.name, payload);
          this.render();
        }
      });

      // Helyi tükör betöltése azonnali megjelenítéshez
      this.sync.loadLocalMirror().forEach((p) => {
        if (window.RosterUtil.isValidStudent(p.name) && (p.epoch || 1) >= this.resetEpoch) {
          this.students.set(p.name, p);
        }
      });

      this.render();
      // 2 mp-enként frissítjük az élő "elment X mp-e" / "nincs jel" számlálókat
      clearInterval(this.tickTimer);
      this.tickTimer = setInterval(() => this.render(), 2000);
    },

    classifyStudent(name) {
      const data = this.students.get(name);
      if (!data) {
        return {
          name,
          joined: false,
          liveState: "notjoined",
          badgeText: "⚪ Nem lépett be",
          badgeCls: "sb-none",
          cardCls: "st-notjoined",
          priority: 5,
          data: null
        };
      }

      const now = Date.now();
      const ageSec = Math.max(0, Math.round((now - (data.lastSeen || now)) / 1000));
      let liveState = data.focusState || "active";

      if (liveState === "away") {
        const awayLiveSec = data.awaySince ? Math.max(1, Math.round((now - data.awaySince) / 1000)) : ageSec;
        return {
          name,
          joined: true,
          liveState: "away",
          badgeText: `🚨 MÁS APP / FÜL! (${fmtDur(awayLiveSec)})`,
          badgeCls: "sb-away",
          cardCls: "st-away",
          priority: 0,
          data
        };
      }

      if (liveState === "blur") {
        return {
          name,
          joined: true,
          liveState: "blur",
          badgeText: `🟠 Fókusz elveszett`,
          badgeCls: "sb-blur",
          cardCls: "st-blur",
          priority: 1,
          data
        };
      }

      if (liveState === "offline" || ageSec > 38) {
        return {
          name,
          joined: true,
          liveState: "offline",
          badgeText: `⚫ Nincs jel (${fmtDur(ageSec)})`,
          badgeCls: "sb-offline",
          cardCls: "st-notjoined",
          priority: 2,
          data
        };
      }

      if (liveState === "idle") {
        return {
          name,
          joined: true,
          liveState: "idle",
          badgeText: `🟡 Tétlen (>90 mp)`,
          badgeCls: "sb-idle",
          cardCls: "st-idle",
          priority: 3,
          data
        };
      }

      return {
        name,
        joined: true,
        liveState: "active",
        badgeText: `🟢 Aktív (Dolgozik)`,
        badgeCls: "sb-active",
        cardCls: "st-active",
        priority: 4,
        data
      };
    },

    exportCsv() {
      const headers = [
        "Név", "Állapot", "Össz XP", "Haladás (%)", "Kész pályák",
        "14. Modul XP", "15. Modul XP", "Dolgozat-Szimulátor %", "Javasolt jegy",
        "Pontosság (%)", "Elkalandozások száma", "Távol töltött idő (mp)", "Aktuális pálya"
      ];
      const rows = window.STUDENT_ROSTER.map((name) => {
        const info = this.classifyStudent(name);
        const d = info.data;
        if (!d) {
          return [name, "Nem lépett be", 0, 0, "0/12", 0, 0, "", "", 0, 0, 0, ""];
        }
        return [
          name,
          info.badgeText.replace(/^[^\s]+\s/, ""),
          d.totalXP || 0,
          d.progressPct || 0,
          `${d.completedCount || 0}/${d.totalStages || 12}`,
          d.m14Points || 0,
          d.m15Points || 0,
          d.examPct != null ? d.examPct : "",
          d.examGrade != null ? d.examGrade : "",
          d.accuracyPct || 0,
          d.awayCount || 0,
          d.totalAwaySec || 0,
          d.currentStage || ""
        ];
      });

      const csvBody = [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
        .join("\r\n");

      const blob = new Blob(["\uFEFF" + csvBody], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dt = new Date().toISOString().slice(0, 10);
      a.download = `14_15_modul_eredmenyek_${dt}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    resetAllStudents() {
      if (!confirm("Biztosan új órát indítasz és NULLÁZOD az összes diák eddigi pontját és naplóját?")) return;
      this.resetEpoch = Date.now();
      this.students.clear();
      window.STUDENT_ROSTER.forEach((n) => this.sync.clearStudentRetained(n));
      this.sync.sendTeacherControl({
        resetEpoch: this.resetEpoch,
        cheatLocked: this.cheatLocked
      });
      this.render();
    },

    toggleCheatLock() {
      this.cheatLocked = !this.cheatLocked;
      this.sync.sendTeacherControl({
        resetEpoch: this.resetEpoch,
        cheatLocked: this.cheatLocked
      });
      this.render();
    },

    openAwayModal(name) {
      const d = this.students.get(name);
      const logs = (d && Array.isArray(d.awayLog)) ? d.awayLog : [];
      const bg = document.createElement("div");
      bg.className = "modal-bg";
      bg.innerHTML = `
        <div class="modal-panel">
          <div class="modal-hdr">
            <span>📋 ${esc(name)} — Elkalandozás napló</span>
            <button class="t-btn" id="closeLogBtn">✕</button>
          </div>
          <div class="modal-content">
            <div style="margin-bottom:12px;color:var(--muted)">
              Összes elkalandozás: <b style="color:#fff">${d ? d.awayCount || 0 : 0} alkalom</b> •
              Összes távol töltött idő: <b style="color:#fda4af">${fmtDur(d ? d.totalAwaySec || 0 : 0)}</b>
            </div>
            ${logs.length === 0
              ? `<div style="color:#6ee7b7;font-weight:700">✅ Nincs rögzített elkalandozás ennél a diáknál!</div>`
              : logs.map((l) => `
                <div class="log-row">
                  <div>
                    <div style="font-weight:700">${esc(l.at)} — ${esc(l.stage || "")}</div>
                  </div>
                  <div style="color:#fda4af;font-weight:800;white-space:nowrap">${fmtDur(l.sec)}</div>
                </div>`).join("")}
          </div>
        </div>`;
      document.body.appendChild(bg);
      bg.querySelector("#closeLogBtn").addEventListener("click", () => bg.remove());
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });
    },

    render() {
      const root = document.getElementById("teacherRoot");
      if (!root) return;

      const all = window.STUDENT_ROSTER.map((n) => this.classifyStudent(n));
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

      // Szűrés
      let visible = all.filter((s) => {
        if (this.filter === "away") return s.liveState === "away" || s.liveState === "blur" || (s.data && (s.data.awayCount || 0) > 0);
        if (this.filter === "active") return s.liveState === "active";
        if (this.filter === "notjoined") return !s.joined;
        if (this.filter === "done") return s.data && (s.data.completedCount || 0) >= (s.data.totalStages || 12);
        return true;
      });

      // Rendezés
      visible.sort((a, b) => {
        if (this.sortBy === "away_first") {
          if (a.priority !== b.priority) return a.priority - b.priority;
          return (b.data?.totalXP || 0) - (a.data?.totalXP || 0) || a.name.localeCompare(b.name, "hu");
        }
        if (this.sortBy === "xp_desc") {
          return (b.data?.totalXP || -1) - (a.data?.totalXP || -1) || a.name.localeCompare(b.name, "hu");
        }
        if (this.sortBy === "progress_desc") {
          return (b.data?.progressPct || -1) - (a.data?.progressPct || -1) || a.name.localeCompare(b.name, "hu");
        }
        if (this.sortBy === "away_count") {
          return (b.data?.awayCount || -1) - (a.data?.awayCount || -1) || (b.data?.totalAwaySec || 0) - (a.data?.totalAwaySec || 0);
        }
        return a.name.localeCompare(b.name, "hu");
      });

      root.innerHTML = `
        <div class="t-wrap">
          <header class="t-header">
            <div class="t-title">
              <h1>🎓 Tanári Megfigyelő — 14–15. Modul</h1>
              <div class="t-sub">
                <span class="live-pill ${this.syncStatus.state === "connected" ? "" : "warn"}">
                  <span class="live-dot"></span> ${esc(this.syncStatus.text)}
                </span>
                <span>Szoba: <b>${esc(ROOM)}</b></span>
                <span>•</span>
                <a href="index.html" style="color:var(--blue);text-decoration:none">📱 Diák nézet</a>
              </div>
            </div>
            <div class="t-actions">
              <button class="t-btn ${this.soundAlert ? "active-toggle" : ""}" id="toggleSoundBtn">${this.soundAlert ? "🔔 Hangjelzés BE" : "🔕 Hangjelzés KI"}</button>
              <button class="t-btn ${this.cheatLocked ? "active-toggle" : ""}" id="toggleCheatBtn">${this.cheatLocked ? "🔒 Puskázó TILTOTT" : "📖 Puskázó Engedve"}</button>
              <button class="t-btn primary" id="exportCsvBtn">📊 Excel / CSV</button>
              <button class="t-btn" id="printBtn">🖨️ Nyomtatás</button>
              <button class="t-btn danger" id="resetBtn">🔄 Új óra / Nullázás</button>
            </div>
          </header>

          <section class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-val">${joinedList.length} / ${all.length}</div>
              <div class="kpi-lbl">Bejelentkezett diák</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-val" style="color:#6ee7b7">${activeCount}</div>
              <div class="kpi-lbl">🟢 Aktívan dolgozik</div>
            </div>
            <div class="kpi-card ${awayNowList.length > 0 ? "alert-red" : ""}">
              <div class="kpi-val" style="color:${awayNowList.length > 0 ? "#fb7185" : "#fff"}">${awayNowList.length}</div>
              <div class="kpi-lbl">🚨 Más appban / fülön MOST</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-val" style="color:#fcd34d">${avgXp} XP</div>
              <div class="kpi-lbl">Osztályátlag (haladás: ${avgProg}%)</div>
            </div>
          </section>

          <section class="controls-bar">
            <div class="filter-chips">
              <button class="chip ${this.filter === "all" ? "active" : ""}" data-f="all">Mind (${all.length})</button>
              <button class="chip red ${this.filter === "away" ? "active" : ""}" data-f="away">🚨 Elkalandozók (${all.filter((s) => s.liveState === "away" || s.liveState === "blur" || (s.data && s.data.awayCount > 0)).length})</button>
              <button class="chip ${this.filter === "active" ? "active" : ""}" data-f="active">🟢 Aktívak (${activeCount})</button>
              <button class="chip ${this.filter === "notjoined" ? "active" : ""}" data-f="notjoined">⚪ Nem lépett be (${notJoinedCount})</button>
              <button class="chip ${this.filter === "done" ? "active" : ""}" data-f="done">🏆 Kész (${all.filter((s) => s.data && s.data.completedCount >= 12).length})</button>
            </div>
            <select id="sortSelect" class="sort-select">
              <option value="away_first" ${this.sortBy === "away_first" ? "selected" : ""}>Rendezés: Elkalandozók elöl</option>
              <option value="xp_desc" ${this.sortBy === "xp_desc" ? "selected" : ""}>Rendezés: Pontszám (XP)</option>
              <option value="progress_desc" ${this.sortBy === "progress_desc" ? "selected" : ""}>Rendezés: Haladás %</option>
              <option value="away_count" ${this.sortBy === "away_count" ? "selected" : ""}>Rendezés: Kilépések száma</option>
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
              const awayC = d ? d.awayCount || 0 : 0;
              const awayS = d ? d.totalAwaySec || 0 : 0;
              const examStr = d && d.examPct != null ? `${d.examPct}% (${d.examGrade})` : "—";
              return `
                <article class="stu-card ${s.cardCls}">
                  <div class="stu-top">
                    <div>
                      <div class="stu-name">${esc(s.name)}</div>
                      <div class="stu-stage">${d ? esc(d.currentStage || "Főmenü") : "Még nem nyitotta meg"}</div>
                    </div>
                    <span class="status-badge ${s.badgeCls}">${esc(s.badgeText)}</span>
                  </div>

                  <div class="stu-pbar"><div class="stu-pfill" style="width:${prog}%"></div></div>

                  <div class="stu-metrics">
                    <div class="sm-box"><div class="sm-val" style="color:#fcd34d">${xp}</div><div class="sm-lbl">Össz XP</div></div>
                    <div class="sm-box"><div class="sm-val">${done}/${tot}</div><div class="sm-lbl">Pálya (${prog}%)</div></div>
                    <div class="sm-box"><div class="sm-val">${acc}%</div><div class="sm-lbl">Pontosság</div></div>
                    <div class="sm-box"><div class="sm-val" style="color:#38bdf8">${examStr}</div><div class="sm-lbl">Vizsga</div></div>
                  </div>

                  ${d ? `
                    <div style="font-size:11.5px;color:var(--muted);display:flex;justify-content:space-between">
                      <span>14. Modul: <b style="color:#e2e8f0">${d.m14Points || 0} XP</b></span>
                      <span>15. Modul: <b style="color:#e2e8f0">${d.m15Points || 0} XP</b></span>
                    </div>` : ""}

                  <div class="stu-footer">
                    <button class="away-stat ${awayC > 0 ? "has-away" : ""}" data-log="${esc(s.name)}">
                      ${awayC > 0 ? `⚠️ ${awayC}× elment (${fmtDur(awayS)}) — Napló` : "✅ 0 elkalandozás"}
                    </button>
                    ${s.joined ? `<button class="nudge-btn" data-nudge="${esc(s.name)}">🔔 Figyelmeztet</button>` : ""}
                  </div>
                </article>`;
            }).join("")}
          </section>
        </div>`;

      // Eseménykezelők
      document.getElementById("toggleSoundBtn").addEventListener("click", () => {
        this.soundAlert = !this.soundAlert;
        if (this.soundAlert) beepAlert();
        this.render();
      });
      document.getElementById("toggleCheatBtn").addEventListener("click", () => this.toggleCheatLock());
      document.getElementById("exportCsvBtn").addEventListener("click", () => this.exportCsv());
      document.getElementById("printBtn").addEventListener("click", () => window.print());
      document.getElementById("resetBtn").addEventListener("click", () => this.resetAllStudents());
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
          btn.textContent = "✅ Elküldve!";
          setTimeout(() => { btn.textContent = "🔔 Figyelmeztet"; }, 2000);
        });
      });
    }
  };

  window.addEventListener("DOMContentLoaded", () => TeacherApp.init());
})();
