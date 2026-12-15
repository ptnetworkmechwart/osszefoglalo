// Interaktív, mobilra optimalizált minijáték-motorok:
// 1. sorter (3-kosaras árkád válogató)
// 2. duel (gyors párbaj)
// 3. header_builder (interaktív TCP/UDP fejléc-építő)
// 4. match_pairs (kétoszlopos villámpárosító)
// 5. sequence (protokoll-lépés sorbarendező)
// 6. quiz (kvíz / Boss harc / 25 kérdéses dolgozat-szimulátor)

(function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function vibrate(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch {}
  }

  // Segédfüggvény vizuális diagramokhoz a tanulókártyákon
  window.renderStudyDiagram = function (diagramKey) {
    if (diagramKey === "tcp_header") {
      return `
        <div class="diagram-box">
          <div class="diag-title">TCP Fejléc — 20 bájt (160 bit), 1 sor = 32 bit</div>
          <div class="hdr-grid">
            <div class="hdr-row"><div class="hdr-cell c-blue" style="flex:16">Forrásport (16)</div><div class="hdr-cell c-blue" style="flex:16">Célport (16)</div></div>
            <div class="hdr-row"><div class="hdr-cell c-purple" style="flex:32">Sorszám / Sequence Number (32)</div></div>
            <div class="hdr-row"><div class="hdr-cell c-purple" style="flex:32">Visszaigazolási szám / ACK Number (32)</div></div>
            <div class="hdr-row">
              <div class="hdr-cell c-amber" style="flex:5">Hossz (4)</div>
              <div class="hdr-cell c-slate" style="flex:6">Fennt. (6)</div>
              <div class="hdr-cell c-rose" style="flex:7">Flag (6)</div>
              <div class="hdr-cell c-green" style="flex:14">Ablakméret (16)</div>
            </div>
            <div class="hdr-row"><div class="hdr-cell c-cyan" style="flex:16">Checksum (16)</div><div class="hdr-cell c-rose" style="flex:16">Urgent (16)</div></div>
          </div>
        </div>`;
    }
    if (diagramKey === "udp_header") {
      return `
        <div class="diagram-box">
          <div class="diag-title">UDP Fejléc — 8 bájt (64 bit), csak 4 mező!</div>
          <div class="hdr-grid">
            <div class="hdr-row"><div class="hdr-cell c-orange" style="flex:16">Forrásport (16)</div><div class="hdr-cell c-orange" style="flex:16">Célport (16)</div></div>
            <div class="hdr-row"><div class="hdr-cell c-amber" style="flex:16">Hossz / Length (16)</div><div class="hdr-cell c-cyan" style="flex:16">Checksum (16)</div></div>
          </div>
        </div>`;
    }
    if (diagramKey === "osi_top3") {
      return `
        <div class="diagram-box">
          <div class="diag-title">OSI felső 3 réteg = TCP/IP Alkalmazási réteg</div>
          <div class="osi-compare">
            <div class="osi-col">
              <div class="osi-box c-blue">7. Alkalmazási (HTTP, DNS, SMTP…)</div>
              <div class="osi-box c-purple">6. Megjelenítési (Formázás, Tömörítés, Titkosítás)</div>
              <div class="osi-box c-green">5. Viszony (Dialógusok, Munkamenet)</div>
            </div>
            <div class="osi-arrow">⟹</div>
            <div class="osi-col tcpip-col">
              <div class="osi-box c-amber tall">TCP/IP<br><b>Alkalmazási réteg</b></div>
            </div>
          </div>
        </div>`;
    }
    if (diagramKey === "ports_table") {
      const rows = [
        ["20 / 21", "TCP", "FTP (adat / vezérlés)"],
        ["22 / 23", "TCP", "SSH / Telnet"],
        ["25", "TCP", "SMTP (levélküldés)"],
        ["53", "UDP, TCP", "DNS"],
        ["67 / 68", "UDP", "DHCP (szerver / kliens)"],
        ["69", "UDP", "TFTP"],
        ["80 / 443", "TCP", "HTTP / HTTPS"],
        ["110 / 143", "TCP", "POP3 / IMAP"],
        ["161", "UDP", "SNMP"]
      ];
      return `
        <div class="diagram-box">
          <div class="mini-port-grid">
            ${rows.map(([p, proto, app]) => `
              <div class="mini-port-row">
                <span class="mp-num">${p}</span>
                <span class="mp-proto ${proto.includes("UDP") ? (proto.includes("TCP") ? "both" : "udp") : "tcp"}">${proto}</span>
                <span class="mp-app">${app}</span>
              </div>`).join("")}
          </div>
        </div>`;
    }
    return "";
  };

  // Fő játékindító függvény
  window.GameEngine = {
    runRound(container, round, callbacks) {
      // callbacks: { onAnswer(isCorrect, pointsDelta), onComplete(roundResult) }
      switch (round.type) {
        case "sorter":
          return this._runClassifier(container, round, round.buckets, callbacks);
        case "duel":
          return this._runClassifier(container, round, round.choices, callbacks);
        case "header_builder":
          return this._runHeaderBuilder(container, round, callbacks);
        case "match_pairs":
          return this._runMatchPairs(container, round, callbacks);
        case "sequence":
          return this._runSequence(container, round, callbacks);
        case "quiz":
          return this._runQuiz(container, round, callbacks);
        default:
          callbacks.onComplete({ correct: 0, total: 0, points: 0, mistakes: [] });
      }
    },

    // =========================================================================
    // 1 & 2. SORTER / DUEL (Kártya-válogató & Villámpárbaj)
    // =========================================================================
    _runClassifier(container, round, options, callbacks) {
      const items = shuffle(round.items);
      let idx = 0;
      let correct = 0;
      let points = 0;
      let combo = 0;
      let locked = false;
      const mistakes = [];

      const render = () => {
        if (idx >= items.length) {
          callbacks.onComplete({ correct, total: items.length, points, mistakes });
          return;
        }
        const item = items[idx];
        const pct = Math.round((idx / items.length) * 100);

        container.innerHTML = `
          <div class="game-shell">
            <div class="game-meta-row">
              <span class="game-pill">${esc(round.title)}</span>
              <span class="game-counter">${idx + 1} / ${items.length}</span>
              ${combo >= 2 ? `<span class="combo-pill">🔥 ${combo}× kombó</span>` : ""}
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <p class="game-instruction">${esc(round.instruction)}</p>

            <div class="arcade-card" id="arcadeCard">
              <div class="arcade-card-num">#${idx + 1}</div>
              <div class="arcade-card-text">${esc(item.text)}</div>
            </div>

            <div id="feedbackSlot"></div>

            <div class="bucket-grid cols-${options.length}">
              ${options.map((b) => `
                <button class="bucket-btn" data-id="${esc(b.id)}" style="--bcol:${b.color}">
                  <span class="bucket-icon">${b.icon || ""}</span>
                  <span class="bucket-label">${esc(b.label)}</span>
                </button>`).join("")}
            </div>
          </div>`;

        container.querySelectorAll(".bucket-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (locked) return;
            locked = true;
            const chosen = btn.dataset.id;
            const isRight = chosen === item.answer;
            const cardEl = container.querySelector("#arcadeCard");
            const fb = container.querySelector("#feedbackSlot");
            const rightOpt = options.find((o) => o.id === item.answer);

            if (isRight) {
              combo++;
              const gain = 10 + Math.min(combo - 1, 4) * 2;
              correct++;
              points += gain;
              vibrate(25);
              btn.classList.add("is-correct");
              cardEl.classList.add("flash-ok");
              fb.innerHTML = `<div class="fb-banner ok">✅ Helyes! +${gain} XP — ${esc(item.explain)}</div>`;
              callbacks.onAnswer(true, gain);
              setTimeout(() => { idx++; locked = false; render(); }, 950);
            } else {
              combo = 0;
              vibrate([40, 40, 40]);
              btn.classList.add("is-wrong");
              const okBtn = container.querySelector(`.bucket-btn[data-id="${item.answer}"]`);
              if (okBtn) okBtn.classList.add("is-correct");
              cardEl.classList.add("flash-err");
              mistakes.push({ q: item.text, your: options.find((o) => o.id === chosen)?.label, right: rightOpt?.label, explain: item.explain });
              callbacks.onAnswer(false, 0);
              fb.innerHTML = `
                <div class="fb-banner err">
                  <div>❌ Helyes válasz: <b>${esc(rightOpt ? rightOpt.label : item.answer)}</b></div>
                  <div class="fb-exp">${esc(item.explain)}</div>
                  <button class="btn-next-inline" id="nextCardBtn">Tovább →</button>
                </div>`;
              container.querySelector("#nextCardBtn").addEventListener("click", () => {
                idx++;
                locked = false;
                render();
              });
            }
          });
        });
      };

      render();
    },

    // =========================================================================
    // 3. HEADER BUILDER (TCP 20 B / UDP 8 B Fejléc-Építő)
    // =========================================================================
    _runHeaderBuilder(container, round, callbacks) {
      const slots = round.slots;
      const pool = shuffle(slots.map((s) => ({ ...s })));
      let currentIdx = 0;
      let builtBits = 0;
      let correct = 0;
      let totalTries = 0;
      let points = 0;
      const placedIds = new Set();
      let hintMsg = "Koppints alul arra a mezőre, amelyik a villogó helyre kerül!";

      const rowsMap = new Map();
      slots.forEach((s) => {
        if (!rowsMap.has(s.row)) rowsMap.set(s.row, []);
        rowsMap.get(s.row).push(s);
      });

      const render = () => {
        if (currentIdx >= slots.length) {
          callbacks.onComplete({ correct: slots.length, total: Math.max(totalTries, slots.length), points, mistakes: [] });
          return;
        }
        const target = slots[currentIdx];
        const bytesNow = (builtBits / 8).toFixed(builtBits % 8 === 0 ? 0 : 1);
        const totalBytes = round.totalBits / 8;

        let gridHtml = "";
        for (const [rowNum, rowSlots] of rowsMap.entries()) {
          gridHtml += `<div class="hb-row"><span class="hb-rnum">${rowNum}.</span><div class="hb-cells">`;
          for (const s of rowSlots) {
            const isPlaced = placedIds.has(s.id);
            const isTarget = s.id === target.id;
            gridHtml += `
              <div class="hb-slot ${isPlaced ? "placed" : ""} ${isTarget ? "active-target" : ""}" style="flex:${s.span}">
                ${isPlaced ? `<b>${esc(s.label)}</b><small>${s.bits} bit</small>` : isTarget ? `<span class="hb-q">? (${s.bits} bit)</span>` : `<span class="hb-empty">${s.bits}b</span>`}
              </div>`;
          }
          gridHtml += `</div></div>`;
        }

        const remaining = pool.filter((p) => !placedIds.has(p.id));

        container.innerHTML = `
          <div class="game-shell">
            <div class="game-meta-row">
              <span class="game-pill">${esc(round.title)}</span>
              <span class="game-counter">${builtBits} / ${round.totalBits} bit (${bytesNow}/${totalBytes} B)</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.round((builtBits / round.totalBits) * 100)}%"></div></div>
            <p class="game-instruction">${esc(round.instruction)}</p>

            <div class="hb-blueprint">${gridHtml}</div>

            <div class="hb-hint" id="hbHint">${hintMsg}</div>

            <div class="hb-pool">
              ${remaining.map((p) => `
                <button class="hb-chip" data-id="${esc(p.id)}">
                  <span>${esc(p.label)}</span>
                  <small>${p.bits} bit</small>
                </button>`).join("")}
            </div>
          </div>`;

        container.querySelectorAll(".hb-chip").forEach((btn) => {
          btn.addEventListener("click", () => {
            totalTries++;
            const id = btn.dataset.id;
            if (id === target.id) {
              placedIds.add(id);
              builtBits += target.bits;
              correct++;
              points += 12;
              currentIdx++;
              hintMsg = `✅ Szuper! Beillesztve: ${target.label} (${target.bits} bit). Jöhet a következő!`;
              vibrate(25);
              callbacks.onAnswer(true, 12);
              render();
            } else {
              vibrate([40, 40]);
              btn.classList.add("shake-err");
              const hintEl = container.querySelector("#hbHint");
              if (hintEl) {
                hintEl.className = "hb-hint is-err";
                hintEl.textContent = `❌ Nem ez! A villogó helyre a(z) ${target.row}. sor ${target.bits} bites mezője kell!`;
              }
              callbacks.onAnswer(false, 0);
              setTimeout(() => btn.classList.remove("shake-err"), 450);
            }
          });
        });
      };

      render();
    },

    // =========================================================================
    // 4. MATCH PAIRS (Kétoszlopos Villámpárosító)
    // =========================================================================
    _runMatchPairs(container, round, callbacks) {
      const pairs = round.pairs.map((p, i) => ({ id: i, left: p.left, right: p.right }));
      const leftList = shuffle(pairs);
      const rightList = shuffle(pairs);
      const matched = new Set();
      let selLeft = null;
      let selRight = null;
      let points = 0;
      let mistakes = 0;
      let lock = false;

      const render = () => {
        if (matched.size >= pairs.length) {
          callbacks.onComplete({
            correct: pairs.length,
            total: pairs.length + mistakes,
            points,
            mistakes: []
          });
          return;
        }

        container.innerHTML = `
          <div class="game-shell">
            <div class="game-meta-row">
              <span class="game-pill">${esc(round.title)}</span>
              <span class="game-counter">${matched.size} / ${pairs.length} pár</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.round((matched.size / pairs.length) * 100)}%"></div></div>
            <p class="game-instruction">${esc(round.instruction)}</p>

            <div class="match-columns">
              <div class="match-col">
                <div class="match-col-hdr">Fogalom / Port</div>
                ${leftList.map((item) => `
                  <button class="match-item ${matched.has(item.id) ? "is-matched" : ""} ${selLeft === item.id ? "is-selected" : ""}" data-side="left" data-id="${item.id}" ${matched.has(item.id) ? "disabled" : ""}>
                    ${esc(item.left)}
                  </button>`).join("")}
              </div>
              <div class="match-col">
                <div class="match-col-hdr">Párja</div>
                ${rightList.map((item) => `
                  <button class="match-item ${matched.has(item.id) ? "is-matched" : ""} ${selRight === item.id ? "is-selected" : ""}" data-side="right" data-id="${item.id}" ${matched.has(item.id) ? "disabled" : ""}>
                    ${esc(item.right)}
                  </button>`).join("")}
              </div>
            </div>
          </div>`;

        container.querySelectorAll(".match-item").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (lock) return;
            const side = btn.dataset.side;
            const id = Number(btn.dataset.id);
            if (side === "left") selLeft = selLeft === id ? null : id;
            else selRight = selRight === id ? null : id;

            if (selLeft !== null && selRight !== null) {
              lock = true;
              if (selLeft === selRight) {
                matched.add(selLeft);
                points += 12;
                vibrate(25);
                callbacks.onAnswer(true, 12);
                selLeft = null;
                selRight = null;
                lock = false;
                render();
              } else {
                mistakes++;
                vibrate([40, 40]);
                callbacks.onAnswer(false, 0);
                const lBtn = container.querySelector(`.match-item[data-side="left"][data-id="${selLeft}"]`);
                const rBtn = container.querySelector(`.match-item[data-side="right"][data-id="${selRight}"]`);
                if (lBtn) lBtn.classList.add("is-wrong");
                if (rBtn) rBtn.classList.add("is-wrong");
                setTimeout(() => {
                  selLeft = null;
                  selRight = null;
                  lock = false;
                  render();
                }, 550);
              }
            } else {
              render();
            }
          });
        });
      };

      render();
    },

    // =========================================================================
    // 5. SEQUENCE (Protokoll-folyamat sorbarendező)
    // =========================================================================
    _runSequence(container, round, callbacks) {
      const steps = round.steps;
      const pool = shuffle(steps.map((s) => ({ ...s })));
      let placed = [];
      let wrongTries = 0;
      let points = 0;
      let errMsg = "";

      const render = () => {
        if (placed.length >= steps.length) {
          callbacks.onComplete({
            correct: steps.length,
            total: steps.length + wrongTries,
            points,
            mistakes: []
          });
          return;
        }

        const expected = steps[placed.length];
        const remaining = pool.filter((p) => !placed.some((x) => x.id === p.id));

        container.innerHTML = `
          <div class="game-shell">
            <div class="game-meta-row">
              <span class="game-pill">${esc(round.title)}</span>
              <span class="game-counter">${placed.length} / ${steps.length} lépés</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.round((placed.length / steps.length) * 100)}%"></div></div>
            <p class="game-instruction">${esc(round.instruction)}</p>

            <div class="seq-timeline">
              ${steps.map((s, i) => {
                const done = placed[i];
                const isNext = i === placed.length;
                return `
                  <div class="seq-slot ${done ? "done" : isNext ? "next" : ""}">
                    <span class="seq-num">${i + 1}</span>
                    <span class="seq-text">${done ? esc(done.label) : isNext ? "Koppints a következő lépésre alul!" : "..."}</span>
                  </div>`;
              }).join("")}
            </div>

            ${errMsg ? `<div class="fb-banner err" style="margin-bottom:10px">${esc(errMsg)}</div>` : ""}

            <div class="seq-pool">
              ${remaining.map((p) => `
                <button class="seq-choice" data-id="${esc(p.id)}">${esc(p.label.replace(/^\d+\.\s*/, ""))}</button>`).join("")}
            </div>
          </div>`;

        container.querySelectorAll(".seq-choice").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.id;
            if (id === expected.id) {
              placed.push(expected);
              errMsg = "";
              points += 15;
              vibrate(25);
              callbacks.onAnswer(true, 15);
              render();
            } else {
              wrongTries++;
              errMsg = `❌ Nem ez a(z) ${placed.length + 1}. lépés! Gondold át újra a sorrendet!`;
              vibrate([40, 40]);
              callbacks.onAnswer(false, 0);
              render();
            }
          });
        });
      };

      render();
    },

    // =========================================================================
    // 6. QUIZ / BOSS BATTLE / FINAL EXAM SIMULATOR
    // =========================================================================
    _runQuiz(container, round, callbacks) {
      const qs = (round.isExamMode ? round.questions : shuffle(round.questions)).map((q) => {
        const indexed = q.options.map((opt, idx) => ({ opt, isCorrect: idx === q.correct }));
        const shuffled = shuffle(indexed);
        return {
          ...q,
          shuffledOptions: shuffled.map((x) => x.opt),
          correctIdx: shuffled.findIndex((x) => x.isCorrect)
        };
      });

      let idx = 0;
      let correct = 0;
      let points = 0;
      let combo = 0;
      let locked = false;
      const mistakes = [];

      const render = () => {
        if (idx >= qs.length) {
          callbacks.onComplete({ correct, total: qs.length, points, mistakes, isExamMode: !!round.isExamMode });
          return;
        }
        const q = qs[idx];
        const pct = Math.round((idx / qs.length) * 100);
        const bossHp = round.bossName ? Math.max(0, Math.round(((qs.length - correct) / qs.length) * 100)) : null;

        container.innerHTML = `
          <div class="game-shell">
            <div class="game-meta-row">
              <span class="game-pill">${esc(round.title)}</span>
              <span class="game-counter">${idx + 1} / ${qs.length}</span>
              ${combo >= 2 ? `<span class="combo-pill">🔥 ${combo}×</span>` : ""}
            </div>

            ${round.bossName ? `
              <div class="boss-bar-wrap">
                <div class="boss-header"><span>🐉 ${esc(round.bossName)}</span><span>HP: ${bossHp}%</span></div>
                <div class="boss-track"><div class="boss-fill" style="width:${bossHp}%"></div></div>
              </div>` : `<div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>`}

            <div class="quiz-card">
              <div class="quiz-question">${esc(q.q)}</div>
              ${q.terminal ? `<pre class="terminal-box">${esc(q.terminal)}</pre>` : ""}
            </div>

            <div class="quiz-options">
              ${q.shuffledOptions.map((opt, i) => `
                <button class="quiz-opt-btn" data-i="${i}">
                  <span class="opt-letter">${String.fromCharCode(65 + i)}</span>
                  <span class="opt-text">${esc(opt)}</span>
                </button>`).join("")}
            </div>

            <div id="quizFeedback"></div>
          </div>`;

        container.querySelectorAll(".quiz-opt-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (locked) return;
            locked = true;
            const chosen = Number(btn.dataset.i);
            const isRight = chosen === q.correctIdx;
            const fb = container.querySelector("#quizFeedback");

            container.querySelectorAll(".quiz-opt-btn").forEach((b, i) => {
              b.disabled = true;
              if (i === q.correctIdx) b.classList.add("is-correct");
              else if (i === chosen && !isRight) b.classList.add("is-wrong");
            });

            if (isRight) {
              combo++;
              const gain = round.isExamMode ? 20 : (15 + Math.min(combo - 1, 3) * 3);
              correct++;
              points += gain;
              vibrate(25);
              callbacks.onAnswer(true, gain);
              fb.innerHTML = `
                <div class="fb-banner ok">
                  <div>✅ Helyes válasz! +${gain} XP</div>
                  <div class="fb-exp">${esc(q.explain)}</div>
                  <button class="btn-next-inline" id="qNextBtn">${idx + 1 < qs.length ? "Következő kérdés →" : "Eredmény megtekintése →"}</button>
                </div>`;
            } else {
              combo = 0;
              vibrate([50, 40, 50]);
              callbacks.onAnswer(false, 0);
              mistakes.push({
                q: q.q,
                your: q.shuffledOptions[chosen],
                right: q.shuffledOptions[q.correctIdx],
                explain: q.explain
              });
              fb.innerHTML = `
                <div class="fb-banner err">
                  <div>❌ Sajnos nem talált!</div>
                  <div class="fb-exp">${esc(q.explain)}</div>
                  <button class="btn-next-inline" id="qNextBtn">${idx + 1 < qs.length ? "Következő kérdés →" : "Eredmény megtekintése →"}</button>
                </div>`;
            }

            container.querySelector("#qNextBtn").addEventListener("click", () => {
              idx++;
              locked = false;
              render();
            });
          });
        });
      };

      render();
    }
  };
})();
