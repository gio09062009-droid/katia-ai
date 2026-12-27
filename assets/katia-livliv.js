/* Katia AI · Avatar 2.5D con LivLiv Player
   El modelo .livliv se guarda localmente en IndexedDB; no se sube a servidores.
   El avatar clásico queda como respaldo.
*/
(() => {
  "use strict";
  const PLAYER_URL = "https://cdn.jsdelivr.net/npm/@livliv-dev/player@0.6.1/dist/index.js";
  const DB_NAME = "katia-avatar-livliv-v1";
  const STORE_NAME = "models";
  const MODEL_KEY = "katia-main";
  const MODEL_URL = "https://raw.githubusercontent.com/gio09062009-droid/katia-ai/main/1202-efce68.livliv";
  let player = null;
  let playerModule = null;
  let talking = false;
  let loadBusy = false;
  let talkDriver = null;

  const $ = (id) => document.getElementById(id);
  const status = (message) => {
    const node = $("katiaLivLivStatus");
    if (node) node.textContent = message;
  };

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("Este navegador no permite guardar el modelo localmente."));
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("No se pudo abrir el almacenamiento local."));
    });
  }

  async function storeModel(blob) {
    const db = await openDb();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(blob, MODEL_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error("No se pudo guardar el modelo."));
        tx.onabort = () => reject(tx.error || new Error("No se pudo guardar el modelo."));
      });
    } finally { db.close(); }
  }

  async function readModel() {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const request = tx.objectStore(STORE_NAME).get(MODEL_KEY);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error("No se pudo recuperar el modelo."));
      });
    } finally { db.close(); }
  }

  async function removeStoredModel() {
    const db = await openDb();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(MODEL_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error("No se pudo borrar el modelo local."));
      });
    } finally { db.close(); }
  }

  function addStyle() {
    if ($("katiaLivLivStyle")) return;
    const style = document.createElement("style");
    style.id = "katiaLivLivStyle";
    style.textContent = `
      .katia-avatar-wrap.katia-livliv-ready{width:min(280px,78vw);height:320px;animation:none}
      .katia-avatar-wrap.katia-livliv-ready:before{inset:5px -7px}
      #katiaLivLivCanvas{display:block;position:absolute;inset:0;margin:auto;width:100%;height:100%;max-width:100%;background:transparent;touch-action:pan-y;opacity:1;z-index:1}
      #katiaLivLivCanvas[hidden]{display:none}
      .katia-livliv-panel{width:min(100%,420px);margin:12px auto 2px;padding:12px;border:1px solid #d9b9ff;border-radius:16px;background:linear-gradient(145deg,#fff,#f7efff);box-shadow:0 8px 22px #8b5cf31a;color:#4a2b65}
      .katia-livliv-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
      .katia-livliv-head strong{font-size:11px;letter-spacing:1.2px;color:#7135a2}
      .katia-livliv-status{font-size:11px;line-height:1.4;color:#806d96;min-height:16px;margin:7px 0}
      .katia-livliv-row{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin-top:8px}
      .katia-livliv-row button{border:1px solid #d9b9ff;background:#fff;color:#60347f;border-radius:10px;padding:10px 11px;font-size:11px;font-weight:600;min-height:44px}
      .katia-livliv-row button.primary{background:linear-gradient(135deg,#a855f7,#7e22ce);border:0;color:#fff}
      .katia-livliv-row button:disabled{opacity:.5}
      .katia-livliv-label{font-size:10px;color:#917ca4;text-align:center;margin-top:9px}
      @media(max-width:760px){.katia-avatar-wrap.katia-livliv-ready{width:min(260px,76vw);height:300px}}
      @media(prefers-reduced-motion:reduce){.katia-avatar-wrap.katia-livliv-ready{animation:none}}
      /* En móvil, LivLiv queda flotando en la esquina inferior izquierda. */
      @media(max-width:760px){
        .left{height:68px!important;min-height:68px!important;max-height:68px!important;grid-template-columns:0 minmax(0,1fr)!important;grid-template-rows:1fr auto!important;column-gap:0!important}
        .orb-area{width:0!important;height:0!important;min-height:0!important;max-height:0!important;overflow:visible!important}
        .katia-avatar-wrap{position:fixed!important;left:8px!important;bottom:calc(72px + env(safe-area-inset-bottom))!important;z-index:45!important;width:76px!important;height:92px!important;max-width:76px!important;max-height:92px!important;margin:0!important;animation:none!important;pointer-events:none!important}
        .katia-avatar-wrap:before,.katia-avatar-wrap:after{display:none!important}
        #katiaLivLivCanvas{pointer-events:none!important}
        .chat-top,.composer{position:relative;z-index:46}
      }
    `;
    document.head.appendChild(style);
  }

  function buildUi() {
    const wrap = document.querySelector(".katia-avatar-wrap");
    if (!wrap || $("katiaLivLivCanvas")) return;
    addStyle();
    const canvas = document.createElement("canvas");
    canvas.id = "katiaLivLivCanvas";
    canvas.setAttribute("aria-label", "Katia, avatar animado 2.5D");
    wrap.appendChild(canvas);
    const oldAvatar = $("katiaAvatar");
    if (oldAvatar) {
      oldAvatar.hidden = true;
      oldAvatar.style.setProperty("display", "none", "important");
    }
    wrap.style.backgroundImage = "none";
    wrap.classList.add("katia-livliv-ready");
  }

  async function ensurePlayer() {
    if (player) return player;
    if (!window.WebGL2RenderingContext) throw new Error("Este navegador no ofrece WebGL2.");
    if (!playerModule) playerModule = await import(PLAYER_URL);
    if (!playerModule.Player.isSupported()) throw new Error("WebGL2 no está disponible en este navegador.");
    const canvas = $("katiaLivLivCanvas");
    canvas.hidden = false;
    player = new playerModule.Player(canvas, {
      maxPixelRatio: 1,
      idle: true,
      followPointer: false,
      renderWhenHidden: false,
      lang: "es"
    });
    player.onContextLost = () => {
      status("El teléfono liberó memoria gráfica. Volvé a cargar el avatar para recuperarlo.");
      canvas.hidden = true;
      document.querySelector(".katia-avatar-wrap")?.classList.remove("katia-livliv-ready");
      const fallback = $("katiaAvatar");
      if (fallback) { fallback.hidden = true; fallback.style.setProperty("display", "none", "important"); }
    };
    talkDriver = player.use({
      update(frame) {
        if (!talking) return;
        const wave = (Math.sin(frame.time * 17) + 1) / 2;
        frame.add({ mouthOpen: 0.12 + wave * 0.48, vowel: Math.sin(frame.time * 5) * 0.55 });
      }
    });
    return player;
  }

  function renderControls(info) {
    const expressionRoot = $("katiaLivLivExpressionButtons");
    const actionRoot = $("katiaLivLivActionButtons");
    const group = $("katiaLivLivExpressions");
    if (!expressionRoot || !actionRoot || !group) return;
    expressionRoot.replaceChildren();
    actionRoot.replaceChildren();

    const neutral = document.createElement("button");
    neutral.type = "button";
    neutral.textContent = "😐 Neutral";
    neutral.addEventListener("click", () => player?.setExpression(null));
    expressionRoot.appendChild(neutral);

    const expressions = Array.isArray(info?.expressions) ? info.expressions : [];
    expressions.forEach((expression) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(expression.label || expression.id || "Expresión");
      button.addEventListener("click", () => player?.setExpression(expression.id));
      expressionRoot.appendChild(button);
    });

    [["👋 Asentir","nod"],["↔️ Negar","shake"],["😉 Inclinar","tilt"],["✨ Saltito","hop"]].forEach(([label, action]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => player?.act(action));
      actionRoot.appendChild(button);
    });
    group.hidden = false;
  }

  async function loadModel(blob, save) {
    if (loadBusy) return;
    loadBusy = true;
    const canvas = $("katiaLivLivCanvas");
    const wrap = document.querySelector(".katia-avatar-wrap");
    const fallback = $("katiaAvatar");

    status("⏳ Preparando el motor 2.5D...");
    try {
      const activePlayer = await ensurePlayer();
      canvas.hidden = false;
      status("⏳ Cargando a Katia...");
      const info = await activePlayer.load(blob, {
        onProgress(progress) {
          if (progress.step === "download") status("📦 Cargando modelo: " + Math.round((progress.progress || 0) * 100) + "%");
          else if (progress.step === "build") status("✨ Preparando las animaciones...");
        }
      });
      if (fallback) {
        fallback.hidden = true;
        fallback.style.setProperty("display", "none", "important");
      }
      if (wrap) {
        wrap.style.backgroundImage = "none";
        wrap.classList.add("katia-livliv-ready");
      }
      if (info?.expressions?.some((item) => item.id === "smile")) activePlayer.setExpression("smile");
      if (info?.expressions?.some((item) => item.id === "smile")) activePlayer.setExpression("smile");
      status("💜 Katia 2.5D está activa.");
    } catch (error) {
      console.error("Katia LivLiv:", error);
      canvas.hidden = true;
      wrap?.classList.remove("katia-livliv-ready");
      if (fallback) { fallback.hidden = true; fallback.style.setProperty("display", "none", "important"); }
      status("No se pudo cargar el avatar 2.5D: " + (error.message || "Error desconocido") + ". Revisá la conexión e intentá recargar.");
    } finally {
      loadBusy = false;

    }
  }


  window.katiaLivLivSetTalking = (active) => { talking = !!active; };

  function connectSpeechState() {
    if (typeof window.estadoOrb === "function" && !window.__katiaLivLivSpeechWrapped) {
      const originalStatus = window.estadoOrb;
      window.estadoOrb = function (state, message) {
        window.katiaLivLivSetTalking(state === "speaking");
        return originalStatus.apply(this, arguments);
      };
      window.__katiaLivLivSpeechWrapped = true;
    }
    if (typeof window.cambiarExpresionKatia === "function" && !window.__katiaLivLivEmotionWrapped) {
      const originalEmotion = window.cambiarExpresionKatia;
      window.cambiarExpresionKatia = function (emotion) {
        if (player) {
          const smileStates = ["feliz", "sonrojada", "juguetona", "alegre", "amor", "agradecida"];
          const neutralStates = ["pensando", "neutral", "seria", "triste", "enojada", "sorprendida", "curiosa"];
          if (smileStates.includes(String(emotion).toLowerCase())) player.setExpression("smile");
          else if (neutralStates.includes(String(emotion).toLowerCase())) player.setExpression(null);
          if (["pensando", "curiosa", "sorprendida"].includes(String(emotion).toLowerCase())) player.act("tilt");
          else if (["feliz", "juguetona", "alegre"].includes(String(emotion).toLowerCase())) player.act("nod");
          return true;
        }
        return originalEmotion.apply(this, arguments);
      };
      window.__katiaLivLivEmotionWrapped = true;
    }
  }

  async function init() {
    buildUi();
    connectSpeechState();
    try {
      await loadModel(MODEL_URL, false);
    } catch (error) {
      console.error("Katia: error al iniciar avatar predeterminado.", error);
      status("No se pudo iniciar el avatar 2.5D. Revisá la conexión y recargá la página.");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
