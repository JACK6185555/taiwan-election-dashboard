/* In-page year menu. Chromium will not open a native select popup when an
   ancestor uses backdrop-filter, so the visible control is this list. */
(function () {
  const valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  const CSS = `
.yeardrop { position: relative; display: inline-block; }
.yeardrop-native {
  position: absolute; width: 1px; height: 1px; margin: 0; padding: 0;
  opacity: 0; pointer-events: none; overflow: hidden; border: 0;
}
.yeardrop-face {
  display: inline-flex; align-items: center; justify-content: space-between; gap: 12px;
  min-width: 118px; min-height: 36px;
  font: inherit; color: var(--ink); cursor: pointer;
  border: 1px solid #2a4660; background: #0e1826;
  border-radius: 8px; padding: 6px 10px 6px 12px;
}
.yeardrop.open .yeardrop-face,
.yeardrop-face:focus-visible { border-color: var(--accent, #3ee0c5); outline: none; }
.yeardrop-caret {
  width: 0; height: 0; flex: 0 0 auto;
  border-left: 5px solid transparent; border-right: 5px solid transparent;
  border-top: 6px solid #8ea4bb;
}
.yeardrop.open .yeardrop-caret { transform: rotate(180deg); }
.yeardrop-menu {
  position: fixed; z-index: 80; margin: 0; padding: 4px;
  background: #101c2e; border: 1px solid #3ee0c5; border-radius: 10px;
  box-shadow: 0 16px 36px rgba(0, 0, 0, .5);
  max-height: min(320px, calc(100vh - 16px)); overflow: auto;
}
.yeardrop-opt {
  min-height: 36px; padding: 8px 12px; border-radius: 7px;
  cursor: pointer; color: var(--ink, #d7e7f5);
  font-variant-numeric: tabular-nums;
}
.yeardrop-opt:hover, .yeardrop-opt:focus { background: #143044; outline: none; }
.yeardrop-opt[aria-selected="true"] { background: #12343a; color: var(--accent, #3ee0c5); }
.yearbar, .yearbar-inner { overflow: visible; }
.yearbar { z-index: 40; }
`;

  function styleOnce() {
    if (document.getElementById("yeardrop-style")) return;
    const style = document.createElement("style");
    style.id = "yeardrop-style";
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function close(wrap) {
    wrap.classList.remove("open");
    wrap.querySelector(".yeardrop-face").setAttribute("aria-expanded", "false");
    wrap.querySelector(".yeardrop-menu").hidden = true;
  }

  function closeAll(except) {
    document.querySelectorAll(".yeardrop.open").forEach((wrap) => {
      if (wrap !== except) close(wrap);
    });
  }

  function enhance(sel) {
    if (!sel || sel.dataset.yeardrop === "1") return;
    sel.dataset.yeardrop = "1";
    const wrap = document.createElement("div");
    wrap.className = "yeardrop";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add("yeardrop-native");
    sel.tabIndex = -1;
    sel.setAttribute("aria-hidden", "true");

    const face = document.createElement("button");
    face.type = "button";
    face.className = "yeardrop-face";
    face.id = sel.id + "Face";
    face.setAttribute("aria-haspopup", "listbox");
    face.setAttribute("aria-expanded", "false");
    const valueEl = document.createElement("span");
    valueEl.className = "yeardrop-value";
    const caret = document.createElement("span");
    caret.className = "yeardrop-caret";
    caret.setAttribute("aria-hidden", "true");
    face.append(valueEl, caret);

    const menu = document.createElement("div");
    menu.className = "yeardrop-menu";
    menu.id = sel.id + "Menu";
    menu.setAttribute("role", "listbox");
    menu.hidden = true;
    face.setAttribute("aria-controls", menu.id);
    wrap.append(face, menu);

    const label = document.querySelector('label[for="' + sel.id + '"]');
    if (label) label.htmlFor = face.id;

    function paint() {
      const current = valueDesc.get.call(sel);
      const opt = [...sel.options].find((item) => item.value === current);
      valueEl.textContent = opt ? opt.textContent : "";
      menu.querySelectorAll(".yeardrop-opt").forEach((item) => {
        item.setAttribute("aria-selected", item.dataset.value === current ? "true" : "false");
        item.tabIndex = -1;
      });
    }

    function rebuild() {
      menu.replaceChildren();
      [...sel.options].forEach((opt) => {
        const item = document.createElement("div");
        item.className = "yeardrop-opt";
        item.setAttribute("role", "option");
        item.dataset.value = opt.value;
        item.textContent = opt.textContent;
        item.tabIndex = -1;
        menu.append(item);
      });
      paint();
    }

    function positionMenu() {
      const rect = face.getBoundingClientRect();
      const width = Math.max(rect.width, 148);
      let left = rect.left;
      if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
      menu.style.left = left + "px";
      menu.style.width = width + "px";
      menu.hidden = false;
      const menuHeight = menu.getBoundingClientRect().height;
      let top = rect.bottom + 6;
      if (top + menuHeight > window.innerHeight - 8) top = Math.max(8, rect.top - menuHeight - 6);
      menu.style.top = top + "px";
    }

    function openMenu(on, focusOpt) {
      if (on) closeAll(wrap);
      wrap.classList.toggle("open", on);
      face.setAttribute("aria-expanded", on ? "true" : "false");
      menu.hidden = !on;
      if (!on) return;
      positionMenu();
      if (!focusOpt) return;
      const selected = menu.querySelector('[aria-selected="true"]') || menu.querySelector(".yeardrop-opt");
      if (selected) selected.focus();
    }

    function choose(item) {
      if (!item) return;
      valueDesc.set.call(sel, item.dataset.value);
      paint();
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      openMenu(false);
      face.focus();
    }

    Object.defineProperty(sel, "value", {
      configurable: true,
      get() { return valueDesc.get.call(this); },
      set(v) { valueDesc.set.call(this, v); paint(); }
    });

    face.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openMenu(menu.hidden, false);
    });
    face.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp" || ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        openMenu(true, true);
      }
    });
    menu.addEventListener("click", (ev) => {
      ev.stopPropagation();
      choose(ev.target.closest(".yeardrop-opt"));
    });
    menu.addEventListener("keydown", (ev) => {
      const items = [...menu.querySelectorAll(".yeardrop-opt")];
      if (!items.length) return;
      let i = items.indexOf(document.activeElement);
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp" || ev.key === "Home" || ev.key === "End") {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.key === "Home") i = 0;
        else if (ev.key === "End") i = items.length - 1;
        else if (ev.key === "ArrowDown") i = Math.min(items.length - 1, (i < 0 ? -1 : i) + 1);
        else i = Math.max(0, (i < 0 ? 0 : i) - 1);
        items[i].focus();
      } else if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        ev.stopPropagation();
        choose(items[i]);
      } else if (ev.key === "Escape" || ev.key === "Tab") {
        if (ev.key === "Escape") ev.preventDefault();
        ev.stopPropagation();
        openMenu(false);
        face.focus();
      }
    });

    new MutationObserver(rebuild).observe(sel, { childList: true });
    rebuild();
  }

  function boot() {
    styleOnce();
    document.querySelectorAll("select#electionYear").forEach(enhance);
  }

  function placeBar() {
    const side = document.querySelector(".side");
    const bar = document.querySelector(".yearbar");
    if (!side || !bar) return;
    const narrow = window.matchMedia("(max-width: 860px)").matches;
    bar.style.top = narrow ? side.offsetHeight + "px" : "";
  }

  document.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest(".yeardrop, .yeardrop-menu")) return;
    closeAll(null);
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") closeAll(null);
  });
  window.addEventListener("resize", () => {
    placeBar();
    document.querySelectorAll(".yeardrop.open").forEach((wrap) => {
      const face = wrap.querySelector(".yeardrop-face");
      const menu = wrap.querySelector(".yeardrop-menu");
      if (!face || !menu || menu.hidden) return;
      const rect = face.getBoundingClientRect();
      menu.style.left = Math.max(8, rect.left) + "px";
      menu.style.top = (rect.bottom + 6) + "px";
    });
  });
  window.addEventListener("scroll", () => {
    document.querySelectorAll(".yeardrop.open .yeardrop-face").forEach((face) => {
      const menu = document.getElementById(face.getAttribute("aria-controls"));
      if (!menu || menu.hidden) return;
      const rect = face.getBoundingClientRect();
      menu.style.left = Math.max(8, rect.left) + "px";
      menu.style.top = (rect.bottom + 6) + "px";
    });
  }, { passive: true });
  boot();
  placeBar();
  document.addEventListener("DOMContentLoaded", () => { boot(); placeBar(); });
  window.addEventListener("load", placeBar);
})();
