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
      /* LivLiv es flotante, arrastrable y redimensionable en móvil y escritorio. */
      .katia-avatar-wrap.katia-livliv-ready.katia-avatar-draggable{
        position:fixed!important;left:var(--katia-avatar-x,72px)!important;top:var(--katia-avatar-y,68px)!important;
        right:auto!important;bottom:auto!important;width:var(--katia-avatar-size,96px)!important;
        height:var(--katia-avatar-height,114px)!important;max-width:none!important;max-height:none!important;
        margin:0!important;z-index:60!important;animation:none!important;transform:none!important;
        pointer-events:auto!important;cursor:grab!important;touch-action:none!important;user-select:none!important;
      }
      .katia-avatar-wrap.katia-livliv-ready.katia-avatar-draggable:active{cursor:grabbing!important}
      .katia-avatar-wrap.katia-livliv-ready.katia-avatar-draggable:before,.katia-avatar-wrap.katia-livliv-ready.katia-avatar-draggable:after{display:none!important}
      #katiaLivLivCanvas{pointer-events:none!important;touch-action:none!important}
      .katia-avatar-tools{position:absolute!important;top:-12px!important;right:-12px!important;z-index:3!important;display:flex!important;gap:4px!important;opacity:.92}
      .katia-avatar-tools button{width:27px!important;height:27px!important;min-width:27px!important;min-height:27px!important;padding:0!important;border:1px solid #c4a0e8!important;border-radius:50%!important;background:#21152f!important;color:#fff!important;font:700 16px/1 sans-serif!important;box-shadow:0 2px 8px #0005!important;touch-action:manipulation!important;cursor:pointer!important}
      .katia-avatar-tools button:focus-visible{outline:2px solid #fff!important;outline-offset:2px!important}
      @media(max-width:760px){
        .left{height:68px!important;min-height:68px!important;max-height:68px!important;grid-template-columns:0 minmax(0,1fr)!important;grid-template-rows:1fr auto!important;column-gap:0!important}
        .orb-area{width:0!important;height:0!important;min-height:0!important;max-height:0!important;overflow:visible!important}
        .chat-top,.composer{position:relative;z-index:46}
      }
      @media(prefers-reduced-motion:reduce){.katia-avatar-wrap.katia-livliv-ready.katia-avatar-draggable{animation:none!important}}
    `;
    document.head.appendChild(style);
  }

  const LAYOUT_KEY = "katia_livliv_layout_v1";
  let avatarLayout = null;
  let dragState = null;

  function defaultAvatarLayout() {
    const size = window.innerWidth <= 760 ? 96 : 150;
    return { x: window.innerWidth <= 760 ? 72 : 24, y: window.innerWidth <= 760 ? 68 : 112, size };
  }

  function clampAvatarLayout(layout) {
    const size = Math.max(48, Math.min(320, Number(layout.size) || 96));
    const height = size * 1.19;
    return {
      x: Math.max(0, Math.min(window.innerWidth - size, Number(layout.x) || 0)),
      y: Math.max(0, Math.min(window.innerHeight - height, Number(layout.y) || 0)),
      size
    };
  }

  function saveAvatarLayout() {
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(avatarLayout)); } catch (_) {}
  }

  function applyAvatarLayout() {
    const wrap = document.querySelector(".katia-avatar-wrap");
    if (!wrap || !avatarLayout) return;
    avatarLayout = clampAvatarLayout(avatarLayout);
    wrap.style.setProperty("--katia-avatar-x", avatarLayout.x + "px");
    wrap.style.setProperty("--katia-avatar-y", avatarLayout.y + "px");
    wrap.style.setProperty("--katia-avatar-size", avatarLayout.size + "px");
    wrap.style.setProperty("--katia-avatar-height", (avatarLayout.size * 1.19) + "px");
  }

  function changeAvatarSize(amount) {
    if (!avatarLayout) return;
    avatarLayout.size = Math.max(48, Math.min(320, avatarLayout.size + amount));
    applyAvatarLayout();
    saveAvatarLayout();
  }

  function resetAvatarLayout() {
    avatarLayout = defaultAvatarLayout();
    applyAvatarLayout();
    saveAvatarLayout();
  }

  function enableAvatarDragging(wrap) {
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) || "null");
      avatarLayout = saved && Number.isFinite(Number(saved.x)) && Number.isFinite(Number(saved.y))
        ? { x: Number(saved.x), y: Number(saved.y), size: Number(saved.size) || 96 }
        : defaultAvatarLayout();
    } catch (_) { avatarLayout = defaultAvatarLayout(); }
    wrap.classList.add("katia-avatar-draggable");
    applyAvatarLayout();

    wrap.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".katia-avatar-tools") || event.button > 0) return;
      dragState = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: avatarLayout.x, y: avatarLayout.y };
      try { wrap.setPointerCapture(event.pointerId); } catch (_) {}
      event.preventDefault();
    });
    wrap.addEventListener("pointermove", (event) => {
      if (!dragState || dragState.pointerId !== event.pointerId) return;
      avatarLayout.x = dragState.x + event.clientX - dragState.startX;
      avatarLayout.y = dragState.y + event.clientY - dragState.startY;
      applyAvatarLayout();
    });
    const finishDrag = (event) => {
      if (!dragState || dragState.pointerId !== event.pointerId) return;
      dragState = null;
      saveAvatarLayout();
    };
    wrap.addEventListener("pointerup", finishDrag);
    wrap.addEventListener("pointercancel", finishDrag);
    window.addEventListener("resize", () => { applyAvatarLayout(); saveAvatarLayout(); });
  }

  function addAvatarTools(wrap) {
    if (wrap.querySelector(".katia-avatar-tools")) return;
    const tools = document.createElement("div");
    tools.className = "katia-avatar-tools";
    tools.setAttribute("aria-label", "Controles del tamaño y posición de Katia");
    const controls = [
      { label: "−", title: "Achicar a Katia", action: () => changeAvatarSize(-20) },
      { label: "+", title: "Agrandar a Katia", action: () => changeAvatarSize(20) },
      { label: "↺", title: "Restablecer posición y tamaño", action: resetAvatarLayout }
    ];
    controls.forEach(({ label, title, action }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.title = title;
      button.setAttribute("aria-label", title);
      button.addEventListener("pointerdown", (event) => event.stopPropagation());
      button.addEventListener("click", (event) => { event.stopPropagation(); action(); });
      tools.appendChild(button);
    });
    wrap.appendChild(tools);
  }

  function buildUi() {
    const wrap = document.querySelector(".katia-avatar-wrap");
    if (!wrap || $("katiaLivLivCanvas")) return;
    addStyle();
    const canvas = document.createElement("canvas");
    canvas.id = "katiaLivLivCanvas";
    canvas.setAttribute("aria-label", "Katia, avatar animado 2.5D");
    wrap.appendChild(canvas);
    addAvatarTools(wrap);
    enableAvatarDragging(wrap);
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
