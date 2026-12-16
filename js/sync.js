// Hibrid valós idejű szinkronizáló és telefonos fókuszfigyelő motor (v3 - iskolai tűzfal-biztos)
// Mindkét csatorna (MQTT WSS + HTTPS 443 ntfy.sh) párhuzamosan működik,
// így akkor is látja a tanár az összes diákot, ha a tanári gép iskolai Wi-Fi-n (csak 443),
// a diákok pedig mobilneten (4G/5G) vannak — és fordítva is!

(function () {
  const DEFAULT_ROOM = "MECHWART-1415";
  const BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt"
  ];

  function getRoomFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const r = params.get("szoba") || localStorage.getItem("netquest_room") || DEFAULT_ROOM;
      return r.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24) || DEFAULT_ROOM;
    } catch {
      return DEFAULT_ROOM;
    }
  }

  function ntfyTopic(room) {
    return "ptmw_ossz_v2_" + room.toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function ntfyCmdTopic(room) {
    return "ptmw_ossz_v2_" + room.toLowerCase().replace(/[^a-z0-9]/g, "") + "_cmd";
  }

  function topicPrefix(room) {
    return "ptnetworkmechwart/osszefoglalo/v2/" + room;
  }

  class ClassroomSync {
    constructor(role, opts = {}) {
      this.role = role; // 'student' | 'teacher'
      this.room = opts.room || getRoomFromUrl();
      this.studentName = opts.studentName || null;
      this.studentSlug = this.studentName ? window.RosterUtil.slug(this.studentName) : null;
      this.onStudentUpdate = opts.onStudentUpdate || (() => {});
      this.onControlUpdate = opts.onControlUpdate || (() => {});
      this.onNudge = opts.onNudge || (() => {});
      this.onStatusChange = opts.onStatusChange || (() => {});

      this.mqttClient = null;
      this.mqttConnected = false;
      this.ntfyConnected = false;
      this.brokerIdx = 0;
      this.ntfyEventSource = null;
      this.ntfyPollTimer = null;
      this.lastNtfySendAt = 0;
      this.bc = null;
      this.destroyed = false;
      this.lastPayload = null;
      this.seenNudgeIds = new Set();

      this._initBroadcastChannel();
      this._connectMqtt();

      if (this.role === "teacher") {
        this._connectNtfyTeacher();
      } else {
        this._connectNtfyStudentCmd();
      }
    }

    _updateStatus() {
      if (this.mqttConnected && this.ntfyConnected) {
        this.onStatusChange("connected", "Élő szinkron aktív");
      } else if (this.mqttConnected) {
        this.onStatusChange("connected", "Élő szinkron aktív (MQTT)");
      } else if (this.ntfyConnected) {
        this.onStatusChange("connected", "Élő szinkron aktív (HTTPS 443)");
      } else {
        this.onStatusChange("reconnecting", "Csatlakozás...");
      }
    }

    _initBroadcastChannel() {
      try {
        if ("BroadcastChannel" in window) {
          this.bc = new BroadcastChannel("ptmw_osszefoglalo_v2_" + this.room);
          this.bc.onmessage = (ev) => {
            const data = ev.data;
            if (!data || typeof data !== "object") return;
            if (data.kind === "student" && this.role === "teacher") {
              this.onStudentUpdate(data.payload);
            } else if (data.kind === "nudge" && this.role === "student" && data.slug === this.studentSlug) {
              this._handleNudge(data.payload);
            } else if (data.kind === "control") {
              this.onControlUpdate(data.payload);
            }
          };
        }
      } catch {}
    }

    _connectMqtt() {
      if (typeof window.mqtt === "undefined" || this.destroyed) {
        this._updateStatus();
        return;
      }

      const url = BROKERS[this.brokerIdx % BROKERS.length];
      const prefix = topicPrefix(this.room);
      const clientId = "nq_" + this.role[0] + "_" + Math.random().toString(36).slice(2, 10);

      const connectOpts = {
        clientId,
        clean: true,
        connectTimeout: 6000,
        reconnectPeriod: 5000,
        keepalive: 25
      };

      if (this.role === "student" && this.studentSlug) {
        connectOpts.will = {
          topic: `${prefix}/lwt/${this.studentSlug}`,
          payload: JSON.stringify({
            name: this.studentName,
            slug: this.studentSlug,
            disconnectedAt: Date.now()
          }),
          qos: 0,
          retain: false
        };
      }

      try {
        const client = window.mqtt.connect(url, connectOpts);
        this.mqttClient = client;

        client.on("connect", () => {
          if (this.destroyed) return;
          this.mqttConnected = true;
          this._updateStatus();

          if (this.role === "teacher") {
            client.subscribe(`${prefix}/s/+`);
            client.subscribe(`${prefix}/lwt/+`);
            client.subscribe(`${prefix}/cmd/control`);
          } else if (this.studentSlug) {
            client.subscribe(`${prefix}/cmd/nudge/${this.studentSlug}`);
            client.subscribe(`${prefix}/cmd/control`);
            if (this.lastPayload) {
              this.publishStudentState(this.lastPayload, true);
            }
          }
        });

        client.on("message", (topic, messageBuf) => {
          if (this.destroyed) return;
          let parsed = null;
          try { parsed = JSON.parse(messageBuf.toString()); } catch { return; }
          if (!parsed) return;

          if (topic.includes("/s/")) {
            this.onStudentUpdate(parsed);
          } else if (topic.includes("/lwt/")) {
            this.onStudentUpdate({ ...parsed, _lwtOffline: true });
          } else if (topic.includes("/cmd/nudge/")) {
            this._handleNudge(parsed);
          } else if (topic.includes("/cmd/control")) {
            this.onControlUpdate(parsed);
          }
        });

        client.on("error", () => {
          this.mqttConnected = false;
          this._updateStatus();
        });

        client.on("offline", () => {
          if (this.destroyed) return;
          this.mqttConnected = false;
          this.brokerIdx++;
          this._updateStatus();
        });
      } catch {
        this._updateStatus();
      }
    }

    _processNtfyLine(rawJson) {
      try {
        const outer = JSON.parse(rawJson);
        if (!outer || outer.event !== "message" || !outer.message) return;
        const inner = JSON.parse(outer.message);
        if (!inner) return;
        if (inner.kind === "student" && inner.payload && this.role === "teacher") {
          this.onStudentUpdate(inner.payload);
        } else if (inner.kind === "control" && inner.payload) {
          this.onControlUpdate(inner.payload);
        } else if (inner.kind === "nudge" && this.role === "student" && inner.slug === this.studentSlug) {
          this._handleNudge(inner.payload);
        }
      } catch {}
    }

    _pollNtfyTeacherOnce(since = "4h") {
      const topic = ntfyTopic(this.room);
      fetch(`https://ntfy.sh/${topic}/json?poll=1&since=${since}`)
        .then((r) => {
          if (r.ok) {
            this.ntfyConnected = true;
            this._updateStatus();
            return r.text();
          }
          return "";
        })
        .then((txt) => {
          if (!txt || this.destroyed) return;
          txt.split("\n").forEach((line) => {
            if (line.trim()) this._processNtfyLine(line);
          });
        })
        .catch(() => {});
    }

    _connectNtfyTeacher() {
      const topic = ntfyTopic(this.room);
      // 1) Azonnali poll az elmúlt 4 óra üzeneteire (akkor is működik, ha a proxy megállítja az SSE-t!)
      this._pollNtfyTeacherOnce("4h");

      // 2) Élő EventSource stream
      try {
        const es = new EventSource(`https://ntfy.sh/${topic}/sse?since=10m`);
        this.ntfyEventSource = es;
        es.onopen = () => {
          if (this.destroyed) return;
          this.ntfyConnected = true;
          this._updateStatus();
        };
        es.onmessage = (ev) => {
          if (this.destroyed) return;
          this.ntfyConnected = true;
          this._processNtfyLine(ev.data);
        };
      } catch {}

      // 3) Tartalék periodikus poll 12 mp-enként (ha iskolai proxy megszakítaná az SSE-t)
      clearInterval(this.ntfyPollTimer);
      this.ntfyPollTimer = setInterval(() => {
        if (!this.destroyed && !document.hidden) {
          this._pollNtfyTeacherOnce("2m");
        }
      }, 12000);
    }

    _connectNtfyStudentCmd() {
      // Diák is figyelje a port-443 parancscsatornát tanári figyelmeztetésekhez és jegyzet-zároláshoz
      const topic = ntfyCmdTopic(this.room);
      try {
        const es = new EventSource(`https://ntfy.sh/${topic}/sse?since=2m`);
        this.ntfyEventSource = es;
        es.onopen = () => {
          if (this.destroyed) return;
          this.ntfyConnected = true;
          this._updateStatus();
        };
        es.onmessage = (ev) => {
          if (this.destroyed) return;
          this._processNtfyLine(ev.data);
        };
      } catch {}
    }

    _handleNudge(payload) {
      if (!payload || !payload.id) return;
      if (this.seenNudgeIds.has(payload.id)) return;
      if (payload.ts && Date.now() - payload.ts > 180000) return;
      this.seenNudgeIds.add(payload.id);
      this.onNudge(payload);
    }

    publishStudentState(state, urgent = false) {
      if (!this.studentSlug) return;
      const payload = {
        ...state,
        name: this.studentName,
        slug: this.studentSlug,
        lastSeen: Date.now()
      };
      this.lastPayload = payload;

      // 1) Helyi tükör
      try {
        if (this.bc) this.bc.postMessage({ kind: "student", payload });
        localStorage.setItem("netquest_mirror_" + this.room + "_" + this.studentSlug, JSON.stringify(payload));
      } catch {}

      // 2) MQTT Retained üzenet (ha nyitva a port)
      if (this.mqttClient && this.mqttConnected) {
        try {
          const topic = `${topicPrefix(this.room)}/s/${this.studentSlug}`;
          this.mqttClient.publish(topic, JSON.stringify(payload), { qos: 0, retain: true });
        } catch {}
      }

      // 3) HTTPS 443 (ntfy.sh) — MINDIG küldjük (kíméletesen szabályozva),
      // hogy ha a tanári gép tűzfal miatt csak 443-at lát, a mobilnetes diákok is megjelenjenek!
      this._sendViaNtfy(payload, urgent);
    }

    _sendViaNtfy(payload, urgent) {
      const now = Date.now();
      const minGap = urgent ? 3000 : 18000;
      if (now - this.lastNtfySendAt < minGap) return;
      this.lastNtfySendAt = now;

      const url = `https://ntfy.sh/${ntfyTopic(this.room)}`;
      const body = JSON.stringify({ kind: "student", payload });
      try {
        if (urgent && navigator.sendBeacon) {
          navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }));
        } else {
          fetch(url, { method: "POST", body, keepalive: true })
            .then((r) => {
              if (r.ok && !this.ntfyConnected) {
                this.ntfyConnected = true;
                this._updateStatus();
              }
            })
            .catch(() => {});
        }
      } catch {}
    }

    sendTeacherNudge(studentName, message) {
      const slug = window.RosterUtil.slug(studentName);
      const payload = {
        id: "n_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        msg: message || "A tanár figyelmeztetést küldött: kérlek térj vissza a feladathoz.",
        ts: Date.now()
      };
      try {
        if (this.bc) this.bc.postMessage({ kind: "nudge", slug, payload });
      } catch {}
      if (this.mqttClient && this.mqttConnected) {
        this.mqttClient.publish(`${topicPrefix(this.room)}/cmd/nudge/${slug}`, JSON.stringify(payload), { qos: 0, retain: false });
      }
      // HTTPS 443 csatornán is küldjük!
      try {
        fetch(`https://ntfy.sh/${ntfyCmdTopic(this.room)}`, {
          method: "POST",
          body: JSON.stringify({ kind: "nudge", slug, payload })
        }).catch(() => {});
      } catch {}
    }

    sendTeacherControl(controlObj) {
      const payload = { ...controlObj, updatedAt: Date.now() };
      try {
        if (this.bc) this.bc.postMessage({ kind: "control", payload });
        localStorage.setItem("netquest_control_" + this.room, JSON.stringify(payload));
      } catch {}
      if (this.mqttClient && this.mqttConnected) {
        this.mqttClient.publish(`${topicPrefix(this.room)}/cmd/control`, JSON.stringify(payload), { qos: 0, retain: true });
      }
      try {
        fetch(`https://ntfy.sh/${ntfyCmdTopic(this.room)}`, {
          method: "POST",
          body: JSON.stringify({ kind: "control", payload })
        }).catch(() => {});
      } catch {}
    }

    clearStudentRetained(studentName) {
      const slug = window.RosterUtil.slug(studentName);
      try {
        localStorage.removeItem("netquest_mirror_" + this.room + "_" + slug);
      } catch {}
      if (this.mqttClient && this.mqttConnected) {
        this.mqttClient.publish(`${topicPrefix(this.room)}/s/${slug}`, "", { qos: 0, retain: true });
      }
    }

    loadLocalMirror() {
      const result = [];
      const prefix = "netquest_mirror_" + this.room + "_";
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(prefix)) {
            const parsed = JSON.parse(localStorage.getItem(k));
            if (parsed && parsed.name) result.push(parsed);
          }
        }
      } catch {}
      return result;
    }

    destroy() {
      this.destroyed = true;
      clearInterval(this.ntfyPollTimer);
      try { if (this.mqttClient) this.mqttClient.end(true); } catch {}
      try { if (this.ntfyEventSource) this.ntfyEventSource.close(); } catch {}
      try { if (this.bc) this.bc.close(); } catch {}
    }
  }

  class FocusMonitor {
    constructor(opts = {}) {
      this.onFocusChange = opts.onFocusChange || (() => {});
      this.getStageLabel = opts.getStageLabel || (() => "Áttekintés");
      this.focusState = "active";
      this.awayCount = opts.initialAwayCount || 0;
      this.totalAwaySec = opts.initialTotalAwaySec || 0;
      this.awayLog = Array.isArray(opts.initialAwayLog) ? opts.initialAwayLog.slice(-15) : [];
      this.awaySince = null;
      this.blurTimer = null;
      this.lastActivityAt = Date.now();
      this.idleInterval = null;
      this._bound = {};
    }

    start() {
      const markAway = (reason) => {
        if (this.focusState === "away") return;
        this.focusState = "away";
        this.awaySince = Date.now();
        this.awayCount += 1;
        this.onFocusChange(this.getSnapshot(), true, reason, 0);
      };

      const markReturn = () => {
        clearTimeout(this.blurTimer);
        this.lastActivityAt = Date.now();
        let awayDuration = 0;
        if (this.focusState === "away" && this.awaySince) {
          awayDuration = Math.max(1, Math.round((Date.now() - this.awaySince) / 1000));
          this.totalAwaySec += awayDuration;
          const timeStr = new Date().toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          this.awayLog.unshift({
            at: timeStr,
            sec: awayDuration,
            stage: this.getStageLabel()
          });
          if (this.awayLog.length > 20) this.awayLog.length = 20;
        }
        const wasDistracted = this.focusState === "away" || this.focusState === "blur";
        this.focusState = "active";
        this.awaySince = null;
        if (wasDistracted) {
          this.onFocusChange(this.getSnapshot(), true, "returned", awayDuration);
        }
      };

      this._bound.vis = () => {
        if (document.hidden) markAway("Másik fülre vagy alkalmazásra váltott");
        else markReturn();
      };

      this._bound.pagehide = () => markAway("Elhagyta az oldalt / bezárta az ablakot");

      this._bound.blur = () => {
        clearTimeout(this.blurTimer);
        this.blurTimer = setTimeout(() => {
          if (!document.hidden && !document.hasFocus() && this.focusState === "active") {
            this.focusState = "blur";
            this.awaySince = Date.now();
            this.awayCount += 1;
            this.onFocusChange(this.getSnapshot(), true, "Ablak fókusz elveszett", 0);
          }
        }, 2000);
      };

      this._bound.focus = () => { if (!document.hidden) markReturn(); };

      this._bound.activity = () => {
        this.lastActivityAt = Date.now();
        if (this.focusState === "idle") {
          this.focusState = "active";
          this.onFocusChange(this.getSnapshot(), false, "active", 0);
        }
      };

      document.addEventListener("visibilitychange", this._bound.vis);
      window.addEventListener("pagehide", this._bound.pagehide);
      window.addEventListener("blur", this._bound.blur);
      window.addEventListener("focus", this._bound.focus);
      ["pointerdown", "keydown", "touchstart"].forEach((ev) =>
        window.addEventListener(ev, this._bound.activity, { passive: true })
      );

      this.idleInterval = setInterval(() => {
        if (this.focusState === "active" && !document.hidden) {
          if (Date.now() - this.lastActivityAt > 90000) {
            this.focusState = "idle";
            this.onFocusChange(this.getSnapshot(), false, "idle", 0);
          }
        }
      }, 10000);
    }

    getSnapshot() {
      return {
        focusState: this.focusState,
        awayCount: this.awayCount,
        totalAwaySec: this.totalAwaySec,
        awaySince: this.awaySince,
        awayLog: this.awayLog.slice(0, 15)
      };
    }

    stop() {
      clearTimeout(this.blurTimer);
      clearInterval(this.idleInterval);
      if (this._bound.vis) document.removeEventListener("visibilitychange", this._bound.vis);
      if (this._bound.pagehide) window.removeEventListener("pagehide", this._bound.pagehide);
      if (this._bound.blur) window.removeEventListener("blur", this._bound.blur);
      if (this._bound.focus) window.removeEventListener("focus", this._bound.focus);
      if (this._bound.activity) {
        ["pointerdown", "keydown", "touchstart"].forEach((ev) =>
          window.removeEventListener(ev, this._bound.activity)
        );
      }
    }
  }

  window.ClassroomSync = ClassroomSync;
  window.FocusMonitor = FocusMonitor;
  window.NETQUEST_DEFAULT_ROOM = DEFAULT_ROOM;
  window.getNetQuestRoom = getRoomFromUrl;
})();
