(function () {
  "use strict";

  const ITEMS = [
    { id: "skills", icon: "🧩", title: "Skills", subtitle: "Habilidades de Katya", action: () => window.cambiarSeccion("skills") },
    { id: "office", icon: "🏢", title: "Katya Office", subtitle: "Documentos y productividad", action: () => window.abrirOffice() },
    { id: "settings", icon: "⚙️", title: "Opciones", subtitle: "Personalización y ajustes", action: () => window.abrirPanel("settings") },
    { id: "tutor", icon: "🎓", title: "Tutor", subtitle: "Aprender y practicar", action: () => window.cambiarSeccion("tutor") },
    { id: "store", icon: "🏪", title: "Store", subtitle: "Explorar Skills y Plugins", action: () => window.cambiarSeccion("store") }
  ];

  function mount() {
    const composer = document.querySelector(".chat-panel .composer");
    const headerActions = document.querySelector(".header-actions");
    if (!composer || !headerActions || document.getElementById("katiaPlusButton")) return;

    document.querySelector(".main-nav")?.setAttribute("aria-hidden", "true");
    const oldOfficeButton = headerActions.querySelector(".office-open");
    if (oldOfficeButton) oldOfficeButton.remove();

    const style = document.createElement("style");
    style.textContent = `
      .app { padding-bottom: 20px !important; }
      .main-nav { display: none !important; }
      @media (max-width:760px) { .app { padding-bottom: 14px !important; } }
      .chat-panel .composer { position: relative; align-items: center; }
      #katiaPlusButton {
        flex: 0 0 44px; width: 44px; height: 44px; border-radius: 14px;
        border: 1px solid #d9b9ff; background: #faf7ff; color: #613c82;
        font-size: 27px; line-height: 1; display: grid; place-items: center;
        padding: 0; cursor: pointer; transition: transform .16s, background .16s;
      }
      #katiaPlusButton[aria-expanded="true"] { background: #eee2ff; transform: rotate(45deg); }
      #katiaPlusMenu {
        position: absolute; z-index: 100; left: 12px; bottom: calc(100% + 10px);
        width: min(290px, calc(100vw - 48px)); padding: 9px;
        border: 1px solid #dfc9f5; border-radius: 17px; background: #fff;
        box-shadow: 0 16px 48px #4c247433; display: none;
      }
      #katiaPlusMenu.open { display: grid; gap: 4px; animation: katiaMenuIn .14s ease-out; }
      @keyframes katiaMenuIn { from { opacity: 0; transform: translateY(7px) scale(.98); } to { opacity: 1; transform: none; } }
      .katia-plus-heading { padding: 7px 10px 9px; color: #806d96; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
      .katia-plus-item {
        display: flex; align-items: center; gap: 11px; width: 100%; min-height: 52px;
        padding: 8px 10px; border: 0; border-radius: 11px; text-align: left;
        color: #302044; background: transparent; cursor: pointer;
      }
      .katia-plus-item:hover, .katia-plus-item:focus-visible { background: #f4ecff; }
      .katia-plus-icon { width: 34px; height: 34px; flex: 0 0 34px; display: grid; place-items: center; border-radius: 10px; background: #f0e3ff; font-size: 17px; }
      .katia-plus-copy { display: grid; gap: 3px; min-width: 0; }
      .katia-plus-copy strong { font-size: 13px; font-weight: 700; }
      .katia-plus-copy small { font-size: 11px; color: #806d96; }
      #katiaBackToChat {
        display: none; min-height: 40px; padding: 8px 12px; border: 1px solid #d9b9ff;
        border-radius: 12px; background: #fff; color: #593477; font-size: 12px; font-weight: 700;
      }
      #katiaBackToChat.visible { display: inline-flex; align-items: center; gap: 6px; }
    `;
    document.head.appendChild(style);

    const plus = document.createElement("button");
    plus.id = "katiaPlusButton";
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", "Abrir herramientas de Katya");
    plus.setAttribute("aria-haspopup", "menu");
    plus.setAttribute("aria-expanded", "false");

    const menu = document.createElement("div");
    menu.id = "katiaPlusMenu";
    menu.setAttribute("role", "menu");
    const heading = document.createElement("div");
    heading.className = "katia-plus-heading";
    heading.textContent = "Herramientas de Katya";
    menu.appendChild(heading);

    ITEMS.forEach(item => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "katia-plus-item";
      button.setAttribute("role", "menuitem");
      const icon = document.createElement("span");
      icon.className = "katia-plus-icon";
      icon.textContent = item.icon;
      const copy = document.createElement("span");
      copy.className = "katia-plus-copy";
      const title = document.createElement("strong");
      title.textContent = item.title;
      const subtitle = document.createElement("small");
      subtitle.textContent = item.subtitle;
      copy.append(title, subtitle);
      button.append(icon, copy);
      button.addEventListener("click", () => {
        closeMenu();
        item.action();
      });
      menu.appendChild(button);
    });

    composer.insertBefore(menu, composer.firstChild);
    composer.insertBefore(plus, composer.firstChild);

    const back = document.createElement("button");
    back.id = "katiaBackToChat";
    back.type = "button";
    back.textContent = "← Chat";
    back.addEventListener("click", () => window.cambiarSeccion("chat"));
    headerActions.prepend(back);

    function closeMenu() {
      menu.classList.remove("open");
      plus.setAttribute("aria-expanded", "false");
    }
    plus.addEventListener("click", event => {
      event.stopPropagation();
      const open = menu.classList.toggle("open");
      plus.setAttribute("aria-expanded", String(open));
      if (open) menu.querySelector("button")?.focus();
    });
    document.addEventListener("click", event => {
      if (!menu.contains(event.target) && event.target !== plus) closeMenu();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeMenu();
        plus.focus();
      }
    });

    const originalChange = window.cambiarSeccion;
    if (typeof originalChange === "function" && !window.__katiaPlusNavigationWrapped) {
      window.cambiarSeccion = function (name) {
        const result = originalChange.apply(this, arguments);
        back.classList.toggle("visible", name !== "chat");
        closeMenu();
        return result;
      };
      window.__katiaPlusNavigationWrapped = true;
    }

    const activeSection = document.querySelector(".section.active");
    back.classList.toggle("visible", !!activeSection && activeSection.id !== "section-chat");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();