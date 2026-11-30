"use strict";

const TRANSLATIONS = {
  en: {
    workspace: "WORKSPACE",
    workspaceRules: "Workspace / Rules",
    library: "Rule library",
    description: "Build your own routing configuration.",
    categories: "Categories",
    domains: "Rule entries",
    selected: "Selected",
    logos: "Brand logos",
    presets: "Quick presets",
    catalog: "Browse categories",
    search: "Search categories...",
    searchDomains: "Search domains...",
    sortName: "Name A-Z",
    sortCount: "Most rules",
    selectFiltered: "Select all filtered",
    deselectFiltered: "Deselect filtered",
    category: "Category",
    rules: "Rules",
    actions: "Actions",
    previous: "Previous",
    next: "Next",
    configuration: "Configuration",
    configurationDescription: "Build your rule set",
    clear: "Clear all",
    copyRules: "Copy RULE-SET",
    previewExport: "Preview export",
    copyUrls: "Copy subscription URLs",
    copyUrl: "Copy subscription URL",
    download: "Export rules.txt",
    orderWarning: "Rule order matters. Add entries before FINAL.",
    close: "Close",
    system: "System",
    dark: "Dark",
    light: "Light",
    all: "All rules",
    favorites: "Favorites",
    selectedOnly: "Selected only",
    ai: "Artificial intelligence",
    google: "Google",
    streaming: "Streaming",
    social: "Social networks",
    development: "Development",
    ads: "Ad blocking",
    gaming: "Gaming",
    finance: "Finance",
    shopping: "Shopping",
    privacy: "Privacy",
    aiPreset: "AI Essentials",
    googlePreset: "Google Suite",
    streamingPreset: "Streaming",
    socialPreset: "Social networks",
    noResults: "No matching categories",
    noSelection: "No rules selected yet",
    copied: "Copied to clipboard",
    nothingSelected: "Nothing selected",
    presetAdded: "Preset added",
    loading: "Loading...",
    loaded: "Catalog loaded",
    unavailable: "Catalog unavailable",
    lastSync: "Last synchronization",
    noSync: "Synchronization data unavailable",
    favorite: "Toggle favorite",
    preview: "Preview rules",
    remove: "Remove",
    moveUp: "Move up",
    moveDown: "Move down",
    results: "results",
    confirmBulk: "Add {count} categories?",
    manualCopy: "Copy the text manually"
  },

  ru: {
    workspace: "РАБОЧАЯ ОБЛАСТЬ",
    workspaceRules: "Рабочая область / Правила",
    library: "Библиотека правил",
    description: "Создайте свою конфигурацию маршрутизации.",
    categories: "Категории",
    domains: "Записи правил",
    selected: "Выбрано",
    logos: "Логотипы",
    presets: "Быстрые пресеты",
    catalog: "Каталог категорий",
    search: "Поиск категорий...",
    searchDomains: "Поиск доменов...",
    sortName: "По имени",
    sortCount: "По количеству",
    selectFiltered: "Выбрать по фильтру",
    deselectFiltered: "Снять выбор по фильтру",
    category: "Категория",
    rules: "Правила",
    actions: "Действия",
    previous: "Назад",
    next: "Далее",
    configuration: "Конфигурация",
    configurationDescription: "Создайте набор правил",
    clear: "Очистить",
    copyRules: "Копировать RULE-SET",
    previewExport: "Предпросмотр экспорта",
    copyUrls: "Копировать ссылки",
    copyUrl: "Копировать ссылку",
    download: "Скачать rules.txt",
    orderWarning: "Порядок правил важен. Добавляйте их перед FINAL.",
    close: "Закрыть",
    system: "Системная",
    dark: "Тёмная",
    light: "Светлая",
    all: "Все правила",
    favorites: "Избранное",
    selectedOnly: "Только выбранные",
    ai: "Искусственный интеллект",
    google: "Google",
    streaming: "Стриминг",
    social: "Социальные сети",
    development: "Разработка",
    ads: "Блокировка рекламы",
    gaming: "Игры",
    finance: "Финансы",
    shopping: "Покупки",
    privacy: "Приватность",
    aiPreset: "Основные ИИ-сервисы",
    googlePreset: "Сервисы Google",
    streamingPreset: "Стриминг",
    socialPreset: "Социальные сети",
    noResults: "Категории не найдены",
    noSelection: "Правила ещё не выбраны",
    copied: "Скопировано",
    nothingSelected: "Ничего не выбрано",
    presetAdded: "Пресет добавлен",
    loading: "Загрузка...",
    loaded: "Каталог загружен",
    unavailable: "Каталог недоступен",
    lastSync: "Последняя синхронизация",
    noSync: "Нет данных о синхронизации",
    favorite: "Добавить или убрать из избранного",
    preview: "Просмотр правил",
    remove: "Удалить",
    moveUp: "Переместить вверх",
    moveDown: "Переместить вниз",
    results: "результатов",
    confirmBulk: "Добавить {count} категорий?",
    manualCopy: "Скопируйте текст вручную"
  }
};

function getPreference(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function setPreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

let language = getPreference("rules-hub-language", "en");

if (!TRANSLATIONS[language]) language = "en";

function t(key, params = {}) {
  let value = TRANSLATIONS[language][key]
    || TRANSLATIONS.en[key]
    || key;

  for (const [name, replacement] of Object.entries(params)) {
    value = value.replace("{" + name + "}", replacement);
  }

  return value;
}

function translatePage() {
  document.documentElement.lang = language;

  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });

  document.querySelectorAll("[data-placeholder]").forEach(el => {
    el.placeholder = t(el.dataset.placeholder);
  });
}

function setLanguage(value) {
  language = TRANSLATIONS[value] ? value : "en";
  setPreference("rules-hub-language", language);
  translatePage();
}
