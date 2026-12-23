/* Katia AI · Global cinematic transitions
   Wraps existing navigation functions; does not replace their business logic. */
(() => {
  "use strict";
  if (window.__katiaCinematicTransitionsInstalled) return;
  window.__katiaCinematicTransitionsInstalled = true;

  const reducedMotion = () => window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmallScreen = () => window.matchMedia && window.matchMedia("(max-width:760px)").matches;\n  const exitDuration = () => reducedMotion() ? 0 : (isSmallScreen() ? 280 : 320);\n  const enterDuration = returning => reducedMotion() ? 0 : (isSmallScreen() ? 280 : (returning ? 490 : 440));
  let navigationBusy = false;
  let closeTimers = new WeakMap();

  function markButtons(root=document) {
    if (root.nodeType === 1 && root.matches("button")) {
      root.classList.add("katia-motion-ready");
    }
    if (root.querySelectorAll) {
      root.querySelectorAll("button").forEach(button => button.classList.add("katia-motion-ready"));
    }
  }

  function bindButtonFeedback() {
    document.addEventListener("pointerdown", event => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      button.classList.add("katia-pressed");
    }, {passive:true});
    ["pointerup","pointercancel","pointerleave"].forEach(type => {
      document.addEventListener(type, event => {
        const button = event.target.closest && event.target.closest("button");
        if (button) button.classList.remove("katia-pressed");
      }, {passive:true});
    });
    document.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      button.classList.add("katia-pressed");
      window.setTimeout(() => button.classList.remove("katia-pressed"), 190);
    }, true);
  }

  function animateSectionChange(name, original, args) {
    const next = document.getElementById("section-" + name);
    const current = document.querySelector(".section.active");
    if (!next || !current || current === next) return original.apply(window, args);
    if (navigationBusy) return;
    navigationBusy = true;

    const returning = name === "chat" && current.id !== "section-chat";
    const currentKey = current.id.replace("section-","");
    current.classList.remove("katia-entering","katia-chat-return","katia-leaving");
    current.classList.add("katia-leaving","katia-leave-" + currentKey);

    window.setTimeout(() => {
      original.apply(window, args);
      next.classList.remove("katia-leaving","katia-entering","katia-chat-return");
      next.classList.add(returning ? "katia-chat-return" : "katia-entering");
      if (!returning) next.classList.add("katia-enter-" + name);
      window.setTimeout(() => {
        current.classList.remove("katia-leaving","katia-leave-" + currentKey);
        next.classList.remove("katia-entering","katia-chat-return","katia-enter-" + name);
        navigationBusy = false;
      }, enterDuration(returning));
    }, exitDuration());
  }

  function animateOverlayOpen(id, original, args) {
    const overlay = document.getElementById(id);
    if (!overlay) return original.apply(window,args);
    overlay.classList.remove("katia-closing");
    if (id === "overlay" && args[0]) {
      [...overlay.classList].filter(c => c.startsWith("katia-panel-")).forEach(c => overlay.classList.remove(c));
      overlay.classList.add("katia-panel-" + String(args[0]).replace(/[^a-z0-9_-]/gi,"").toLowerCase());
    }
    original.apply(window,args);
    if (!reducedMotion()) {
      overlay.classList.remove("katia-opening");
      void overlay.offsetWidth;
      overlay.classList.add("katia-opening");
      window.setTimeout(() => overlay.classList.remove("katia-opening"), 560);
    }
  }

  function animateOverlayClose(id, original, args, shouldClose=()=>true) {
    const overlay = document.getElementById(id);
    if (!overlay || !overlay.classList.contains("open") || !shouldClose()) {
      return original.apply(window,args);
    }
    if (closeTimers.has(overlay)) window.clearTimeout(closeTimers.get(overlay));
    if (reducedMotion()) return original.apply(window,args);
    overlay.classList.add("katia-closing");
    const timer = window.setTimeout(() => {
      overlay.classList.remove("katia-closing","katia-opening");
      original.apply(window,args);
      const chat = document.getElementById("section-chat");
      if (chat && chat.classList.contains("active")) {
        chat.classList.remove("katia-chat-overlay-return");
        void chat.offsetWidth;
        chat.classList.add("katia-chat-overlay-return");
        window.setTimeout(() => chat.classList.remove("katia-chat-overlay-return"), 660);
      }
      closeTimers.delete(overlay);
    }, isSmallScreen() ? 220 : 280);
    closeTimers.set(overlay,timer);
  }

  function installWrappers() {
    if (typeof window.cambiarSeccion === "function") {
      const original = window.cambiarSeccion;
      window.cambiarSeccion = function(nombre) {
        animateSectionChange(nombre, original, arguments);
      };
    }
    if (typeof window.abrirPanel === "function") {
      const original = window.abrirPanel;
      window.abrirPanel = function(tipo) {
        animateOverlayOpen("overlay", original, arguments);
      };
    }
    if (typeof window.cerrarPanel === "function") {
      const original = window.cerrarPanel;
      window.cerrarPanel = function(event) {
        const allowed = () => !event || event.target?.id === "overlay";
        animateOverlayClose("overlay", original, arguments, allowed);
      };
    }
    if (typeof window.abrirOffice === "function") {
      const original = window.abrirOffice;
      window.abrirOffice = function() {
        animateOverlayOpen("officeOverlay", original, arguments);
      };
    }
    if (typeof window.cerrarOffice === "function") {
      const original = window.cerrarOffice;
      window.cerrarOffice = function() {
        animateOverlayClose("officeOverlay", original, arguments);
      };
    }
  }

  function init() {
    markButtons();
    bindButtonFeedback();
    installWrappers();
    const observer = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) markButtons(node);
        }
      }
    });
    observer.observe(document.body,{childList:true,subtree:true});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded",init,{once:true});
  } else {
    init();
  }
})();
