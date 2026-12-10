/* Katia AI · Avatar 2.5D con LivLiv Player
   El modelo se carga desde el repositorio público y puede reutilizar la caché HTTP del navegador.
   El avatar clásico permanece visible como respaldo si WebGL2 o LivLiv fallan.
*/
(() => {
  "use strict";
  const PLAYER_URL = "https://cdn.jsdelivr.net/npm/@livliv-dev/player@0.6.1/dist/index.js";
  const MODEL_URL = "https://raw.githubusercontent.com/gio09062009-droid/katia-ai/main/1202-efce68.livliv";
  let player = null;
  let playerModule = null;
  let talking = false;
  let loadBusy = false;
  let talkDriver = null;
  let modelExpressions = [];

  const $ = (id) => document.getElementById(id);
  const status = (message) => {
    const node = $("katiaLivLivStatus");
    if (node) node.textContent = message;
  };

  function addStyle() {
    if ($("katiaLivLivStyle")) return;
    const style = document.createElement("style");
    style.id = "katiaLivLivStyle";
    style.textContent = `
      .katia-avatar-wrap.katia-livliv-ready{width:min(280px,78vw);height:320px;animation:none}
      .katia-avatar-wrap.katia-livliv-ready:before{inset:5px -7px}
      #katiaLivLivCanvas{display:block;position:absolute;inset:0;margin:auto;width:100%;height:100%;max-width:100%;background:transparent;touch-action:pan-y;opacity:0;transition:opacity .2s ease;z-index:1}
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
      oldAvatar.hidden = false;
      oldAvatar.style.setProperty("display", "block", "important");
    }
    canvas.hidden = false;
    wrap.style.backgroundImage = "none";
    wrap.classList.add("katia-livliv-ready");

    if (!$("katiaLivLivStatus")) {
      const statusNode = document.createElement("p");
      statusNode.id = "katiaLivLivStatus";
      statusNode.className = "katia-livliv-status";
      statusNode.setAttribute("role", "status");
      statusNode.setAttribute("aria-live", "polite");
      statusNode.textContent = "Preparando el avatar 2.5D...";
      wrap.insertAdjacentElement("afterend", statusNode);
    }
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
      canvas.style.opacity = "0";
      document.querySelector(".katia-avatar-wrap")?.classList.remove("katia-livliv-ready");
      const fallback = $("katiaAvatar");
      if (fallback) {
        fallback.hidden = false;
        fallback.style.setProperty("display", "block", "important");
      }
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

  async function loadModel(source) {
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
      const info = await activePlayer.load(source, {
        onProgress(progress) {
          if (progress.step === "download") status("📦 Cargando modelo: " + Math.round((progress.progress || 0) * 100) + "%");
          else if (progress.step === "build") status("✨ Preparando las animaciones...");
        }
      });
      modelExpressions = Array.isArray(info?.expressions) ? info.expressions : [];
      canvas.hidden = false;
      canvas.style.opacity = "1";
      if (fallback) {
        fallback.hidden = true;
        fallback.style.setProperty("display", "none", "important");
      }
      if (wrap) {
        wrap.style.backgroundImage = "none";
        wrap.classList.add("katia-livliv-ready");
      }
      if (modelExpressions.some((item) => item.id === "smile")) activePlayer.setExpression("smile");
      status("💜 Katia 2.5D está activa.");
    } catch (error) {
      console.error("Katia LivLiv:", error);
      canvas.hidden = true;
      canvas.style.opacity = "0";
      wrap?.classList.remove("katia-livliv-ready");
      if (fallback) {
        fallback.hidden = false;
        fallback.style.setProperty("display", "block", "important");
      }
      status("No se pudo cargar el avatar 2.5D. Se muestra el avatar de respaldo. " + (error.message || "Error desconocido"));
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
          const state = String(emotion).toLowerCase();
          const aliases = {
            feliz: ["feliz", "happy", "smile"],
            sonrojada: ["sonroj", "shy", "blush"],
            enojada: ["enoj", "angry", "mad"],
            triste: ["triste", "sad"],
            sorprendida: ["sorpr", "surpris", "shock"],
            juguetona: ["juguet", "playful", "wink"],
            pensando: ["pens", "think", "curious"]
          };
          const terms = aliases[state] || [state];
          const match = modelExpressions.find((item) => {
            const id = String(item.id || "").toLowerCase();
            const label = String(item.label || "").toLowerCase();
            return terms.some((term) => id.includes(term) || label.includes(term));
          });
          if (match) player.setExpression(match.id);
          else if (modelExpressions.some((item) => item.id === "smile") &&
              ["feliz", "sonrojada", "juguetona", "alegre", "agradecida"].includes(state)) {
            player.setExpression("smile");
          } else {
            player.setExpression(null);
          }
          if (["pensando", "curiosa", "sorprendida"].includes(state)) player.act("tilt");
          else if (["feliz", "juguetona", "alegre"].includes(state)) player.act("nod");
          else if (state === "enojada") player.act("shake");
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
      await loadModel(MODEL_URL);
    } catch (error) {
      console.error("Katia: error al iniciar avatar predeterminado.", error);
      status("No se pudo iniciar el avatar 2.5D. Revisá la conexión y recargá la página.");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
