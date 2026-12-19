/* Katia AI · ElevenLabs voice integration
   Primary voice: selected Voice Lab voice. Previous browser/Unreal voice remains fallback.
   The ElevenLabs API key is never sent to this browser.
*/
(() => {
  "use strict";

  const ENDPOINT = "https://katia-elevenlabs-tts.gio09062009.workers.dev";
  const VOICE_ID = "EKjjzhXSkv0HeCCRc4RG";
  const STORAGE_KEY = "katia_elevenlabs_voice_enabled_v1";
  const CHUNK_LIMIT = 850;
  const MAX_TEXT = 3000;

  const fallbackSpeak = window.hablar;
  let enabled = localStorage.getItem(STORAGE_KEY) !== "0";
  let taskId = 0;
  let controller = null;
  let currentAudio = null;
  let currentUrl = null;

  function setStatus(message) {
    const el = document.getElementById("katiaElevenLabsStatus");
    if (el) el.textContent = message || "";
  }

  function updateButton() {
    const button = document.getElementById("katiaElevenLabsToggle");
    if (button) button.textContent = enabled
      ? "🔊 Voz elegida de ElevenLabs · Activada"
      : "🎙️ Activar voz elegida de ElevenLabs";
    const header = document.getElementById("voiceStatus");
    if (header) header.textContent = enabled
      ? "🎙️ Voz: ElevenLabs · Katia"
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
  }

  function splitText(value) {
    const normalized = String(value || "")
      .replace(/https?:\/\/\S+/g, " enlace ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_TEXT);
    if (!normalized) return [];
    const sentences = normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [normalized];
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
          : "🎙️ Generando la voz de Katya…");
        controller = new AbortController();
        const response = await fetch(ENDPOINT + "/tts", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json", "Accept": "audio/mpeg" },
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
          window.estadoOrb("speaking", "🔊 Katya está hablando…");
        }
        const played = await playBlob(blob, id);
        if (id !== taskId || !enabled) return false;
        if (!played) throw new Error("La reproducción se interrumpió.");
      }
      setStatus("✅ Katya terminó de hablar con su voz elegida.");
      if (typeof window.estadoOrb === "function") {
        window.estadoOrb("", "🟢 En línea · Lista para hablar");
      }
      return true;
    } catch (error) {
      if (id !== taskId || !enabled || error?.name === "AbortError") return false;
      console.warn("Katia ElevenLabs:", error);
      setStatus("⚠️ " + (error?.message || "Falló ElevenLabs.") + " Se usará la voz de respaldo.");
      if (typeof window.estadoOrb === "function") {
        window.estadoOrb("", "🟢 En línea · Voz de respaldo");
      }
      if (typeof fallbackSpeak === "function") fallbackSpeak(text);
      return false;
    }
  }

  async function checkServer() {
    try {
      const response = await fetch(ENDPOINT + "/health", { cache: "no-store" });
      const data = await response.json();
      if (data?.configured) {
        setStatus("✅ Servicio conectado. La voz elegida está lista para probarse.");
      } else {
        setStatus("⏳ El servidor ya está preparado; falta que el titular de la cuenta configure la clave API de forma segura. Mientras tanto funciona la voz de respaldo.");
      }
    } catch {
      setStatus("⚠️ No se pudo comprobar el servidor de voz. Se mantiene disponible la voz de respaldo.");
    }
  }

  function toggle() {
    enabled = !enabled;
    localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
    if (!enabled) {
      stop();
      setStatus("Voz de ElevenLabs desactivada. Se usará la voz de respaldo.");
    } else {
      setStatus("Voz de ElevenLabs activada.");
      checkServer();
    }
    updateButton();
  }

  function injectUi() {
    const container = document.getElementById("voiceSelectContainer");
    if (!container || document.getElementById("katiaElevenLabsBox")) return;
    const box = document.createElement("div");
    box.id = "katiaElevenLabsBox";
    box.style.cssText = "margin-top:12px;padding:12px;border:1px solid #a855f7;border-radius:12px;background:#a855f70b";
    const title = document.createElement("strong");
    title.textContent = "🌸 Voz oficial de Katia · ElevenLabs";
    title.style.cssText = "display:block;color:#6b21a8;font-size:13px";
    const description = document.createElement("p");
    description.className = "provider-info";
    description.textContent = "Voz oficial Katya - Kawaii: femenina, alegre y simpática, en español latinoamericano. Si el servicio no está disponible, Katia conserva su voz de respaldo.";
    const button = document.createElement("button");
    button.id = "katiaElevenLabsToggle";
    button.type = "button";
    button.className = "action";
    button.style.cssText = "width:100%;padding:12px;border:0;border-radius:10px;color:white;background:linear-gradient(135deg,#9333ea,#6b21a8);margin-top:8px";
    button.addEventListener("click", toggle);
    const test = document.createElement("button");
    test.type = "button";
    test.className = "action";
    test.style.cssText = "width:100%;padding:11px;margin-top:8px";
    test.textContent = "✨ Probar la voz oficial";
    test.addEventListener("click", () => {
      if (!enabled) {
        enabled = true;
        localStorage.setItem(STORAGE_KEY, "1");
        updateButton();
      }
      speak("¡Holaaa! Soy Katya. Qué alegría volver a hablar contigo. ¿Qué hacemos hoy?");
    });
    const status = document.createElement("p");
    status.id = "katiaElevenLabsStatus";
    status.className = "provider-info";
    status.setAttribute("role", "status");
    status.style.marginTop = "9px";
    box.append(title, description, button, test, status);
    container.appendChild(box);
    updateButton();
    checkServer();
  }

  if (typeof fallbackSpeak === "function") {
    window.hablar = function(text) {
      return enabled ? speak(text) : fallbackSpeak(text);
    };
  }

  window.katiaElevenLabsVoice = { speak, stop, isEnabled: () => enabled, toggle };
  const originalShow = window.mostrarSelectorVoces;
  if (typeof originalShow === "function") {
    window.mostrarSelectorVoces = function() {
      originalShow();
      injectUi();
    };
  }
  document.addEventListener("DOMContentLoaded", injectUi, { once: true });
  if (document.readyState !== "loading") injectUi();
})();