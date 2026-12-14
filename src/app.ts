import { createViewer, type Model, type Viewer } from "./gl.js";
import { MODELS, datacenter, network } from "./models.js";
import { GLOSSARY, PATHS, SHEETS } from "./content.js";
import * as sec from "./security.js";
import { isConfigured, sendContact, validateContact, type SupabaseConfig } from "./contact.js";

declare global {
  interface Window {
    COREATLAS_CONFIG?: { supabaseUrl: string; supabaseKey: string };
  }
}

type Child = Node | string;

/** DOM builder. Text is always inserted as text, never parsed as HTML. */
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...children);
  return el;
}
const button = (label: string, onClick: () => void, cls = "btn"): HTMLButtonElement => {
  const b = h("button", { type: "button", class: cls }, label);
  b.addEventListener("click", onClick);
  return b;
};
const card = (...c: Child[]): HTMLElement => h("div", { class: "card" }, ...c);
const heading = (title: string, sub: string): HTMLElement =>
  h("header", { class: "page-head" }, h("h1", {}, title), h("p", {}, sub));

function load(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}
function save(key: string, value: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be blocked; the page still works */
  }
}

let viewers: Viewer[] = [];

function stage(model: Model, onInfo: (title: string, text: string) => void): [HTMLElement, Viewer | null] {
  const canvas = h("canvas", {
    tabindex: "0",
    "aria-label": `3D model: ${model.name}. Drag or use arrow keys to rotate, plus and minus to zoom.`,
  });
  const box = h("div", { class: "stage" }, canvas);
  // The canvas must be in the document before the first frame is measured.
  const viewer = createViewer(canvas, model, (p) =>
    p ? onInfo(p.name, p.info) : onInfo(model.name, model.summary),
  );
  if (viewer) viewers.push(viewer);
  else box.replaceChildren(h("p", { class: "fallback" }, "3D needs WebGL, which is not available in this browser."));
  return [box, viewer];
}

function home(): Node[] {
  const [box] = stage(MODELS[0]!, () => {});
  const tiles: [string, string, string][] = [
    ["#/studio", "3D Studio", "Rotate, zoom and take apart seven components."],
    ["#/explore", "Explore 3D", "Follow a packet and visit a data center."],
    ["#/lab", "Security Lab", "Password, hash, JWT, encoding and header tools."],
    ["#/learn", "Learn", "Four paths, sixteen short lessons."],
    ["#/glossary", "Glossary", "Key terms in plain language."],
    ["#/sheets", "Cheat sheets", "Git, Linux, HTTP and TypeScript."],
  ];
  return [
    h("section", { class: "hero" },
      h("div", {},
        h("h1", {}, "See inside the machine."),
        h("p", {}, "An interactive 3D atlas of computer hardware, networks and cybersecurity."),
        h("a", { class: "btn primary", href: "#/studio" }, "Open the 3D Studio"),
      ),
      box,
    ),
    h("section", { class: "grid" },
      ...tiles.map(([href, title, text]) => h("a", { class: "card tile", href }, h("h2", {}, title), h("p", {}, text)))),
  ];
}

function studio(): Node[] {
  let current = MODELS[0]!;
  let exploded = false;
  const title = h("h2", {}, current.name);
  const text = h("p", {}, current.summary);
  const parts = h("div", { class: "chips" });
  const info = (t: string, s: string): void => {
    title.textContent = t;
    text.textContent = s;
  };
  const [box, viewer] = stage(current, info);
  const favorite = button("", () => {
    const set = new Set(load("favorites"));
    if (!set.delete(current.id)) set.add(current.id);
    save("favorites", [...set]);
    renderFavorite();
  });
  const renderFavorite = (): void => {
    const on = load("favorites").includes(current.id);
    favorite.textContent = on ? "★ Favorite" : "☆ Favorite";
    favorite.setAttribute("aria-pressed", String(on));
  };
  const explodeButton = button("Exploded view", () => {
    exploded = !exploded;
    explodeButton.setAttribute("aria-pressed", String(exploded));
    viewer?.setExploded(exploded);
  });
  explodeButton.setAttribute("aria-pressed", "false");
  const tabs = MODELS.map((m) => button(m.name, () => show(m), "chip"));
  function show(model: Model): void {
    current = model;
    exploded = false;
    explodeButton.setAttribute("aria-pressed", "false");
    viewer?.setModel(model);
    info(model.name, model.summary);
    tabs.forEach((t, i) => t.setAttribute("aria-pressed", String(MODELS[i] === model)));
    parts.replaceChildren(
      ...model.parts.map((p) =>
        button(p.name, () => {
          viewer?.select(p.name);
          info(p.name, p.info);
        }, "chip"),
      ),
    );
    renderFavorite();
  }
  show(current);
  const tools = h("div", { class: "toolbar" },
    explodeButton,
    button("Reset view", () => {
      viewer?.reset();
      info(current.name, current.summary);
    }),
    button("Screenshot", () => {
      if (viewer) h("a", { href: viewer.screenshot(), download: `${current.id}.png` }).click();
    }),
    button("Fullscreen", () => void box.requestFullscreen?.()),
    favorite,
  );
  return [
    heading("3D Studio", "Drag to rotate, scroll to zoom, click a part to learn about it."),
    h("div", { class: "chips" }, ...tabs),
    h("div", { class: "split" }, h("div", {}, box, tools), card(title, text, h("h3", {}, "Parts"), parts)),
  ];
}

function explore(): Node[] {
  return [
    heading("Explore 3D", "Click any object to see what it does."),
    ...[network, datacenter].map((model) => {
      const title = h("h2", {}, model.name);
      const text = h("p", {}, model.summary);
      const [box] = stage(model, (t, s) => {
        title.textContent = t;
        text.textContent = s;
      });
      return h("section", { class: "block" }, card(title, text), box);
    }),
  ];
}

function field(label: string, control: HTMLElement): HTMLElement {
  return h("label", { class: "field" }, h("span", {}, label), control);
}

function lab(): Node[] {
  const output = (): HTMLElement => h("pre", { class: "out", "aria-live": "polite" });

  const pw = h("input", { type: "password", autocomplete: "off" });
  const pwOut = output();
  const rate = (): void => {
    const s = sec.passwordStrength(pw.value);
    pwOut.textContent = pw.value ? `${s.label} · about ${s.bits} bits\n${s.tips.join("\n")}` : "";
  };
  pw.addEventListener("input", rate);

  const source = h("textarea", { rows: "3" });
  const secret = h("input", { type: "text", autocomplete: "off", placeholder: "optional" });
  const algorithm = h("select", {}, ...["SHA-256", "SHA-384", "SHA-512"].map((a) => h("option", {}, a)));
  const hashOut = output();

  const jwt = h("textarea", { rows: "3", spellcheck: "false" });
  const jwtOut = output();

  const code = h("textarea", { rows: "3" });
  const codeOut = output();
  const convert = (fn: (v: string) => string) => (): void => {
    try {
      codeOut.textContent = fn(code.value);
    } catch {
      codeOut.textContent = "This input cannot be decoded.";
    }
  };

  const headers = h("textarea", { rows: "6", placeholder: "Paste response headers, one per line" });
  const headerOut = h("ul", { class: "checks" });

  return [
    heading("Security Lab", "Everything here runs in your browser. Nothing you type is uploaded."),
    h("div", { class: "grid two" },
      card(h("h2", {}, "Password strength"), field("Password", pw),
        h("div", { class: "toolbar" },
          button("Show / hide", () => (pw.type = pw.type === "password" ? "text" : "password")),
          button("Generate", () => {
            pw.value = sec.generatePassword(20);
            pw.type = "text";
            rate();
          })),
        pwOut),
      card(h("h2", {}, "Hash and HMAC"), field("Text", source), field("HMAC key", secret), field("Algorithm", algorithm),
        button("Calculate", () => {
          void sec.digest(algorithm.value as sec.HashName, source.value, secret.value).then((v) => (hashOut.textContent = v));
        }), hashOut),
      card(h("h2", {}, "JWT decoder"), field("Token", jwt),
        button("Decode", () => {
          try {
            const d = sec.decodeJwt(jwt.value);
            const state = d.expired === null ? "no expiry" : d.expired ? "EXPIRED" : "not expired";
            jwtOut.textContent = `${JSON.stringify({ header: d.header, payload: d.payload }, null, 2)}\n${state} · signature NOT verified`;
          } catch {
            jwtOut.textContent = "This is not a valid JWT.";
          }
        }), jwtOut),
      card(h("h2", {}, "Base64 and URL"), field("Input", code),
        h("div", { class: "toolbar" },
          button("Base64 encode", convert(sec.toBase64)),
          button("Base64 decode", convert(sec.fromBase64)),
          button("URL encode", convert(encodeURIComponent)),
          button("URL decode", convert(decodeURIComponent))),
        codeOut),
      card(h("h2", {}, "HTTP header audit"), field("Headers", headers),
        button("Audit", () => {
          headerOut.replaceChildren(
            ...sec.auditHeaders(headers.value).map((c) =>
              h("li", { class: c.ok ? "ok" : "bad" }, `${c.ok ? "✓" : "✗"} ${c.name}${c.ok ? "" : ": " + c.advice}`)),
          );
        }), headerOut),
    ),
  ];
}

function learn(): Node[] {
  const done = new Set(load("progress"));
  const bar = h("progress", { max: "16", value: String(done.size), "aria-label": "Lessons completed" });
  return [
    heading("Learn", "Your progress is saved on this device."),
    bar,
    ...PATHS.map((p) =>
      h("section", { class: "block" }, h("h2", {}, p.title),
        h("div", { class: "grid two" },
          ...p.lessons.map((lesson) => {
            const check = h("input", { type: "checkbox" });
            check.checked = done.has(lesson.id);
            check.addEventListener("change", () => {
              if (check.checked) done.add(lesson.id);
              else done.delete(lesson.id);
              save("progress", [...done]);
              bar.value = done.size;
            });
            return card(h("h3", {}, lesson.title), h("p", {}, lesson.body), h("label", { class: "done" }, check, " Completed"));
          })))),
  ];
}

function glossary(): Node[] {
  const search = h("input", { type: "search", placeholder: "Search terms", "aria-label": "Search terms" });
  const list = h("div", { class: "grid" });
  const render = (): void => {
    const q = search.value.toLowerCase();
    const hits = GLOSSARY.filter(([t, d]) => `${t} ${d}`.toLowerCase().includes(q));
    list.replaceChildren(...(hits.length ? hits.map(([t, d]) => card(h("h3", {}, t), h("p", {}, d))) : [h("p", {}, "No matches.")]));
  };
  search.addEventListener("input", render);
  render();
  return [heading("Glossary", "Key terms in plain language."), search, list];
}

function sheets(): Node[] {
  return [
    heading("Cheat sheets", "Quick reference."),
    h("div", { class: "grid two" },
      ...SHEETS.map(([title, rows]) =>
        card(h("h2", {}, title),
          h("table", {}, h("tbody", {}, ...rows.map(([c, d]) => h("tr", {}, h("th", { scope: "row" }, h("code", {}, c)), h("td", {}, d)))))))),
  ];
}

function about(): Node[] {
  return [
    heading("About", "CoreAtlas explains technology by letting you handle it."),
    card(h("p", {}, "All 3D models are generated in code. There are no photos, model files, audio or trackers."),
      h("h2", {}, "Security policy"),
      h("p", {}, "If you find a vulnerability, please report it through the contact page and allow time for a fix before sharing details.")),
  ];
}

function contact(): Node[] {
  const config: SupabaseConfig = {
    url: window.COREATLAS_CONFIG?.supabaseUrl ?? "",
    key: window.COREATLAS_CONFIG?.supabaseKey ?? "",
  };
  const name = h("input", { type: "text", autocomplete: "name", maxlength: "80", required: "" });
  const email = h("input", { type: "email", autocomplete: "email", maxlength: "160", required: "" });
  const message = h("textarea", { rows: "6", maxlength: "2000", required: "" });
  const trap = h("input", { type: "text", tabindex: "-1", autocomplete: "off", class: "trap", "aria-hidden": "true" });
  const status = h("p", { role: "status" });
  const send = h("button", { type: "submit", class: "btn primary" }, "Send");
  const form = h("form", { class: "card narrow", novalidate: "" },
    field("Name", name), field("Email", email), field("Message", message), trap, send, status);
  const opened = Date.now();
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = { name: name.value, email: email.value, message: message.value };
    const problem = validateContact(data);
    if (problem) return void (status.textContent = problem);
    if (trap.value || Date.now() - opened < 3000) return void (status.textContent = "Please wait a moment and try again.");
    if (!isConfigured(config)) return void (status.textContent = "The contact form is not set up yet.");
    send.disabled = true;
    status.textContent = "Sending…";
    void sendContact(config, data)
      .catch(() => false)
      .then((ok) => {
        send.disabled = false;
        status.textContent = ok ? "Thank you. Your message was sent." : "Could not send. Please try again later.";
        if (ok) form.reset();
      });
  });
  return [heading("Contact", "Questions, corrections or security reports."), form];
}

const ROUTES: Record<string, [string, () => Node[]]> = {
  "": ["Home", home],
  studio: ["3D Studio", studio],
  explore: ["Explore 3D", explore],
  lab: ["Security Lab", lab],
  learn: ["Learn", learn],
  glossary: ["Glossary", glossary],
  sheets: ["Cheat sheets", sheets],
  about: ["About", about],
  contact: ["Contact", contact],
};

const main = document.querySelector("main")!;
const nav = document.querySelector("nav")!;
nav.append(...Object.entries(ROUTES).map(([key, [label]]) => h("a", { href: `#/${key}` }, label)));

function route(): void {
  const key = location.hash.replace(/^#\/?/, "");
  const [label, render] = Object.hasOwn(ROUTES, key) ? ROUTES[key]! : ROUTES[""]!;
  viewers.forEach((v) => v.destroy());
  viewers = [];
  main.replaceChildren(...render());
  document.title = `${label} · CoreAtlas`;
  nav.querySelectorAll("a").forEach((a) => {
    if (a.getAttribute("href") === `#/${Object.hasOwn(ROUTES, key) ? key : ""}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();
