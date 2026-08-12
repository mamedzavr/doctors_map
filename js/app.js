const LANG_LABELS = {
  ru: "русский",
  el: "греческий",
  en: "английский",
  uk: "украинский",
  de: "немецкий",
  fr: "французский",
  it: "итальянский",
  es: "испанский",
  bg: "болгарский",
  sr: "сербский",
  tr: "турецкий",
  other: "другой",
};

const THESSALONIKI = [40.6401, 22.9444];

const state = {
  doctors: [],
  specialties: {},
  activeSpecialties: new Set(),
  query: "",
  markersById: new Map(),
  activeId: null,
};

const els = {
  map: document.getElementById("map"),
  list: document.getElementById("doctor-list"),
  filters: document.getElementById("specialty-filters"),
  search: document.getElementById("search"),
  count: document.getElementById("result-count"),
  reset: document.getElementById("reset-filters"),
  sidebar: document.getElementById("sidebar"),
  panelToggle: document.getElementById("panel-toggle"),
  cardTemplate: document.getElementById("doctor-card-template"),
};

const map = L.map(els.map, {
  zoomControl: false,
  attributionControl: true,
}).setView(THESSALONIKI, 12);

L.control.zoom({ position: "topright" }).addTo(map);

L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  subdomains: "abcd",
  maxZoom: 19,
}).addTo(map);

const markerLayer = L.layerGroup().addTo(map);

function specialtyLabel(key) {
  return state.specialties[key]?.label_ru ?? key;
}

function specialtyColor(key) {
  return state.specialties[key]?.color ?? "#6B7280";
}

function createMarkerIcon(color, active = false) {
  const size = active ? 34 : 26;
  return L.divIcon({
    className: "doctor-marker",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<span style="
      display:block;
      width:${size}px;
      height:${size}px;
      border-radius:50%;
      background:${color};
      border:3px solid #fff;
      box-shadow:0 8px 18px rgba(12,47,58,.28);
      transform: scale(${active ? 1.08 : 1});
      transition: transform .18s ease;
    "></span>`,
  });
}

function formatLanguages(languages = []) {
  return languages.map((code) => LANG_LABELS[code] ?? code).join(", ");
}

function doctorMatches(doctor) {
  if (state.activeSpecialties.size && !state.activeSpecialties.has(doctor.specialty)) {
    return false;
  }

  const q = state.query.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    doctor.name,
    doctor.address,
    doctor.area,
    doctor.specialty_note,
    specialtyLabel(doctor.specialty),
    ...(doctor.languages || []).map((code) => LANG_LABELS[code] ?? code),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(q);
}

function filteredDoctors() {
  return state.doctors.filter(doctorMatches);
}

function popupHtml(doctor) {
  const phone = doctor.phone || doctor.mobile;
  const phoneLink = phone
    ? `<p><a href="tel:${phone.replace(/\s+/g, "")}">${phone}</a></p>`
    : "";
  const site = doctor.website
    ? `<p><a href="${doctor.website}" target="_blank" rel="noopener noreferrer">Сайт</a></p>`
    : "";

  return `
    <div class="popup">
      <h3>${doctor.name}</h3>
      <p>${specialtyLabel(doctor.specialty)}</p>
      <p>${[doctor.address, doctor.area].filter(Boolean).join(", ")}</p>
      ${phoneLink}
      ${site}
    </div>
  `;
}

function renderMarkers(doctors) {
  markerLayer.clearLayers();
  state.markersById.clear();

  doctors.forEach((doctor) => {
    const color = specialtyColor(doctor.specialty);
    const marker = L.marker([doctor.lat, doctor.lng], {
      icon: createMarkerIcon(color, doctor.id === state.activeId),
      title: doctor.name,
    });

    marker.bindPopup(popupHtml(doctor));
    marker.on("click", () => selectDoctor(doctor.id, { fromMap: true }));
    marker.addTo(markerLayer);
    state.markersById.set(doctor.id, marker);
  });

  if (doctors.length) {
    const bounds = L.latLngBounds(doctors.map((d) => [d.lat, d.lng]));
    map.fitBounds(bounds.pad(0.18), { maxZoom: 14 });
  }
}

function buildActions(doctor) {
  const actions = [];
  if (doctor.phone) {
    actions.push(`<a href="tel:${doctor.phone.replace(/\s+/g, "")}">Позвонить</a>`);
  } else if (doctor.mobile) {
    actions.push(`<a href="tel:${doctor.mobile.replace(/\s+/g, "")}">Позвонить</a>`);
  }
  if (doctor.website) {
    actions.push(
      `<a href="${doctor.website}" target="_blank" rel="noopener noreferrer">Сайт</a>`
    );
  }
  if (doctor.email) {
    actions.push(`<a href="mailto:${doctor.email}">Email</a>`);
  }
  actions.push(
    `<a href="https://www.openstreetmap.org/?mlat=${doctor.lat}&mlon=${doctor.lng}#map=17/${doctor.lat}/${doctor.lng}" target="_blank" rel="noopener noreferrer">Маршрут</a>`
  );
  return actions.join("");
}

function renderList(doctors) {
  els.list.innerHTML = "";
  els.count.textContent = `${doctors.length} ${pluralDoctors(doctors.length)}`;

  if (!doctors.length) {
    els.list.innerHTML =
      '<div class="empty-state">Ничего не найдено. Сбросьте фильтры или добавьте врача через GitHub.</div>';
    return;
  }

  const fragment = document.createDocumentFragment();

  doctors.forEach((doctor) => {
    const node = els.cardTemplate.content.firstElementChild.cloneNode(true);
    const pill = node.querySelector(".specialty-pill");
    const name = node.querySelector(".doctor-card__name");
    const note = node.querySelector(".doctor-card__note");
    const address = node.querySelector(".doctor-card__address");
    const langs = node.querySelector(".doctor-card__langs");
    const actions = node.querySelector(".doctor-card__actions");

    node.dataset.id = doctor.id;
    if (doctor.id === state.activeId) node.classList.add("is-active");

    pill.textContent = specialtyLabel(doctor.specialty);
    pill.style.setProperty("--pill-color", specialtyColor(doctor.specialty));
    name.textContent = doctor.name;

    if (doctor.specialty_note) {
      note.hidden = false;
      note.textContent = doctor.specialty_note;
    }

    address.textContent = [doctor.address, doctor.area, doctor.postal]
      .filter(Boolean)
      .join(", ");
    langs.textContent = `Языки: ${formatLanguages(doctor.languages)}`;
    actions.innerHTML = buildActions(doctor);

    node.addEventListener("click", (event) => {
      if (event.target.closest("a")) return;
      selectDoctor(doctor.id);
    });
    node.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectDoctor(doctor.id);
      }
    });

    fragment.appendChild(node);
  });

  els.list.appendChild(fragment);
}

function pluralDoctors(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "врач";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "врача";
  return "врачей";
}

function selectDoctor(id, { fromMap = false } = {}) {
  state.activeId = id;
  const doctor = state.doctors.find((item) => item.id === id);
  if (!doctor) return;

  render();

  const marker = state.markersById.get(id);
  if (marker) {
    marker.setIcon(createMarkerIcon(specialtyColor(doctor.specialty), true));
    marker.openPopup();
    map.panTo([doctor.lat, doctor.lng], { animate: true });
  }

  const card = els.list.querySelector(`[data-id="${id}"]`);
  if (card && !fromMap) {
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  if (window.matchMedia("(max-width: 900px)").matches && !fromMap) {
    els.sidebar.classList.add("is-collapsed");
    els.panelToggle.setAttribute("aria-expanded", "false");
  }
}

function renderFilters() {
  const used = new Map();
  state.doctors.forEach((doctor) => {
    used.set(doctor.specialty, (used.get(doctor.specialty) || 0) + 1);
  });

  els.filters.innerHTML = "";
  [...used.entries()]
    .sort((a, b) => specialtyLabel(a[0]).localeCompare(specialtyLabel(b[0]), "ru"))
    .forEach(([key, count]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip";
      button.textContent = `${specialtyLabel(key)} · ${count}`;
      button.style.setProperty("--chip-color", specialtyColor(key));
      if (state.activeSpecialties.has(key)) button.classList.add("is-active");
      button.addEventListener("click", () => {
        if (state.activeSpecialties.has(key)) state.activeSpecialties.delete(key);
        else state.activeSpecialties.add(key);
        state.activeId = null;
        render();
      });
      els.filters.appendChild(button);
    });
}

function render() {
  const doctors = filteredDoctors();
  renderMarkers(doctors);
  renderList(doctors);
}

async function loadData() {
  const [doctorsRes, specialtiesRes] = await Promise.all([
    fetch("data/doctors.json"),
    fetch("data/specialties.json"),
  ]);

  if (!doctorsRes.ok || !specialtiesRes.ok) {
    throw new Error("Не удалось загрузить данные карты");
  }

  const doctorsData = await doctorsRes.json();
  state.specialties = await specialtiesRes.json();
  state.doctors = doctorsData.doctors ?? [];
}

function bindEvents() {
  let searchTimer;
  els.search.addEventListener("input", (event) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = event.target.value;
      state.activeId = null;
      render();
    }, 120);
  });

  els.reset.addEventListener("click", () => {
    state.query = "";
    state.activeSpecialties.clear();
    state.activeId = null;
    els.search.value = "";
    renderFilters();
    render();
  });

  els.panelToggle.addEventListener("click", () => {
    const collapsed = els.sidebar.classList.toggle("is-collapsed");
    els.panelToggle.setAttribute("aria-expanded", String(!collapsed));
  });

  window.addEventListener("resize", () => {
    map.invalidateSize();
  });
}

async function init() {
  try {
    await loadData();
    bindEvents();
    renderFilters();
    render();
    requestAnimationFrame(() => map.invalidateSize());
  } catch (error) {
    els.list.innerHTML = `<div class="empty-state">${error.message}</div>`;
    console.error(error);
  }
}

init();
