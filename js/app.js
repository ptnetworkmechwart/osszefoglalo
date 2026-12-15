// Hálózatok 14–15 — Minimalista iOS stílusú diák vezérlő (0 emoji)
(function () {
  const ROOM = window.getNetQuestRoom();
  const STORAGE_PREFIX = "netquest_student_v2_" + ROOM + "_";
  const ico = (name, size = 18) => window.IOS_ICONS.svg(name, size);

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
      stages: {},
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
    view: "login",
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
      this.currentStageLabel = "Áttekintés";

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
            this.lastAwayBanner = `Elhagytad a feladatoldalt (${durationSec} mp). A tanári rendszer naplózta (${snap.awayCount}. alkalom).`;
            this.renderAwayBanner();
          }
        }
      });
      this.focusMonitor.start();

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
      try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch {}
      const existing = document.getElementById("nudgeModalOverlay");
      if (existing) existing.remove();
      const div = document.createElement("div");
      div.id = "nudgeModalOverlay";
      div.className = "modal-backdrop";
      div.innerHTML = `
        <div class="modal-box">
          <div class="modal-header">
            <span>Tanári figyelmeztetés</span>
          </div>
          <div class="modal-body" style="text-align:center;padding:24px 18px">
            <div class="nudge-icon-circle">${ico("bell", 24)}</div>
            <p style="font-size:15.5px;font-weight:600;margin:0 0 18px;color:var(--label)">${esc(msg)}</p>
            <button class="btn-primary" id="closeNudgeBtn">Rendben, visszatérek a feladathoz</button>
          </div>
        </div>`;
      document.body.appendChild(div);
      div.querySelector("#closeNudgeBtn").addEventListener("click", () => div.remove());
    },

    openCheatSheet() {
      if (this.cheatLockedByTeacher) {
        alert("A tanár jelenleg lezárta a Jegyzetet.");
        return;
      }
      if (this.currentStage && (this.currentStage.isBoss || this.currentStage.isExam) && this.view === "game") {
        alert("Zárópróba és Dolgozat-szimulátor közben a Jegyzet nem nyitható meg.");
        return;
      }
      const div = document.createElement("div");
      div.className = "modal-backdrop";
      div.innerHTML = `
        <div class="modal-box">
          <div class="modal-header">
            <span>Összefoglaló jegyzet (14–15. modul)</span>
            <button class="hud-icon-btn" id="closeCheatBtn" aria-label="Bezárás">${ico("x", 15)}</button>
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
              <div class="xp-badge" id="hudXp">${m.totalXP} pont</div>
              ${canCheat ? `<button class="hud-icon-btn" id="openCheatBtn">${ico("book", 14)}<span>Jegyzet</span></button>` : ""}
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

    renderLogin(root) {
      const filtered = window.RosterUtil.findByNormalized(this.loginQuery);
      root.innerHTML = `
        <div class="app-wrap">
          <main class="main-body">
            <div style="padding:8px 2px 6px">
              <div style="font-size:12px;font-weight:600;color:var(--blue);text-transform:uppercase;letter-spacing:0.04em">14. &amp; 15. Modul • 2×45 perc</div>
              <h1 class="ios-large-title">Hálózatok felkészítő</h1>
              <p class="ios-subtitle">Szállítási és alkalmazási réteg — játékos ismétlés</p>
            </div>

            <div class="card">
              <div style="font-weight:600;font-size:15px;margin-bottom:10px">Válaszd ki a neved az osztálylistából</div>
              <div class="search-box">
                <span class="search-ico">${ico("search", 16)}</span>
                <input id="rosterSearch" class="search-input" type="search" autocomplete="off" placeholder="Keresés név alapján" value="${esc(this.loginQuery)}" />
              </div>

              <div class="roster-list" id="rosterList">
                ${filtered.length === 0
                  ? `<div class="roster-empty">Ez a név nem szerepel az osztálylistán. Csak a 28 fős névsorból választhatsz.</div>`
                  : filtered.map((n) => `
                    <button class="roster-btn ${this.selectedLoginName === n ? "selected" : ""}" data-name="${esc(n)}">
                      <span>${esc(n)}</span>
                      <span style="color:${this.selectedLoginName === n ? "var(--blue)" : "var(--label-3)"}">
                        ${this.selectedLoginName === n ? ico("check", 17) : ico("chevronRight", 16)}
                      </span>
                    </button>`).join("")}
              </div>

              ${this.selectedLoginName ? `
                <div class="confirm-panel">
                  <div style="font-size:13.5px;color:var(--label-2);margin-bottom:10px">
                    Kiválasztott diák: <b style="color:var(--label)">${esc(this.selectedLoginName)}</b>
                  </div>
                  <button class="btn-primary" id="confirmLoginBtn">Belépés</button>
                </div>` : ""}

              <div class="notice-box">
                A pontjaidat, haladásodat és az oldal elhagyását (más alkalmazásra vagy fülre váltás) a rendszer valós időben küldi a tanári felületre.
              </div>
            </div>

            <a class="teacher-footer-link" href="tanar.html">Tanári megfigyelő felület</a>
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
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--label-2)">
            <span>Összesített haladás</span>
            <b style="color:var(--label)">${m.progressPct}%</b>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${m.progressPct}%"></div></div>
          <button class="btn-primary" id="continueNextBtn">
            ${m.completedCount === 0 ? "Indítás: " : m.completedCount < m.totalStages ? "Folytatás: " : "Újrajátszás: "}${nextStage.number}. ${esc(nextStage.title)}
          </button>
        </div>

        ${window.CURRICULUM.modules.map((mod) => {
          const modStages = stages.filter((s) => s.moduleId === mod.id);
          const doneInMod = modStages.filter((s) => this.progress.stages[s.id]?.completed).length;
          return `
            <section class="module-section">
              <div class="ios-section-label">
                <span>${esc(mod.title)}</span>
                <span>${doneInMod}/${modStages.length}</span>
              </div>
              <div class="grouped-list">
                ${modStages.map((s) => {
                  const rec = this.progress.stages[s.id];
                  const isDone = !!(rec && rec.completed);
                  const isNext = s.id === nextStage.id;
                  return `
                    <button class="stage-card ${isDone ? "is-done" : ""} ${s.isBoss || s.isExam ? "is-boss" : ""}" data-stage="${s.id}">
                      <div class="stage-ico">${isDone ? ico("check", 18) : ico(s.icon, 18)}</div>
                      <div class="stage-info">
                        <div class="stage-code">${s.number}. pálya • ${esc(s.code)} • ${s.estMinutes} perc</div>
                        <div class="stage-title">${esc(s.title)}</div>
                        <div class="stage-sub">${esc(s.subtitle)}</div>
                      </div>
                      <div class="stage-right">
                        ${isDone
                          ? `<span class="stage-pill-done">${rec.bestPct}%</span>`
                          : isNext ? `<span class="stage-pill-next">Következő</span>` : ""}
                        ${ico("chevronRight", 16)}
                      </div>
                    </button>`;
                }).join("")}
              </div>
            </section>`;
        }).join("")}

        <div style="display:flex;gap:10px;margin-top:8px">
          <button class="btn-secondary" id="openCheatFooter">${ico("book", 16)} Összefoglaló jegyzet</button>
          <button class="btn-secondary destructive" id="logoutBtn" style="max-width:136px">Kijelentkezés</button>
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
          <button class="btn-back" id="backMapBtn">${ico("chevronLeft", 18)} Vissza</button>
          <span class="meta-pill">Áttekintés ${this.studyIdx + 1} / ${cards.length}</span>
        </div>

        <div class="study-card">
          <span class="study-tag">${esc(card.tag)}</span>
          <h3>${esc(card.title)}</h3>
          ${card.diagram ? window.renderStudyDiagram(card.diagram) : ""}
          ${card.body.map((p) => `<p class="study-para">${p}</p>`).join("")}
          ${card.tip ? `<div class="study-tip"><b>Megjegyzés:</b> ${esc(card.tip)}</div>` : ""}
        </div>

        <button class="btn-primary" id="studyNextBtn" ${alreadyRead ? "" : "disabled"}>
          ${alreadyRead
            ? (isLast ? "Feladat indítása" : "Következő kártya")
            : "Olvasás... (3 mp)"}
        </button>`;

      document.getElementById("backMapBtn").addEventListener("click", () => {
        this.view = "map";
        this.currentStage = null;
        this.currentStageLabel = "Áttekintés";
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
              nextBtn.textContent = isLast ? "Értem (+15 pont), feladat indítása" : "Következő kártya";
            }
          } else if (document.body.contains(nextBtn)) {
            nextBtn.textContent = `Olvasás... (${secs} mp)`;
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

    renderGame(body) {
      const stage = this.currentStage;
      const rounds = stage.rounds;
      if (this.roundIdx >= rounds.length) {
        this.finishStage();
        return;
      }

      body.innerHTML = `
        <div class="back-row">
          <button class="btn-back" id="exitGameBtn">${ico("chevronLeft", 18)} Kilépés</button>
          <span class="meta-pill">${esc(stage.code)} • ${this.roundIdx + 1}/${rounds.length}. kör</span>
        </div>
        <div id="gameMount"></div>`;

      document.getElementById("exitGameBtn").addEventListener("click", () => {
        if (confirm("Kilépsz a pályáról? A jelenlegi kör pontjai csak a pálya végén mentődnek.")) {
          this.view = "map";
          this.currentStage = null;
          this.currentStageLabel = "Áttekintés";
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

    renderResult(body) {
      const stage = this.currentStage;
      const acc = this.roundAccum;
      const pct = acc.total > 0 ? Math.min(100, Math.round((acc.correct / acc.total) * 100)) : 100;
      const grade = calcGrade(pct);
      const nextStage = window.CURRICULUM.stages.find((s) => s.number === stage.number + 1);

      body.innerHTML = `
        <div class="result-hero">
          <div class="result-badge-ico">${ico("check", 24)}</div>
          <h2>${stage.isExam ? "Dolgozat-szimulátor teljesítve" : `${stage.number}. pálya teljesítve`}</h2>
          <p style="color:var(--label-2);margin:4px 0 14px;font-size:14px">${esc(stage.title)}</p>
          <div class="stats-grid">
            <div class="stat-tile"><div class="stat-val">+${acc.points}</div><div class="stat-lbl">Pont</div></div>
            <div class="stat-tile"><div class="stat-val">${pct}%</div><div class="stat-lbl">Pontosság</div></div>
            <div class="stat-tile"><div class="stat-val">${acc.correct}/${acc.total}</div><div class="stat-lbl">Helyes</div></div>
          </div>
          ${stage.isExam || stage.isBoss ? `<div class="grade-pill">Várható jegy: ${grade}-ös (${pct}%)</div>` : ""}
        </div>

        ${acc.mistakes.length > 0 ? `
          <div class="card">
            <div style="font-weight:600;font-size:15px;margin-bottom:10px;color:var(--red)">
              Hibajavító áttekintő (${acc.mistakes.length} javítandó)
            </div>
            ${acc.mistakes.map((ms) => `
              <div class="mistake-card">
                <div style="font-weight:600;color:var(--label);margin-bottom:4px">${esc(ms.q)}</div>
                <div style="color:var(--red)">Válaszod: ${esc(ms.your || "—")}</div>
                <div style="color:#1E7B34;font-weight:600">Helyes: ${esc(ms.right || "—")}</div>
                <div style="color:var(--label-2);margin-top:3px">${esc(ms.explain || "")}</div>
              </div>`).join("")}
          </div>` : `
          <div class="fb-banner ok" style="text-align:center;margin-bottom:14px">
            Hibátlan teljesítmény — minden válasz helyes lett.
          </div>`}

        <div style="display:flex;flex-direction:column;gap:10px">
          ${nextStage ? `<button class="btn-primary" id="goNextStageBtn">Következő: ${nextStage.number}. ${esc(nextStage.title)}</button>` : ""}
          <button class="btn-secondary" id="replayStageBtn">Pálya újrakezdése</button>
          <button class="btn-secondary" id="backToMapBtn">Vissza az áttekintéshez</button>
        </div>`;

      const nextBtn = document.getElementById("goNextStageBtn");
      if (nextBtn && nextStage) nextBtn.addEventListener("click", () => this.openStage(nextStage.id));
      document.getElementById("replayStageBtn").addEventListener("click", () => this.openStage(stage.id));
      document.getElementById("backToMapBtn").addEventListener("click", () => {
        this.view = "map";
        this.currentStage = null;
        this.currentStageLabel = "Áttekintés";
        this.pushTelemetry(false);
        this.render();
      });
    }
  };

  window.addEventListener("DOMContentLoaded", () => App.init());
})();
