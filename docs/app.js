"use strict";

const $ = id => document.getElementById(id);

const BASE_URL =
  "https://raw.githubusercontent.com/badbadtrip/shadowrocket-rules/main/rules/geosite/";

const PAGE_SIZE = 50;
const POLICIES = ["PROXY", "DIRECT", "REJECT"];

const GROUPS = {
  ai: /openai|anthropic|gemini|deepmind|perplexity|huggingface|mistral|deepseek|copilot|claude|category-ai|cursor|xai/i,
  google: /google|youtube|android|firebase|chromium|doubleclick/i,
  streaming: /netflix|youtube|spotify|twitch|disney|hulu|hbo|primevideo|bilibili|category-media|applemusic|soundcloud/i,
  social: /telegram|discord|twitter|^x$|facebook|instagram|whatsapp|reddit|tiktok|linkedin|pinterest|snapchat|signal|category-social/i,
  development: /github|gitlab|docker|npm|pypi|jetbrains|stackoverflow|cloudflare|hashicorp|microsoft|category-dev|bitbucket/i,
  ads: /ads|advertis|adguard|adblock|doubleclick|tracking/i,
  gaming: /steam|epicgames|xbox|playstation|nintendo|riot|blizzard|category-games|ubisoft|roblox/i,
  finance: /paypal|stripe|binance|coinbase|bank|finance|crypto|visa|mastercard/i,
  shopping: /amazon|alibaba|aliexpress|ebay|shopify|shopping|taobao|temu/i,
  privacy: /proton|signal|privacy|torproject|vpn|mullvad|tutanota/i
};

const NAVIGATION = [
  ["all", "\u25A6"],
  ["favorites", "\u2605"],
  ["selectedOnly", "\u2713"],
  ["ai", "\u2727"],
  ["google", "G"],
  ["streaming", "\u25B6"],
  ["social", "\u25CE"],
  ["development", "\u2328"],
  ["ads", "\u26E8"],
  ["gaming", "\u25C7"],
  ["finance", "$"],
  ["shopping", "\u25A3"],
  ["privacy", "\u25C9"]
];

const PRESETS = [
  {
    title: "aiPreset",
    names: ["openai", "anthropic", "google-gemini", "perplexity", "deepseek"]
  },
  {
    title: "googlePreset",
    names: ["google", "youtube", "google-play", "google-gemini"]
  },
  {
    title: "streamingPreset",
    names: ["youtube", "spotify", "netflix", "twitch", "disney"]
  },
  {
    title: "socialPreset",
    names: ["telegram", "discord", "twitter", "instagram", "reddit"]
  }
];

const ALIASES = {
  openai: ["openai", "chatgpt"],
  anthropic: ["anthropic", "claude"],
  "google-gemini": ["googlegemini", "gemini"],
  "google-deepmind": ["googledeepmind", "deepmind", "google"],
  "google-play": ["googleplay"],
  "google-scholar": ["googlescholar"],
  twitter: ["x", "twitter"],
  mistral: ["mistralai", "mistral"],
  "apple-music": ["applemusic"],
  disney: ["disneyplus", "disney"],
  epicgames: ["epicgames", "epic-games"],
  stackoverflow: ["stackoverflow", "stack-overflow"],
  hashicorp: ["hashicorp"],
  "category-ai-!cn": ["openai", "chatgpt"]
};

const BRAND_COLORS = {
  openai: "#aab5b1",
  anthropic: "#d97757",
  claude: "#d97757",
  google: "#4285f4",
  googlegemini: "#8e75ff",
  gemini: "#8e75ff",
  youtube: "#ff3333",
  spotify: "#1ed760",
  telegram: "#26a5e4",
  discord: "#5865f2",
  netflix: "#e50914",
  reddit: "#ff4500",
  github: "#aab4c8",
  gitlab: "#fc6d26",
  docker: "#2496ed",
  cloudflare: "#f38020",
  twitch: "#9146ff",
  whatsapp: "#25d366",
  instagram: "#e4405f",
  facebook: "#1877f2",
  paypal: "#0070ba",
  stripe: "#635bff",
  steam: "#66a9dc",
  binance: "#f0b90b",
  proton: "#8b65ff",
  deepseek: "#4d6bfe",
  adguard: "#68bc71",
  npm: "#cb3837",
  pypi: "#3775a9",
  linkedin: "#0a66c2",
  signal: "#3a76f0"
};

function readJSON(key, fallback) {
  try {
    return JSON.parse(getPreference(key, JSON.stringify(fallback)));
  } catch {
    return fallback;
  }
}

let catalog = [];
let catalogMap = new Map();
let icons = {};
let iconKeys = [];
let normalizedIcons = new Map();
let metadata = null;
let group = "all";
let page = 1;
let previewName = "";
let previewText = "";
let previewRequest = 0;
let dragName = null;
let toastTimer;

const previewCache = new Map();

const storedFavorites = readJSON("rules-hub-favorites", []);
const favorites = new Set(
  Array.isArray(storedFavorites) ? storedFavorites : []
);

const storedSelection = readJSON("rules-hub-selection-v3", []);
let selected = Array.isArray(storedSelection)
  ? storedSelection.filter(x =>
      x && typeof x.name === "string" && POLICIES.includes(x.policy))
  : [];

selected = selected.filter((x, i, arr) =>
  arr.findIndex(y => y.name === x.name) === i
);

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function button(symbol, title, handler, extra = "") {
  const el = element("button", "icon-button " + extra, symbol);
  el.type = "button";
  el.title = title;
  el.setAttribute("aria-label", title);
  el.addEventListener("click", handler);
  return el;
}

function formatNumber(value) {
  return Number(value).toLocaleString(language === "ru" ? "ru-RU" : "en-US");
}

function save() {
  setPreference("rules-hub-selection-v3", JSON.stringify(selected));
  setPreference("rules-hub-favorites", JSON.stringify([...favorites]));
}

function notify(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").classList.add("visible");
  toastTimer = setTimeout(() => {
    $("toast").classList.remove("visible");
  }, 2400);
}

function ruleURL(name) {
  return BASE_URL + encodeURIComponent(name) + ".list";
}

function normalize(name) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function prepareIcons() {
  iconKeys = Object.keys(icons).sort((a, b) => b.length - a.length);
  normalizedIcons = new Map();

  for (const key of iconKeys) {
    const normalized = normalize(key);

    if (!normalizedIcons.has(normalized)) {
      normalizedIcons.set(normalized, key);
    } else if (normalizedIcons.get(normalized) !== key) {
      normalizedIcons.set(normalized, null);
    }
  }
}

function resolveIcon(name) {
  name = name.toLowerCase();

  function lookup(candidate) {
    if (Object.hasOwn(icons, candidate)) return candidate;
    return normalizedIcons.get(normalize(candidate)) || null;
  }

  const candidates = [
    name,
    ...(ALIASES[name] || [])
  ];

  for (const candidate of candidates) {
    const key = lookup(candidate);
    if (key) return { key, ...icons[key] };
  }

  for (const parent of Object.keys(ALIASES)
      .sort((a, b) => b.length - a.length)) {
    if (!name.startsWith(parent + "-") &&
        !name.startsWith(parent + "@")) continue;

    for (const candidate of [parent, ...ALIASES[parent]]) {
      const key = lookup(candidate);
      if (key) return { key, ...icons[key] };
    }
  }

  for (const key of iconKeys) {
    if (name.startsWith(key + "-") ||
        name.startsWith(key + "@")) {
      return { key, ...icons[key] };
    }
  }

  return null;
}

function globe() {
  const wrap = element("span");
  wrap.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.5">
      <circle cx="12" cy="12" r="9"/>
      <ellipse cx="12" cy="12" rx="4" ry="9"/>
      <path d="M3 12h18M5 7h14M5 17h14"/>
    </svg>`;
  return wrap.firstElementChild;
}

function brandIcon(name) {
  const wrap = element("span", "brand-icon");
  wrap.setAttribute("aria-hidden", "true");

  const icon = resolveIcon(name);

  if (!icon) {
    wrap.append(globe());
    return wrap;
  }

  const image = element("img");
  image.src = "./" + icon.path;
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";

  image.addEventListener("error", () => {
    wrap.replaceChildren(globe());
  });

  if (icon.type === "color") {
    wrap.append(image);
  } else {
    const mask = element("span", "brand-mask");
    const path = `url("./${icon.path}")`;

    mask.style.maskImage = path;
    mask.style.webkitMaskImage = path;
    mask.style.color = BRAND_COLORS[icon.key] || "var(--text)";

    wrap.append(mask);
  }

  return wrap;
}

function isSelected(name) {
  return selected.some(x => x.name === name);
}

function addNames(names) {
  const existing = new Set(selected.map(x => x.name));
  const policy = $("defaultPolicy").value;

  for (const name of names) {
    if (catalogMap.has(name) && !existing.has(name)) {
      selected.push({ name, policy });
      existing.add(name);
    }
  }

  save();
  renderAll();
}

function removeNames(names) {
  const remove = new Set(names);
  selected = selected.filter(x => !remove.has(x.name));
  save();
  renderAll();
}

function matchesGroup(item, key) {
  if (key === "all") return true;
  if (key === "favorites") return favorites.has(item.name);
  if (key === "selectedOnly") return isSelected(item.name);
  return GROUPS[key]?.test(item.name) || false;
}

function filteredCatalog() {
  const query = $("search").value.trim().toLowerCase();

  const result = catalog.filter(item =>
    matchesGroup(item, group) &&
    item.name.toLowerCase().includes(query)
  );

  if ($("sort").value === "count") {
    result.sort((a, b) =>
      b.count - a.count || a.name.localeCompare(b.name)
    );
  } else {
    result.sort((a, b) => a.name.localeCompare(b.name));
  }

  return result;
}

function renderNavigation() {
  for (const id of ["navigation", "mobileNav"]) {
    const target = $(id);
    target.replaceChildren();

    for (const [key, symbol] of NAVIGATION) {
      const nav = element("button",
        "nav-item" + (group === key ? " active" : ""));

      nav.append(
        element("span", "", symbol),
        element("span", "", t(key)),
        element("span", "nav-count",
          formatNumber(catalog.filter(x => matchesGroup(x, key)).length))
      );

      nav.addEventListener("click", () => {
        group = key;
        page = 1;
        renderAll();
      });

      target.append(nav);
    }
  }
}

function renderPresets() {
  $("presets").replaceChildren();

  for (const preset of PRESETS) {
    const names = preset.names.filter(name => catalogMap.has(name));
    if (!names.length) continue;

    const card = element("button", "preset");
    const stack = element("div", "brand-stack");

    names.forEach(name => stack.append(brandIcon(name)));

    card.append(
      stack,
      element("strong", "", t(preset.title)),
      element("small", "", names.join(" / "))
    );

    card.addEventListener("click", () => {
      addNames(names);
      notify(t("presetAdded"));
    });

    $("presets").append(card);
  }
}

function renderList() {
  const result = filteredCatalog();
  const pages = Math.max(1, Math.ceil(result.length / PAGE_SIZE));

  page = Math.min(Math.max(page, 1), pages);

  const target = $("list");
  target.replaceChildren();

  const visible = result.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  if (!visible.length) {
    target.append(element("div", "empty-state", t("noResults")));
  }

  for (const item of visible) {
    const active = isSelected(item.name);

    const row = element("div",
      "rule-row" + (active ? " is-selected" : ""));

    const name = element("div", "rule-name");
    const label = element("label");
    const checkbox = element("input");

    checkbox.type = "checkbox";
    checkbox.checked = active;

    checkbox.addEventListener("change", () => {
      checkbox.checked
        ? addNames([item.name])
        : removeNames([item.name]);
    });

    label.append(
      checkbox,
      element("span", "", item.name)
    );

    name.append(brandIcon(item.name), label);

    const count = element("span", "rule-count",
      formatNumber(item.count));

    const actions = element("div", "rule-actions");

    actions.append(
      button(
        favorites.has(item.name) ? "\u2605" : "\u2606",
        t("favorite"),
        () => {
          favorites.has(item.name)
            ? favorites.delete(item.name)
            : favorites.add(item.name);
          save();
          renderAll();
        },
        favorites.has(item.name) ? "is-favorite" : ""
      ),
      button("\u2630", t("preview"), () => openPreview(item.name)),
      button("\u2197", t("copyUrl"), () => copy(ruleURL(item.name)))
    );

    row.append(name, count, actions);
    target.append(row);
  }

  $("pageInfo").textContent =
    `${page} / ${pages} - ${formatNumber(result.length)} ${t("results")}`;

  $("prev").disabled = page <= 1;
  $("next").disabled = page >= pages;
  $("selectFiltered").disabled = !result.length;
  $("deselectFiltered").disabled = !result.some(x => isSelected(x.name));
}

function moveSelected(name, direction) {
  const index = selected.findIndex(x => x.name === name);
  const target = index + direction;

  if (index < 0 || target < 0 || target >= selected.length) return;

  [selected[index], selected[target]] =
    [selected[target], selected[index]];

  save();
  renderSelection();
}

function reorder(source, destination) {
  const from = selected.findIndex(x => x.name === source);
  const to = selected.findIndex(x => x.name === destination);

  if (from < 0 || to < 0 || from === to) return;

  const [item] = selected.splice(from, 1);
  selected.splice(to, 0, item);

  save();
  renderSelection();
}

function renderSelection() {
  const target = $("selectedList");
  const previousScroll = target.scrollTop;

  target.replaceChildren();

  if (!selected.length) {
    target.append(element("div", "empty-state", t("noSelection")));
  }

  selected.forEach((item, index) => {
    const row = element("div", "selected-row");
    const title = element("div", "selected-title");
    const handle = element("span", "drag-handle", "\u283F");

    handle.draggable = true;

    handle.addEventListener("dragstart", event => {
      dragName = item.name;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", item.name);
      row.classList.add("dragging");
    });

    handle.addEventListener("dragend", () => {
      dragName = null;
      document.querySelectorAll(".dragging,.drag-over").forEach(el =>
        el.classList.remove("dragging", "drag-over")
      );
    });

    row.addEventListener("dragover", event => {
      if (!dragName) return;
      event.preventDefault();
      row.classList.add("drag-over");
    });

    row.addEventListener("dragleave", () => {
      row.classList.remove("drag-over");
    });

    row.addEventListener("drop", event => {
      event.preventDefault();
      if (dragName) reorder(dragName, item.name);
      dragName = null;
    });

    title.append(
      brandIcon(item.name),
      element("strong", "", item.name),
      handle
    );

    const controls = element("div", "selected-controls");
    const policy = element("select", "policy-" + item.policy);

    policy.setAttribute("aria-label", item.name + " policy");

    for (const value of POLICIES) {
      const option = element("option", "", value);
      option.value = value;
      policy.append(option);
    }

    policy.value = item.policy;

    policy.addEventListener("change", () => {
      item.policy = policy.value;
      policy.className = "policy-" + item.policy;
      save();
    });

    const actions = element("div", "selected-actions");

    const up = button("\u2191", t("moveUp"),
      () => moveSelected(item.name, -1));

    const down = button("\u2193", t("moveDown"),
      () => moveSelected(item.name, 1));

    up.disabled = index === 0;
    down.disabled = index === selected.length - 1;

    actions.append(
      up,
      down,
      button("\u00D7", t("remove"),
        () => removeNames([item.name]))
    );

    controls.append(policy, actions);
    row.append(title, controls);
    target.append(row);
  });

  target.scrollTop = previousScroll;

  $("selectedCount").textContent = formatNumber(selected.length);
  $("mobileSelection").textContent =
    `${t("selected")} (${selected.length})`;

  for (const id of [
    "clear", "copyRules", "copyUrls", "download", "previewExport"
  ]) {
    $(id).disabled = !selected.length;
  }
}

function renderSync() {
  const panel = $("syncPanel");
  panel.replaceChildren();

  if (!metadata || !metadata.updated_at) {
    panel.textContent = t("noSync");
    $("mobileSync").textContent = t("noSync");
    return;
  }

  const date = new Date(metadata.updated_at);
  const formatted = date.toLocaleString(
    language === "ru" ? "ru-RU" : "en-GB"
  );

  panel.append(
    element("strong", "", t("lastSync")),
    element("div", "", formatted),
    element("div", "", "V2Fly / " +
      String(metadata.upstream_commit || "").slice(0, 8))
  );

  $("mobileSync").textContent =
    `${t("lastSync")}: ${formatted}`;
}

function renderStats() {
  $("total").textContent = formatNumber(catalog.length);
  $("domains").textContent = formatNumber(
    catalog.reduce((sum, item) => sum + item.count, 0)
  );
  $("iconCount").textContent = formatNumber(Object.keys(icons).length);
}

function renderAll() {
  renderStats();
  renderNavigation();
  renderList();
  renderSelection();
}

function exportRules() {
  return selected.map(item =>
    `RULE-SET,${ruleURL(item.name)},${item.policy}`
  ).join("\n");
}

function exportUrls() {
  return selected.map(item => ruleURL(item.name)).join("\n");
}

async function copy(text) {
  if (!text) {
    notify(t("nothingSelected"));
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    notify(t("copied"));
  } catch {
    const area = element("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";

    const parent = document.querySelector("dialog[open]") || document.body;
    parent.append(area);
    area.select();

    let success = false;

    try {
      success = document.execCommand("copy");
    } catch {}

    area.remove();

    if (success) {
      notify(t("copied"));
    } else {
      $("preview").close();
      $("exportText").value = text;
      if (!$("exportDialog").open) $("exportDialog").showModal();
      notify(t("manualCopy"));
    }
  }
}

function downloadText(text, filename) {
  if (!text) return;

  const blob = new Blob([text + "\n"], {
    type: "text/plain;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = element("a");

  link.href = url;
  link.download = filename;

  document.body.append(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function openPreview(name) {
  const request = ++previewRequest;

  previewName = name;
  previewText = "";

  $("previewTitle").textContent = name;
  $("previewInfo").textContent =
    formatNumber(catalogMap.get(name)?.count || 0) + " " + t("rules");

  $("previewSearch").value = "";
  $("previewContent").textContent = t("loading");

  if (!$("preview").open) $("preview").showModal();

  try {
    if (!previewCache.has(name)) {
      const response = await fetch(ruleURL(name));
      if (!response.ok) throw new Error("HTTP " + response.status);
      previewCache.set(name, await response.text());
    }

    if (request !== previewRequest) return;

    previewText = previewCache.get(name);
    renderPreview();
  } catch {
    if (request === previewRequest) {
      $("previewContent").textContent = t("unavailable");
    }
  }
}

function renderPreview() {
  const query = $("previewSearch").value.toLowerCase();

  $("previewContent").textContent = query
    ? previewText.split(/\r?\n/).filter(line =>
        line.toLowerCase().includes(query)).join("\n")
    : previewText;
}

const mediaTheme = matchMedia("(prefers-color-scheme: dark)");

function applyTheme() {
  const preference = $("themeSelect").value;

  const theme = preference === "system"
    ? (mediaTheme.matches ? "dark" : "light")
    : preference;

  document.documentElement.dataset.theme = theme;

  document.querySelector('meta[name="theme-color"]').content =
    theme === "dark" ? "#0b0e14" : "#f3f5f9";

  setPreference("rules-hub-theme", preference);
}

function bindEvents() {
  $("search").addEventListener("input", () => {
    page = 1;
    renderList();
  });

  $("sort").addEventListener("change", () => {
    page = 1;
    renderList();
  });

  $("prev").onclick = () => {
    page--;
    renderList();
  };

  $("next").onclick = () => {
    page++;
    renderList();
  };

  $("selectFiltered").onclick = () => {
    const names = filteredCatalog()
      .map(x => x.name)
      .filter(name => !isSelected(name));

    if (names.length > 100 &&
        !confirm(t("confirmBulk", { count: names.length }))) return;

    addNames(names);
  };

  $("deselectFiltered").onclick = () =>
    removeNames(filteredCatalog().map(x => x.name));

  $("clear").onclick = () => {
    selected = [];
    save();
    renderAll();
  };

  $("copyRules").onclick = () => copy(exportRules());
  $("copyUrls").onclick = () => copy(exportUrls());

  $("download").onclick = () =>
    downloadText(exportRules(), "shadowrocket-rules.txt");

  $("previewExport").onclick = () => {
    $("exportText").value = exportRules();
    $("exportDialog").showModal();
  };

  $("exportCopy").onclick = () => copy($("exportText").value);

  $("exportDownload").onclick = () =>
    downloadText($("exportText").value, "shadowrocket-rules.txt");

  $("closeExport").onclick = () => $("exportDialog").close();
  $("closePreview").onclick = () => $("preview").close();

  $("copyPreview").onclick = () => copy(ruleURL(previewName));
  $("previewSearch").oninput = renderPreview;

  $("mobileSelection").onclick = () =>
    $("selection").classList.add("open");

  $("closeSelection").onclick = () =>
    $("selection").classList.remove("open");

  $("languageSelect").onchange = () => {
    setLanguage($("languageSelect").value);
    renderAll();
    renderPresets();
    renderSync();
    $("status").textContent = t(catalog.length ? "loaded" : "unavailable");
  };

  $("themeSelect").onchange = applyTheme;
  mediaTheme.addEventListener("change", applyTheme);

  $("defaultPolicy").onchange = () =>
    setPreference("rules-hub-default-policy", $("defaultPolicy").value);

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k") {
      event.preventDefault();
      $("search").focus();
      $("search").select();
    }

    if (event.key === "Escape") {
      $("selection").classList.remove("open");
    }
  });
}

async function fetchJSON(path) {
  const response = await fetch(path, { cache: "no-cache" });

  if (!response.ok) {
    throw new Error(path + ": HTTP " + response.status);
  }

  return response.json();
}

async function init() {
  $("languageSelect").value = language;

  const theme = getPreference("rules-hub-theme", "dark");

  $("themeSelect").value =
    ["system", "dark", "light"].includes(theme) ? theme : "dark";

  const policy = getPreference("rules-hub-default-policy", "PROXY");

  $("defaultPolicy").value =
    POLICIES.includes(policy) ? policy : "PROXY";

  translatePage();
  applyTheme();
  bindEvents();

  $("status").textContent = t("loading");

  try {
    const [data, iconData, syncData] = await Promise.all([
      fetchJSON("./catalog.json"),
      fetchJSON("./icons.json").catch(() => ({})),
      fetchJSON("./metadata.json").catch(() => null)
    ]);

    if (!Array.isArray(data)) throw new Error("Invalid catalog");

    catalog = data.filter(item =>
      typeof item.name === "string" &&
      Number.isFinite(item.count)
    );

    catalogMap = new Map(catalog.map(item => [item.name, item]));

    icons = iconData || {};
    metadata = syncData;

    prepareIcons();

    selected = selected.filter(item => catalogMap.has(item.name));

    save();
    renderAll();
    renderPresets();
    renderSync();

    $("status").textContent = t("loaded");

  } catch (error) {
    console.error(error);

    $("status").textContent = t("unavailable");

    $("list").replaceChildren(
      element("div", "empty-state", t("unavailable"))
    );
  }
}

init();
