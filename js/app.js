// NetQuest — Diák Mobilalkalmazás vezérlő (14. & 15. modul)
(function () {
  const ROOM = window.getNetQuestRoom();
  const STORAGE_PREFIX = "netquest_student_v2_" + ROOM + "_";

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function calcGrade(pct) {
    if (pct >= 85) return 5;
    if (pct >= 70) return 4;
    if (pct >= 55) return 3;
    if (pct >= 40) return 2;
    return 1;
  }

  function defaultProgress(name, epoch = 1) {
    return {
      name,
      epoch,
      startedAt: Date.now(),
      stages: {}, // stageId -> { completed, bestPoints, bestPct, stars, readBonus }
      totalCorrect: 0,
      totalAnswered: 0,
      awayCount: 0,
      totalAwaySec: 0,
      awayLog: []
    };
  }

  const App = {
    studentName: null,
    progress: null,
    sync: null,
    focusMonitor: null,
    heartbeatTimer: null,
    view: "login", // login | map | study | game | result
    currentStage: null,
    currentStageLabel: "Bejelentkezés",
    studyIdx: 0,
    roundIdx: 0,
    roundAccum: null,
    cheatLockedByTeacher: false,
    syncStatus: { state: "connecting", text: "Csatlakozás..." },
    selectedLoginName: null,
    loginQuery: "",
    lastAwayBanner: null,

    init() {
      // Ha már bejelentkezett korábban ezen a telefonon, automatikusan visszaállítjuk
      try {
        const savedName = localStorage.getItem("netquest_active_student_" + ROOM);
        if (savedName && window.RosterUtil.isValidStudent(savedName)) {
          this.loginAs(savedName);
          return;
        }
      } catch {}
      this.render();
    },

    loadProgress(name) {
      try {
        const raw = localStorage.getItem(STORAGE_PREFIX + window.RosterUtil.slug(name));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.name === name) return parsed;
        }
      } catch {}
      return defaultProgress(name);
    },

    saveProgress() {
      if (!this.studentName || !this.progress) return;
      try {
        localStorage.setItem(
          STORAGE_PREFIX + window.RosterUtil.slug(this.studentName),
          JSON.stringify(this.progress)
        );
      } catch {}
    },

    loginAs(name) {
      if (!window.RosterUtil.isValidStudent(name)) return;
      this.studentName = name;
      this.progress = this.loadProgress(name);
      try { localStorage.setItem("netquest_active_student_" + ROOM, name); } catch {}

      this.view = "map";
      this.currentStageLabel = "Térkép (Főmenü)";

      // Valós idejű szinkron indítása
      if (this.sync) this.sync.destroy();
      this.sync = new window.ClassroomSync("student", {
        room: ROOM,
        studentName: name,
        onStatusChange: (state, text) => {
          this.syncStatus = { state, text };
          this.updateHudSync();
        },
        onNudge: (payload) => {
          this.showNudgeModal(payload.msg);
        },
        onControlUpdate: (ctrl) => {
          if (!ctrl) return;
          if (typeof ctrl.cheatLocked === "boolean") {
            this.cheatLockedByTeacher = ctrl.cheatLocked;
          }
          if (ctrl.resetEpoch && ctrl.resetEpoch > (this.progress.epoch || 1)) {
            this.progress = defaultProgress(this.studentName, ctrl.resetEpoch);
            this.saveProgress();
            if (this.focusMonitor) {
              this.focusMonitor.awayCount = 0;
              this.focusMonitor.totalAwaySec = 0;
              this.focusMonitor.awayLog = [];
            }
            this.view = "map";
            this.currentStage = null;
            this.render();
            this.pushTelemetry(true);
          }
        }
      });

      // Fókuszfigyelő indítása
      if (this.focusMonitor) this.focusMonitor.stop();
      this.focusMonitor = new window.FocusMonitor({
        initialAwayCount: this.progress.awayCount || 0,
        initialTotalAwaySec: this.progress.totalAwaySec || 0,
        initialAwayLog: this.progress.awayLog || [],
        getStageLabel: () => this.currentStageLabel,
        onFocusChange: (snap, urgent, reason, durationSec) => {
          this.progress.awayCount = snap.awayCount;
          this.progress.totalAwaySec = snap.totalAwaySec;
          this.progress.awayLog = snap.awayLog;
          this.saveProgress();
          this.pushTelemetry(urgent);

          if (reason === "returned" && durationSec > 0) {
            this.lastAwayBanner = `⚠️ Elhagytad a feladatoldalt (${durationSec} mp)! A tanári rendszer naplózta (összesen ${snap.awayCount} alkalom).`;
            this.renderAwayBanner();
          }
        }
      });
      this.focusMonitor.start();

      // Periodikus szívverés 12 mp-enként
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = setInterval(() => {
        if (!document.hidden) this.pushTelemetry(false);
      }, 12000);

      this.render();
      this.pushTelemetry(true);
    },

    logout() {
      if (!confirm("Biztosan kijelentkezel és nevet váltasz?")) return;
      clearInterval(this.heartbeatTimer);
      if (this.focusMonitor) this.focusMonitor.stop();
      if (this.sync) this.sync.destroy();
      try { localStorage.removeItem("netquest_active_student_" + ROOM); } catch {}
      this.studentName = null;
      this.selectedLoginName = null;
      this.view = "login";
      this.render();
    },

    computeMetrics() {
      const stages = window.CURRICULUM.stages;
      const stMap = this.progress ? this.progress.stages : {};
      let totalXP = 0;
      let m14Points = 0;
      let m15Points = 0;
      let examPoints = 0;
      let examPct = null;
      let examGrade = null;
      let completedCount = 0;

      for (const s of stages) {
        const rec = stMap[s.id];
        if (!rec) continue;
        const pts = (rec.bestPoints || 0) + (rec.readBonus || 0);
        totalXP += pts;
        if (s.moduleId === "m14") m14Points += pts;
        else if (s.moduleId === "m15") m15Points += pts;
        else if (s.moduleId === "exam") {
          examPoints += pts;
          if (typeof rec.bestPct === "number") {
            examPct = rec.bestPct;
            examGrade = calcGrade(rec.bestPct);
          }
        }
        if (rec.completed) completedCount++;
      }

      const acc = this.progress && this.progress.totalAnswered > 0
        ? Math.round((this.progress.totalCorrect / this.progress.totalAnswered) * 100)
        : 0;

      const progressPct = Math.round((completedCount / stages.length) * 100);
      return {
        totalXP,
        m14Points,
        m15Points,
        examPoints,
        examPct,
        examGrade,
        completedCount,
        totalStages: stages.length,
        progressPct,
        accuracyPct: acc
      };
    },

    pushTelemetry(urgent = false) {
      if (!this.sync || !this.progress) return;
      const m = this.computeMetrics();
      const focus = this.focusMonitor ? this.focusMonitor.getSnapshot() : {
        focusState: "active", awayCount: 0, totalAwaySec: 0, awaySince: null, awayLog: []
      };
      this.sync.publishStudentState({
        epoch: this.progress.epoch || 1,
        totalXP: m.totalXP,
        m14Points: m.m14Points,
        m15Points: m.m15Points,
        examPoints: m.examPoints,
        examPct: m.examPct,
        examGrade: m.examGrade,
        completedCount: m.completedCount,
        totalStages: m.totalStages,
        progressPct: m.progressPct,
        accuracyPct: m.accuracyPct,
        currentStage: this.currentStageLabel,
        focusState: focus.focusState,
        awayCount: focus.awayCount,
        totalAwaySec: focus.totalAwaySec,
        awaySince: focus.awaySince,
        awayLog: focus.awayLog
      }, urgent);
    },

    updateHudSync() {
      const dot = document.getElementById("hudSyncDot");
      const txt = document.getElementById("hudSyncTxt");
      if (!dot || !txt) return;
      dot.className = "sync-dot " + (this.syncStatus.state === "connected" || this.syncStatus.state === "fallback" ? "ok" : "");
      txt.textContent = this.syncStatus.text;
    },

    renderAwayBanner() {
      const slot = document.getElementById("awayBannerSlot");
      if (!slot) return;
      if (!this.lastAwayBanner) {
        slot.innerHTML = "";
        return;
      }
      slot.innerHTML = `
        <div class="away-warning-bar">
          <span>${esc(this.lastAwayBanner)}</span>
          <button id="dismissAwayBtn">OK</button>
        </div>`;
      const btn = document.getElementById("dismissAwayBtn");
      if (btn) btn.addEventListener("click", () => {
        this.lastAwayBanner = null;
        slot.innerHTML = "";
      });
    },

    showNudgeModal(msg) {
      try { if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 250]); } catch {}
      const existing = document.getElementById("nudgeModalOverlay");
      if (existing) existing.remove();
      const div = document.createElement("div");
      div.id = "nudgeModalOverlay";
      div.className = "modal-backdrop";
      div.innerHTML = `
        <div class="modal-box nudge-box">
          <div class="modal-header" style="background:rgba(244,63,94,0.2);color:#fecdd3">
            <span>🔔 Tanári figyelmeztetés</span>
          </div>
          <div class="modal-body" style="text-align:center;padding:22px 18px">
            <div style="font-size:40px;margin-bottom:10px">👀</div>
            <p style="font-size:16px;font-weight:700;margin:0 0 18px;color:#fff">${esc(msg)}</p>
            <button class="btn-primary" id="closeNudgeBtn">Értettem, visszatérek a feladathoz!</button>
          </div>
        </div>`;
      document.body.appendChild(div);
      div.querySelector("#closeNudgeBtn").addEventListener("click", () => div.remove());
    },

    openCheatSheet() {
      if (this.cheatLockedByTeacher) {
        alert("A tanár jelenleg lezárta a Puskázót!");
        return;
      }
      if (this.currentStage && (this.currentStage.isBoss || this.currentStage.isExam) && this.view === "game") {
        alert("Boss harc és Dolgozat-Szimulátor közben a Puskázó le van zárva! Hajrá, menni fog fejből!");
        return;
      }
      const div = document.createElement("div");
      div.className = "modal-backdrop";
      div.innerHTML = `
        <div class="modal-box">
          <div class="modal-header">
            <span>📖 Gyors Puskázó (14–15. Modul)</span>
            <button class="hud-icon-btn" id="closeCheatBtn">✕</button>
          </div>
          <div class="modal-body">
            ${window.CURRICULUM.cheatSheet.map((sec) => `
              <div class="cheat-block">
                <h4>${esc(sec.title)}</h4>
                <ul>${sec.items.map((it) => `<li>${esc(it)}</li>`).join("")}</ul>
              </div>`).join("")}
          </div>
        </div>`;
      document.body.appendChild(div);
      div.querySelector("#closeCheatBtn").addEventListener("click", () => div.remove());
      div.addEventListener("click", (e) => { if (e.target === div) div.remove(); });
    },

    // =========================================================================
    // FŐ RENDERELÉS
    // =========================================================================
    render() {
      const root = document.getElementById("appRoot");
      if (!root) return;

      if (this.view === "login") {
        this.renderLogin(root);
        return;
      }

      const m = this.computeMetrics();
      const canCheat = !this.cheatLockedByTeacher && !(this.currentStage && (this.currentStage.isBoss || this.currentStage.isExam) && this.view === "game");

      root.innerHTML = `
        <div class="app-wrap">
          <header class="top-hud">
            <div class="hud-user">
              <div class="hud-avatar">${esc(window.RosterUtil.initials(this.studentName))}</div>
              <div class="hud-name-wrap">
                <div class="hud-name">${esc(this.studentName)}</div>
                <div class="hud-sync">
                  <span id="hudSyncDot" class="sync-dot ${this.syncStatus.state === "connected" || this.syncStatus.state === "fallback" ? "ok" : ""}"></span>
                  <span id="hudSyncTxt">${esc(this.syncStatus.text)}</span>
                </div>
              </div>
            </div>
            <div class="hud-right">
              <div class="xp-badge" id="hudXp">⭐ ${m.totalXP} XP</div>
              ${canCheat ? `<button class="hud-icon-btn" id="openCheatBtn" title="Puskázó">📖</button>` : ""}
            </div>
          </header>
          <div id="awayBannerSlot"></div>
          <main class="main-body" id="mainBody"></main>
        </div>`;

      this.renderAwayBanner();
      const cheatBtn = document.getElementById("openCheatBtn");
      if (cheatBtn) cheatBtn.addEventListener("click", () => this.openCheatSheet());

      const body = document.getElementById("mainBody");
      if (this.view === "map") this.renderMap(body, m);
      else if (this.view === "study") this.renderStudy(body);
      else if (this.view === "game") this.renderGame(body);
      else if (this.view === "result") this.renderResult(body);
    },

    // =========================================================================
    // 1. BEJELENTKEZÉS (SZIGORÚ OSZTÁLYLISTA)
    // =========================================================================
    renderLogin(root) {
      const filtered = window.RosterUtil.findByNormalized(this.loginQuery);
      root.innerHTML = `
        <div class="app-wrap">
          <main class="main-body">
            <div class="login-hero">
              <div class="hero-badge">14. & 15. MODUL • 2×45 PERCES FELKÉSZÍTŐ</div>
              <h1>NetQuest Dolgozat Aréna</h1>
              <p>Szállítási réteg &amp; Alkalmazási réteg — játékos ismétlés telefonra</p>
            </div>

            <div class="card">
              <div style="font-weight:800;font-size:15px;margin-bottom:8px">👤 Válaszd ki a neved az osztálylistából!</div>
              <div class="search-box">
                <span class="search-ico">🔎</span>
                <input id="rosterSearch" class="search-input" type="search" autocomplete="off" placeholder="Kezdd el gépelni a neved..." value="${esc(this.loginQuery)}" />
              </div>

              <div class="roster-list" id="rosterList">
                ${filtered.length === 0
                  ? `<div class="roster-empty">⚠️ Ez a név nem szerepel az osztálylistán! Csak a 28 fős névsorból választhatsz.</div>`
                  : filtered.map((n) => `
                    <button class="roster-btn ${this.selectedLoginName === n ? "selected" : ""}" data-name="${esc(n)}">
                      <span>${esc(n)}</span>
                      <span>${this.selectedLoginName === n ? "✅" : "›"}</span>
                    </button>`).join("")}
              </div>

              ${this.selectedLoginName ? `
                <div class="confirm-panel">
                  <div style="font-size:13.5px;margin-bottom:10px">
                    Kiválasztott diák: <b>${esc(this.selectedLoginName)}</b>
                  </div>
                  <button class="btn-primary" id="confirmLoginBtn">🚀 Belépés és játék indítása</button>
                </div>` : ""}

              <div class="notice-box">
                📡 <b>Fontos:</b> A pontjaidat, haladásodat és azt is, ha elhagyod ezt az oldalt (más appot/fület nyitsz meg), a rendszer <b>valós időben mutatja a tanári felületen</b>!
              </div>
            </div>

            <a class="teacher-footer-link" href="tanar.html">🎓 Tanári megfigyelő felület megnyitása</a>
          </main>
        </div>`;

      const inp = document.getElementById("rosterSearch");
      inp.addEventListener("input", (e) => {
        this.loginQuery = e.target.value;
        if (this.selectedLoginName && !window.RosterUtil.findByNormalized(this.loginQuery).includes(this.selectedLoginName)) {
          this.selectedLoginName = null;
        }
        this.renderLogin(root);
        const newInp = document.getElementById("rosterSearch");
        if (newInp) {
          newInp.focus();
          newInp.setSelectionRange(newInp.value.length, newInp.value.length);
        }
      });

      root.querySelectorAll(".roster-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectedLoginName = btn.dataset.name;
          this.renderLogin(root);
        });
      });

      const goBtn = document.getElementById("confirmLoginBtn");
      if (goBtn) {
        goBtn.addEventListener("click", () => {
          if (this.selectedLoginName && window.RosterUtil.isValidStudent(this.selectedLoginName)) {
            this.loginAs(this.selectedLoginName);
          }
        });
      }
    },

    // =========================================================================
    // 2. TÉRKÉP (ROADMAP)
    // =========================================================================
    renderMap(body, m) {
      const stages = window.CURRICULUM.stages;
      const nextStage = stages.find((s) => !this.progress.stages[s.id]?.completed) || stages[stages.length - 1];

      body.innerHTML = `
        <div class="stats-hero">
          <div class="stats-grid">
            <div class="stat-tile">
              <div class="stat-val">${m.completedCount}/${m.totalStages}</div>
              <div class="stat-lbl">Pálya kész</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val">${m.accuracyPct}%</div>
              <div class="stat-lbl">Pontosság</div>
            </div>
            <div class="stat-tile">
              <div class="stat-val">${m.examGrade ? m.examGrade + "-ös" : "—"}</div>
              <div class="stat-lbl">Vizsga jegy</div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)">
            <span>Összesített haladás</span>
            <b>${m.progressPct}%</b>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${m.progressPct}%"></div></div>
          <button class="btn-primary" id="continueNextBtn">
            ▶ ${m.completedCount === 0 ? "Indítás: " : m.completedCount < m.totalStages ? "Folytatás: " : "Újrajátszás: "}${nextStage.number}. ${esc(nextStage.title)}
          </button>
        </div>

        ${window.CURRICULUM.modules.map((mod) => {
          const modStages = stages.filter((s) => s.moduleId === mod.id);
          const doneInMod = modStages.filter((s) => this.progress.stages[s.id]?.completed).length;
          return `
            <section class="module-section">
              <div class="module-header">
                <div>
                  <h2 style="color:${mod.color}">${esc(mod.title)}</h2>
                  <div class="module-sub">${esc(mod.subtitle)}</div>
                </div>
                <span class="game-pill">${doneInMod}/${modStages.length}</span>
              </div>
              <div class="stage-list">
                ${modStages.map((s) => {
                  const rec = this.progress.stages[s.id];
                  const isDone = !!(rec && rec.completed);
                  const isNext = s.id === nextStage.id;
                  const stars = rec ? "⭐".repeat(rec.stars || 1) : "";
                  return `
                    <button class="stage-card ${isDone ? "is-done" : ""} ${isNext ? "is-next" : ""} ${s.isBoss || s.isExam ? "is-boss" : ""}" data-stage="${s.id}">
                      <div class="stage-ico">${s.icon}</div>
                      <div class="stage-info">
                        <div class="stage-code">${s.number}. pálya • ${esc(s.code)} • ~${s.estMinutes} perc</div>
                        <div class="stage-title">${esc(s.title)}</div>
                        <div class="stage-sub">${esc(s.subtitle)}</div>
                      </div>
                      <div class="stage-right">
                        ${isDone
                          ? `<div class="stage-stars">${stars}</div><div class="stage-score">${rec.bestPct}% • ${(rec.bestPoints || 0) + (rec.readBonus || 0)} XP</div>`
                          : `<span class="stage-go">${isNext ? "INDÍT" : "JÁTÉK"}</span>`}
                      </div>
                    </button>`;
                }).join("")}
              </div>
            </section>`;
        }).join("")}

        <div style="display:flex;gap:8px;margin-top:10px">
          <button class="btn-secondary" id="openCheatFooter">📖 Teljes Összefoglaló Puskázó</button>
          <button class="btn-secondary" id="logoutBtn" style="max-width:130px;color:#fda4af">Kijelentkezés</button>
        </div>
      `;

      document.getElementById("continueNextBtn").addEventListener("click", () => this.openStage(nextStage.id));
      document.getElementById("openCheatFooter").addEventListener("click", () => this.openCheatSheet());
      document.getElementById("logoutBtn").addEventListener("click", () => this.logout());
      body.querySelectorAll(".stage-card").forEach((btn) => {
        btn.addEventListener("click", () => this.openStage(btn.dataset.stage));
      });
    },

    openStage(stageId) {
      const stage = window.CURRICULUM.stages.find((s) => s.id === stageId);
      if (!stage) return;
      this.currentStage = stage;
      this.currentStageLabel = `${stage.number}. ${stage.title}`;
      this.studyIdx = 0;
      this.roundIdx = 0;
      this.roundAccum = { correct: 0, total: 0, points: 0, mistakes: [] };
      this.view = "study";
      this.pushTelemetry(false);
      this.render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    // =========================================================================
    // 3. VILLÁM-TUDÁS KÁRTYÁK (OLVASÁSI BÓNUSSZAL)
    // =========================================================================
    renderStudy(body) {
      const stage = this.currentStage;
      const cards = stage.studyCards || [];
      if (this.studyIdx >= cards.length) {
        this.startStageGame();
        return;
      }
      const card = cards[this.studyIdx];
      const alreadyRead = !!(this.progress.stages[stage.id] && this.progress.stages[stage.id].readBonus);
      const isLast = this.studyIdx === cards.length - 1;

      body.innerHTML = `
        <div class="back-row">
          <button class="btn-back" id="backMapBtn">← Térkép</button>
          <span class="game-pill">Áttekintés ${this.studyIdx + 1} / ${cards.length}</span>
        </div>

        <div class="study-card">
          <span class="study-tag">${esc(card.tag)}</span>
          <h3>${esc(card.title)}</h3>
          ${card.diagram ? window.renderStudyDiagram(card.diagram) : ""}
          ${card.body.map((p) => `<p class="study-para">${p}</p>`).join("")}
          ${card.tip ? `<div class="study-tip">💡 ${esc(card.tip)}</div>` : ""}
        </div>

        <button class="btn-primary" id="studyNextBtn" ${alreadyRead ? "" : "disabled"}>
          ${alreadyRead
            ? (isLast ? "🎮 Indulhat a játék!" : "Következő tudáskártya →")
            : "Olvasd el figyelmesen... (3 mp)"}
        </button>`;

      document.getElementById("backMapBtn").addEventListener("click", () => {
        this.view = "map";
        this.currentStage = null;
        this.currentStageLabel = "Térkép (Főmenü)";
        this.render();
      });

      const nextBtn = document.getElementById("studyNextBtn");
      if (!alreadyRead) {
        let secs = 3;
        const timer = setInterval(() => {
          secs--;
          if (secs <= 0) {
            clearInterval(timer);
            if (document.body.contains(nextBtn)) {
              nextBtn.disabled = false;
              nextBtn.textContent = isLast ? "🎮 Értem (+15 XP), indulhat a játék!" : "Értem, következő kártya →";
            }
          } else if (document.body.contains(nextBtn)) {
            nextBtn.textContent = `Olvasd el figyelmesen... (${secs} mp)`;
          }
        }, 1000);
      }

      nextBtn.addEventListener("click", () => {
        if (isLast) {
          if (!this.progress.stages[stage.id]) this.progress.stages[stage.id] = {};
          if (!this.progress.stages[stage.id].readBonus) {
            this.progress.stages[stage.id].readBonus = 15;
            this.saveProgress();
            this.pushTelemetry(false);
          }
          this.startStageGame();
        } else {
          this.studyIdx++;
          this.render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    },

    startStageGame() {
      this.view = "game";
      this.roundIdx = 0;
      this.roundAccum = { correct: 0, total: 0, points: 0, mistakes: [] };
      this.render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    // =========================================================================
    // 4. AKTÍV MINIJÁTÉK KÖRÖK
    // =========================================================================
    renderGame(body) {
      const stage = this.currentStage;
      const rounds = stage.rounds;
      if (this.roundIdx >= rounds.length) {
        this.finishStage();
        return;
      }

      body.innerHTML = `
        <div class="back-row">
          <button class="btn-back" id="exitGameBtn">← Térkép</button>
          <span class="game-pill">${stage.icon} ${esc(stage.code)} • ${this.roundIdx + 1}/${rounds.length}. kör</span>
        </div>
        <div id="gameMount"></div>`;

      document.getElementById("exitGameBtn").addEventListener("click", () => {
        if (confirm("Kilépsz a pályáról? A jelenlegi kör pontjai csak a pálya végén mentődnek!")) {
          this.view = "map";
          this.currentStage = null;
          this.currentStageLabel = "Térkép (Főmenü)";
          this.render();
        }
      });

      const mount = document.getElementById("gameMount");
      window.GameEngine.runRound(mount, rounds[this.roundIdx], {
        onAnswer: (isCorrect) => {
          this.progress.totalAnswered = (this.progress.totalAnswered || 0) + 1;
          if (isCorrect) this.progress.totalCorrect = (this.progress.totalCorrect || 0) + 1;
          this.saveProgress();
        },
        onComplete: (res) => {
          this.roundAccum.correct += res.correct;
          this.roundAccum.total += res.total;
          this.roundAccum.points += res.points;
          if (Array.isArray(res.mistakes)) {
            this.roundAccum.mistakes.push(...res.mistakes);
          }
          this.roundIdx++;
          this.render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    },

    finishStage() {
      const stage = this.currentStage;
      const acc = this.roundAccum;
      const pct = acc.total > 0 ? Math.min(100, Math.round((acc.correct / acc.total) * 100)) : 100;
      const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;

      const prev = this.progress.stages[stage.id] || {};
      this.progress.stages[stage.id] = {
        completed: true,
        readBonus: prev.readBonus || 15,
        bestPoints: Math.max(prev.bestPoints || 0, acc.points),
        bestPct: Math.max(prev.bestPct || 0, pct),
        stars: Math.max(prev.stars || 0, stars),
        lastPoints: acc.points,
        lastPct: pct
      };
      this.saveProgress();
      this.view = "result";
      this.pushTelemetry(true);
      this.render();
    },

    // =========================================================================
    // 5. PÁLYA / DOLGOZAT EREDMÉNY + HIBAJAVÍTÓ
    // =========================================================================
    renderResult(body) {
      const stage = this.currentStage;
      const acc = this.roundAccum;
      const pct = acc.total > 0 ? Math.min(100, Math.round((acc.correct / acc.total) * 100)) : 100;
      const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
      const grade = calcGrade(pct);
      const nextStage = window.CURRICULUM.stages.find((s) => s.number === stage.number + 1);

      body.innerHTML = `
        <div class="result-hero">
          <div class="result-stars">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</div>
          <h2>${stage.isExam ? "🏆 Dolgozat-Szimulátor Kész!" : `🎉 ${stage.number}. pálya teljesítve!`}</h2>
          <p style="color:var(--muted);margin:4px 0 10px">${esc(stage.title)}</p>
          <div class="stats-grid">
            <div class="stat-tile"><div class="stat-val">+${acc.points}</div><div class="stat-lbl">Szerzett XP</div></div>
            <div class="stat-tile"><div class="stat-val">${pct}%</div><div class="stat-lbl">Pontosság</div></div>
            <div class="stat-tile"><div class="stat-val">${acc.correct}/${acc.total}</div><div class="stat-lbl">Helyes</div></div>
          </div>
          ${stage.isExam || stage.isBoss ? `<div class="grade-pill">Várható jegy: ${grade}-ös (${pct}%)</div>` : ""}
        </div>

        ${acc.mistakes.length > 0 ? `
          <div class="card">
            <div style="font-weight:800;font-size:15px;margin-bottom:10px;color:#fda4af">
              🔎 Hibajavító Áttekintő (${acc.mistakes.length} javítandó)
            </div>
            ${acc.mistakes.map((ms) => `
              <div class="mistake-card">
                <div style="font-weight:700;color:#fff;margin-bottom:4px">${esc(ms.q)}</div>
                <div style="color:#fda4af">Te válaszod: ${esc(ms.your || "—")}</div>
                <div style="color:#6ee7b7;font-weight:700">Helyes válasz: ${esc(ms.right || "—")}</div>
                <div style="color:var(--muted);margin-top:3px">${esc(ms.explain || "")}</div>
              </div>`).join("")}
          </div>` : `
          <div class="fb-banner ok" style="text-align:center;margin-bottom:14px">
            💎 Hibátlan teljesítmény! Minden kérdés tökéletes lett!
          </div>`}

        <div style="display:flex;flex-direction:column;gap:9px">
          ${nextStage ? `<button class="btn-primary" id="goNextStageBtn">▶ Következő: ${nextStage.number}. ${esc(nextStage.title)}</button>` : ""}
          <button class="btn-secondary" id="replayStageBtn">🔄 Pálya újrajátszása (eredmény javítása)</button>
          <button class="btn-secondary" id="backToMapBtn">🗺️ Vissza a térképre</button>
        </div>`;

      const nextBtn = document.getElementById("goNextStageBtn");
      if (nextBtn && nextStage) nextBtn.addEventListener("click", () => this.openStage(nextStage.id));
      document.getElementById("replayStageBtn").addEventListener("click", () => this.openStage(stage.id));
      document.getElementById("backToMapBtn").addEventListener("click", () => {
        this.view = "map";
        this.currentStage = null;
        this.currentStageLabel = "Térkép (Főmenü)";
        this.pushTelemetry(false);
        this.render();
      });
    }
  };

  window.addEventListener("DOMContentLoaded", () => App.init());
})();
