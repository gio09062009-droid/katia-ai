/* Katia AI · Unreal Speech v8 · voz Lucía
   La clave permanece en Cloudflare Worker; el navegador nunca la recibe.
   Reproducción por fragmentos para respetar el límite de 1.000 caracteres por solicitud.
*/
(() => {
  "use strict";

  const TTS_ENDPOINT = "https://katia-braine.gio09062009.workers.dev/tts";
  const STORAGE_KEY = "katia_voice_unreal_enabled_v1";
  const CHUNK_LIMIT = 900;
  const MAX_SPEECH_CHARS = 3000;

  const fallbackSpeak = window.hablar;
  let enabled = localStorage.getItem(STORAGE_KEY) !== "0";
  let taskId = 0;
  let controller = null;
  let currentAudio = null;
  let currentUrl = null;

  function setStatus(message) {
    const el = document.getElementById("katiaUnrealStatus");
    if (el) el.textContent = message;
  }

  function updateHeader() {
    const el = document.getElementById("voiceStatus");
    if (!el) return;
    el.textContent = enabled
      ? "🎙️ Voz: Unreal Speech · Lucía"
      : "🎙️ Voz: respaldo del dispositivo";
  }

  function stop() {
    taskId++;
    if (controller) {
      try { controller.abort(); } catch {}
      controller = null;
    }
    if (currentAudio) {
      currentAudio.onended = currentAudio.onerror = null;
      try { currentAudio.pause(); } catch {}
      currentAudio.src = "";
      currentAudio = null;
    }
    if (currentUrl) {
      URL.revokeObjectURL(currentUrl);
      currentUrl = null;
    }
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (window.katiaDanielaVoice?.stop) window.katiaDanielaVoice.stop();
  }

  function splitText(value) {
    let text = String(value || "")
      .replace(/https?:\/\/\S+/g, " enlace ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_SPEECH_CHARS);

    if (!text) return [];
    const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];
    const chunks = [];
    let current = "";

    for (const sentence of sentences) {
      let part = sentence.trim();
      while (part.length > CHUNK_LIMIT) {
        let cut = part.lastIndexOf(" ", CHUNK_LIMIT);
        if (cut < Math.floor(CHUNK_LIMIT * 0.55)) cut = CHUNK_LIMIT;
        const piece = part.slice(0, cut).trim();
        if (piece) chunks.push(piece);
        part = part.slice(cut).trim();
      }
      if (!part) continue;
      if (current && current.length + 1 + part.length > CHUNK_LIMIT) {
        chunks.push(current);
        current = part;
      } else {
        current = current ? current + " " + part : part;
      }
    }
    if (current) chunks.push(current);
    return chunks;
  }

  function playBlob(blob, id) {
    return new Promise((resolve, reject) => {
      if (id !== taskId || !enabled) return resolve(false);

      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.preload = "auto";
      currentUrl = url;
      currentAudio = audio;
      let settled = false;

      const finish = (ok, error) => {
        if (settled) return;
        settled = true;
        audio.onended = audio.onerror = null;
        if (currentAudio === audio) currentAudio = null;
        if (currentUrl === url) currentUrl = null;
        URL.revokeObjectURL(url);
        if (error) reject(error);
        else resolve(ok);
      };

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false, new Error("No se pudo reproducir el audio."));
      audio.play().catch(error => finish(false, error));
    });
  }

  async function speak(text) {
    if (!enabled) return false;
    stop();
    const id = taskId;
    const chunks = splitText(text);
    if (!chunks.length) return false;

    try {
      for (let i = 0; i < chunks.length; i++) {
        if (id !== taskId || !enabled) return false;
        setStatus(chunks.length > 1
          ? "🎙️ Generando audio " + (i + 1) + " de " + chunks.length + "…"
          : "🎙️ Generando voz de Katya…");

        controller = new AbortController();
        const response = await fetch(TTS_ENDPOINT, {
          method: "POST",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            "Accept": "audio/mpeg"
          },
          body: JSON.stringify({ text: chunks[i] }),
          signal: controller.signal
        });
        controller = null;

        if (id !== taskId || !enabled) return false;
        if (!response.ok) {
          let message = "El servicio de voz no pudo generar el audio.";
          try {
            const data = await response.json();
            if (typeof data?.error === "string") message = data.error;
          } catch {}
          throw new Error(message);
        }

        const blob = await response.blob();
        if (!blob.size) throw new Error("El servicio devolvió un audio vacío.");
        if (id !== taskId || !enabled) return false;

        if (typeof window.estadoOrb === "function") {
          window.estadoOrb("speaking", "🔊 Katia está hablando…");
        }
        const played = await playBlob(blob, id);
        if (id !== taskId || !enabled) return false;
        if (!played) throw new Error("La reproducción se interrumpió.");
      }

      setStatus("✅ Katia terminó de hablar.");
      if (typeof window.estadoOrb === "function") {
        window.estadoOrb("", "🟢 En línea · Lista para hablar");
      }
      return true;
    } catch (error) {
      if (id !== taskId || !enabled || error?.name === "AbortError") return false;
      console.warn("Katia Unreal Speech:", error);
      setStatus("⚠️ " + (error?.message || "Falló la voz.") + " Se usará el respaldo.");
      if (typeof window.estadoOrb === "function") {
        window.estadoOrb("", "🟢 En línea · Voz de respaldo");
      }
      if (typeof fallbackSpeak === "function") fallbackSpeak(text);
      return false;
    }
  }

  function toggle() {
    enabled = !enabled;
    localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
    if (!enabled) {
      stop();
      setStatus("Voz Unreal Speech desactivada. Queda disponible la voz de respaldo.");
    } else {
      setStatus("Voz Unreal Speech activada · Lucía.");
    }
    updateButton();
    updateHeader();
  }

  function updateButton() {
    const button = document.getElementById("katiaUnrealToggle");
    if (button) button.textContent = enabled
      ? "🔊 Unreal Speech · Lucía activada"
      : "🎙️ Activar voz Unreal Speech · Lucía";
  }

  function injectUi() {
    const container = document.getElementById("voiceSelectContainer");
    if (!container || document.getElementById("katiaUnrealVoiceBox")) return;

    const box = document.createElement("div");
    box.id = "katiaUnrealVoiceBox";
    box.style.cssText = "margin-top:12px;padding:12px;border:1px solid #c084fc88;border-radius:12px;background:#8b5cf60b";

    const description = document.createElement("p");
    description.className = "provider-info";
    description.textContent = "Voz neuronal de Katia mediante Unreal Speech v8. Voz Lucía en español; la clave se guarda únicamente en Cloudflare.";

    const toggleButton = document.createElement("button");
    toggleButton.id = "katiaUnrealToggle";
    toggleButton.type = "button";
    toggleButton.className = "action";
    toggleButton.style.cssText = "width:100%;padding:12px;border:0;border-radius:10px;color:white;background:linear-gradient(135deg,#9333ea,#6b21a8);margin-top:8px";
    toggleButton.addEventListener("click", toggle);

    const testButton = document.createElement("button");
    testButton.type = "button";
    testButton.className = "action";
    testButton.style.cssText = "width:100%;padding:11px;margin-top:8px";
    testButton.textContent = "✨ Probar voz Lucía";
    testButton.addEventListener("click", () => {
      if (!enabled) {
        enabled = true;
        localStorage.setItem(STORAGE_KEY, "1");
        updateButton();
        updateHeader();
        setStatus("Voz Lucía activada. Generando una muestra…");
      }
      speak("¡Holaaa! Soy Katya. Qué alegría volver a hablar contigo. ¿Qué hacemos hoy?");
    });

    const status = document.createElement("p");
    status.id = "katiaUnrealStatus";
    status.className = "provider-info";
    status.setAttribute("role", "status");
    status.style.marginTop = "9px";
    status.textContent = enabled
      ? "Voz Lucía seleccionada. Se usará al hablar con Katya."
      : "Voz neuronal desactivada.";

    box.append(description, toggleButton, testButton, status);
    container.appendChild(box);
    updateButton();
    updateHeader();
  }

  if (typeof fallbackSpeak === "function") {
    window.hablar = function(text) {
      if (!enabled) return fallbackSpeak(text);
      return speak(text);
    };
  }

  window.katiaUnrealVoice = {
    speak,
    stop,
    isEnabled: () => enabled,
    toggle
  };

  const originalShowVoiceSelector = window.mostrarSelectorVoces;
  if (typeof originalShowVoiceSelector === "function") {
    window.mostrarSelectorVoces = function() {
      originalShowVoiceSelector();
      injectUi();
    };
  }

  document.addEventListener("DOMContentLoaded", injectUi, { once: true });
  if (document.readyState !== "loading") injectUi();
})();
