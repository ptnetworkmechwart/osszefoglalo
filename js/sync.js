// Hibrid valós idejű szinkronizáló és telefonos fókuszfigyelő motor
// 1) MQTT over WSS (broker.emqx.io -> broker.hivemq.com failover) - Retained + LWT, zéró IP limit
// 2) Automatikus HTTPS 443 fallback (ntfy.sh) ha az iskolai Wi-Fi blokkolná a 8084/8884 portokat
// 3) BroadcastChannel + localStorage tükör (azonnali helyi teszteléshez is)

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
      this.brokerIdx = 0;
      this.useNtfyFallback = false;
      this.ntfyEventSource = null;
      this.lastNtfySendAt = 0;
      this.bc = null;
      this.destroyed = false;
      this.lastPayload = null;
      this.seenNudgeIds = new Set();

      this._initBroadcastChannel();
      this._connectMqtt();

      // A tanári oldal párhuzamosan figyeli a port-443 ntfy csatornát is,
      // hogy ha bármelyik diák szigorú tűzfal mögül esik vissza HTTPS-re, őt is lássa!
      if (this.role === "teacher") {
        this._connectNtfyTeacher();
      } else {
        // Diáknál ha 5 mp-en belül nem épül fel az MQTT, automatikusan aktiváljuk a 443-as fallbacket
        setTimeout(() => {
          if (!this.mqttConnected && !this.destroyed) {
            this.useNtfyFallback = true;
            this.onStatusChange("fallback", "HTTPS 443 tartalék szinkron");
            if (this.lastPayload) this._sendViaNtfy(this.lastPayload, true);
          }
        }, 5000);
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
        this.useNtfyFallback = true;
        this.onStatusChange("fallback", "HTTPS 443 szinkron");
        return;
      }

      const url = BROKERS[this.brokerIdx % BROKERS.length];
      const prefix = topicPrefix(this.room);
      const clientId = "nq_" + this.role[0] + "_" + Math.random().toString(36).slice(2, 10);

      const connectOpts = {
        clientId,
        clean: true,
        connectTimeout: 7000,
        reconnectPeriod: 4000,
        keepalive: 25
      };

      // Diák esetén LWT (Last Will): ha váratlanul lezárja a böngészőt/megszakad a net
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
          this.useNtfyFallback = false;
          this.onStatusChange("connected", "Élő szinkron aktív");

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
          try {
            parsed = JSON.parse(messageBuf.toString());
          } catch {
            return;
          }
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
        });

        client.on("offline", () => {
          if (this.destroyed) return;
          this.mqttConnected = false;
          this.brokerIdx++;
          this.useNtfyFallback = true;
          this.onStatusChange("reconnecting", "Újracsatlakozás...");
        });
      } catch {
        this.useNtfyFallback = true;
        this.onStatusChange("fallback", "HTTPS 443 szinkron");
      }
    }

    _connectNtfyTeacher() {
      const topic = ntfyTopic(this.room);
      const url = `https://ntfy.sh/${topic}/sse?since=12h`;
      try {
        const es = new EventSource(url);
        this.ntfyEventSource = es;
        es.onmessage = (ev) => {
          if (this.destroyed) return;
          try {
            const outer = JSON.parse(ev.data);
            if (outer && outer.event === "message" && outer.message) {
              const inner = JSON.parse(outer.message);
              if (inner && inner.kind === "student" && inner.payload) {
                this.onStudentUpdate(inner.payload);
              } else if (inner && inner.kind === "control" && inner.payload) {
                this.onControlUpdate(inner.payload);
              }
            }
          } catch {}
        };
      } catch {}
    }

    _handleNudge(payload) {
      if (!payload || !payload.id) return;
      if (this.seenNudgeIds.has(payload.id)) return;
      // Régi, 3 percnél idősebb üzenetet ne dobjunk fel újra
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

      // 1) Helyi tükör (same-device teszt + offline mentés)
      try {
        if (this.bc) this.bc.postMessage({ kind: "student", payload });
        localStorage.setItem("netquest_mirror_" + this.room + "_" + this.studentSlug, JSON.stringify(payload));
      } catch {}

      // 2) MQTT Retained üzenet (elsődleges, villámgyors, nincs 429 limit)
      if (this.mqttClient && this.mqttConnected) {
        try {
          const topic = `${topicPrefix(this.room)}/s/${this.studentSlug}`;
          this.mqttClient.publish(topic, JSON.stringify(payload), { qos: 0, retain: true });
        } catch {}
      }

      // 3) HTTPS 443 fallback (ntfy.sh) ha az MQTT nem elérhető, vagy sürgős kilépésnél
      if (this.useNtfyFallback || (!this.mqttConnected && urgent)) {
        this._sendViaNtfy(payload, urgent);
      }
    }

    _sendViaNtfy(payload, urgent) {
      const now = Date.now();
      // Kíméljük a közös iskolai IP-t: sima frissítés min 18 mp, sürgős (elkalandozás/pont) min 4 mp
      const minGap = urgent ? 4000 : 18000;
      if (now - this.lastNtfySendAt < minGap) return;
      this.lastNtfySendAt = now;

      const url = `https://ntfy.sh/${ntfyTopic(this.room)}`;
      const body = JSON.stringify({ kind: "student", payload });
      try {
        if (urgent && navigator.sendBeacon) {
          navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }));
        } else {
          fetch(url, { method: "POST", body, keepalive: true }).catch(() => {});
        }
      } catch {}
    }

    sendTeacherNudge(studentName, message) {
      const slug = window.RosterUtil.slug(studentName);
      const payload = {
        id: "n_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        msg: message || "A tanár üzenete: Kérlek térj vissza a feladathoz és a dolgozatfelkészítővel foglalkozz!",
        ts: Date.now()
      };
      try {
        if (this.bc) this.bc.postMessage({ kind: "nudge", slug, payload });
      } catch {}
      if (this.mqttClient && this.mqttConnected) {
        const topic = `${topicPrefix(this.room)}/cmd/nudge/${slug}`;
        this.mqttClient.publish(topic, JSON.stringify(payload), { qos: 0, retain: false });
      }
    }

    sendTeacherControl(controlObj) {
      const payload = { ...controlObj, updatedAt: Date.now() };
      try {
        if (this.bc) this.bc.postMessage({ kind: "control", payload });
        localStorage.setItem("netquest_control_" + this.room, JSON.stringify(payload));
      } catch {}
      if (this.mqttClient && this.mqttConnected) {
        const topic = `${topicPrefix(this.room)}/cmd/control`;
        this.mqttClient.publish(topic, JSON.stringify(payload), { qos: 0, retain: true });
      }
      // ntfy-n is elküldjük egyszer
      try {
        fetch(`https://ntfy.sh/${ntfyTopic(this.room)}`, {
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
        // Üres retained payload törli a brokerből a korábbi rekordot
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
      try { if (this.mqttClient) this.mqttClient.end(true); } catch {}
      try { if (this.ntfyEventSource) this.ntfyEventSource.close(); } catch {}
      try { if (this.bc) this.bc.close(); } catch {}
    }
  }

  // Telefonos fókusz- és elkalandozás-figyelő
  class FocusMonitor {
    constructor(opts = {}) {
      this.onFocusChange = opts.onFocusChange || (() => {});
      this.getStageLabel = opts.getStageLabel || (() => "Főmenü");
      this.focusState = "active"; // 'active' | 'away' | 'blur' | 'idle'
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
        if (document.hidden) {
          markAway("Másik fülre vagy alkalmazásra váltott");
        } else {
          markReturn();
        }
      };

      this._bound.pagehide = () => {
        markAway("Elhagyta az oldalt / bezárta az ablakot");
      };

      this._bound.blur = () => {
        clearTimeout(this.blurTimer);
        this.blurTimer = setTimeout(() => {
          if (!document.hidden && !document.hasFocus() && this.focusState === "active") {
            this.focusState = "blur";
            this.awaySince = Date.now();
            this.awayCount += 1;
            this.onFocusChange(this.getSnapshot(), true, "Osztott képernyő / ablak fókusz elveszett", 0);
          }
        }, 2000);
      };

      this._bound.focus = () => {
        if (!document.hidden) markReturn();
      };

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
