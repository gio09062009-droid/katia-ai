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
      .katia-livliv-row button{border:1px solid #d9b9ff;background:#fff;color:#60347f;border-radius:10px;padding:9px 11px;font-size:11px;font-weight:600;min-height:38px}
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
    canvas.hidden = true;
    wrap.appendChild(canvas);

    const panel = document.createElement("section");
    panel.className = "katia-livliv-panel";
    panel.id = "katiaLivLivPanel";
    panel.innerHTML = `
      <div class="katia-livliv-head"><strong>✨ KATIA AVATAR 2.5D</strong><span aria-hidden="true">💜</span></div>
      <div class="katia-livliv-row">
        <button type="button" class="primary" id="katiaLivLivChoose">Cargar modelo .livliv</button>
        <button type="button" id="katiaLivLivReset" hidden>Usar imagen clásica</button>
      </div>
      <input id="katiaLivLivFile" type="file" accept=".livliv,.zip,application/vnd.livliv.model+zip" hidden>
      <p class="katia-livliv-status" id="katiaLivLivStatus" role="status">El avatar clásico sigue activo. Cargá el archivo de Katia para activar el modelo 2.5D.</p>
      <div id="katiaLivLivExpressions" hidden>
        <div class="katia-livliv-label">EXPRESIONES DISPONIBLES EN ESTE MODELO</div>
        <div class="katia-livliv-row" id="katiaLivLivExpressionButtons"></div>
        <div class="katia-livliv-label">MOVIMIENTOS</div>
        <div class="katia-livliv-row" id="katiaLivLivActionButtons"></div>
      </div>
      <div class="katia-livliv-label">El modelo se guarda solo en este navegador y dispositivo.</div>
    `;
    wrap.closest(".left")?.querySelector(".orb-status")?.after(panel);

    $("katiaLivLivChoose").addEventListener("click", () => $("katiaLivLivFile").click());
    $("katiaLivLivFile").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      event.target.value = "";
      if (!file) return;
      if (!/\.(livliv|zip)$/i.test(file.name)) {
        status("Elegí el archivo .livliv que descargaste de LivLiv.");
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        status("El archivo supera el límite de 25 MB para esta versión.");
        return;
      }
      await loadModel(file, true);
    });
    $("katiaLivLivReset").addEventListener("click", useClassicAvatar);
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
      if (fallback) fallback.hidden = false;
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
    const choose = $("katiaLivLivChoose");
    if (choose) choose.disabled = true;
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
      $("katiaLivLivReset").hidden = false;
      renderControls(info);
      if (save) {
        try {
          await storeModel(blob);
          status("💜 Katia 2.5D está activa. Modelo guardado en este dispositivo.");
        } catch (storageError) {
          status("💜 Katia 2.5D está activa, pero no se pudo guardar. Tendrás que cargar el archivo otra vez si recargás la página.");
        }
      } else {
        status("💜 Katia 2.5D está activa.");
      }
    } catch (error) {
      console.error("Katia LivLiv:", error);
      canvas.hidden = true;
      wrap?.classList.remove("katia-livliv-ready");
      if (fallback) fallback.hidden = false;
      status("No se pudo cargar el modelo: " + (error.message || "Error desconocido") + ". El avatar clásico sigue disponible.");
    } finally {
      loadBusy = false;
      if (choose) choose.disabled = false;
    }
  }

  async function useClassicAvatar() {
    try { await removeStoredModel(); } catch (error) { console.warn("Katia: no se pudo borrar el modelo local.", error); }
    talking = false;
    if (player) {
      try { player.dispose(); } catch (error) { console.warn(error); }
      player = null;
      playerModule = null;
      talkDriver = null;
    }
    const canvas = $("katiaLivLivCanvas");
    if (canvas) canvas.hidden = true;
    document.querySelector(".katia-avatar-wrap")?.classList.remove("katia-livliv-ready");
    const fallback = $("katiaAvatar");
    if (fallback) {
      fallback.hidden = false;
      fallback.style.removeProperty("display");
    }
    if (wrap) wrap.style.backgroundImage = "none";
    $("katiaLivLivExpressions").hidden = true;
    $("katiaLivLivReset").hidden = true;
    status("Volviste al avatar clásico. El modelo 2.5D se quitó de este dispositivo.");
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
          const smileStates = ["feliz", "sonrojada", "juguetona"];
          player.setExpression(smileStates.includes(emotion) ? "smile" : null);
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
      const saved = await readModel();
      if (saved) await loadModel(saved, false);
    } catch (error) {
      console.warn("Katia: no se pudo recuperar el avatar 2.5D guardado.", error);
      status("El avatar clásico está activo. Si querés, podés volver a cargar el archivo .livliv.");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
