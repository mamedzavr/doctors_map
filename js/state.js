import { LANG_LABELS } from "./config.js";
import { searchBlob } from "./util.js";

const listeners = new Set();

export const state = {
  doctors: [],
  specialties: {},
  query: "",
  specialtyKeys: new Set(),
  language: "",
  selectedId: null,
  panelOpen: !window.matchMedia("(max-width: 860px)").matches,
  fromMap: false,
  error: "",
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify() {
  persistUrl();
  for (const fn of listeners) fn();
}

export function patch(partial) {
  Object.assign(state, partial);
  notify();
}

export function specialtyLabel(key) {
  return state.specialties[key]?.label_ru ?? key;
}

export function specialtyColor(key) {
  return state.specialties[key]?.color ?? "#6B7280";
}

export function filteredDoctors() {
  const query = state.query.trim().toLowerCase();

  return state.doctors.filter((doctor) => {
    if (state.specialtyKeys.size && !state.specialtyKeys.has(doctor.specialty)) {
      return false;
    }
    if (state.language && !(doctor.languages || []).includes(state.language)) {
      return false;
    }
    if (!query) return true;
    return searchBlob(doctor, specialtyLabel(doctor.specialty)).includes(query);
  });
}

export function usedSpecialties() {
  const counts = new Map();
  for (const doctor of state.doctors) {
    counts.set(doctor.specialty, (counts.get(doctor.specialty) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) =>
    specialtyLabel(a[0]).localeCompare(specialtyLabel(b[0]), "ru")
  );
}

export function usedLanguages() {
  const counts = new Map();
  for (const doctor of state.doctors) {
    for (const code of doctor.languages || []) {
      counts.set(code, (counts.get(code) || 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => {
    if (a[0] === "ru") return -1;
    if (b[0] === "ru") return 1;
    return (LANG_LABELS[a[0]] ?? a[0]).localeCompare(LANG_LABELS[b[0]] ?? b[0], "ru");
  });
}

export function readUrl() {
  const params = new URLSearchParams(location.search);
  state.query = params.get("q") ?? "";
  state.language = params.get("lang") ?? "";
  state.selectedId = params.get("id");
  const specialties = params.get("s");
  if (specialties) {
    for (const key of specialties.split(",").filter(Boolean)) {
      state.specialtyKeys.add(key);
    }
  }
}

function persistUrl() {
  const params = new URLSearchParams();
  if (state.query.trim()) params.set("q", state.query.trim());
  if (state.specialtyKeys.size) params.set("s", [...state.specialtyKeys].join(","));
  if (state.language) params.set("lang", state.language);
  if (state.selectedId) params.set("id", state.selectedId);

  const search = params.toString();
  const next = search ? `${location.pathname}?${search}${location.hash}` : `${location.pathname}${location.hash}`;
  if (`${location.pathname}${location.search}${location.hash}` !== next) {
    history.replaceState(null, "", next);
  }
}

export function resetFilters() {
  state.query = "";
  state.specialtyKeys.clear();
  state.language = "";
  state.selectedId = null;
  state.fromMap = false;
  notify();
}

export function toggleSpecialty(key) {
  if (state.specialtyKeys.has(key)) state.specialtyKeys.delete(key);
  else state.specialtyKeys.add(key);
  state.selectedId = null;
  state.fromMap = false;
  notify();
}

export function setLanguage(code) {
  state.language = state.language === code ? "" : code;
  state.selectedId = null;
  state.fromMap = false;
  notify();
}

export function selectDoctor(id, { fromMap = false } = {}) {
  state.selectedId = id;
  state.fromMap = fromMap;
  if (window.matchMedia("(max-width: 860px)").matches) {
    state.panelOpen = false;
  }
  notify();
}
