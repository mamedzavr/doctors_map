import { initMap, syncMap } from "./map.js";
import { filteredDoctors, patch, readUrl, state, subscribe } from "./state.js";
import { bindUi, renderUi } from "./ui.js";

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Не удалось загрузить ${path}`);
  }
  return response.json();
}

async function loadData() {
  const [doctorsDoc, specialties] = await Promise.all([
    loadJson("data/doctors.json"),
    loadJson("data/specialties.json"),
  ]);

  state.specialties = specialties;
  state.doctors = doctorsDoc.doctors ?? [];
}

function render() {
  const doctors = filteredDoctors();
  renderUi();
  syncMap(doctors);
}

async function init() {
  bindUi();
  subscribe(render);

  try {
    initMap(document.getElementById("map"));
    await loadData();
    readUrl();
    if (state.selectedId && !state.doctors.some((doctor) => doctor.id === state.selectedId)) {
      state.selectedId = null;
    }
    document.getElementById("search").value = state.query;
    render();
  } catch (error) {
    console.error(error);
    patch({ error: error.message || "Не удалось загрузить данные карты" });
  }
}

init();
