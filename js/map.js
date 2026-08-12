import { CITY_CENTER, DEFAULT_ZOOM, TILE_ATTR, TILE_URL } from "./config.js";
import { mapsHref, telHref, el } from "./util.js";
import { selectDoctor, specialtyColor, specialtyLabel, state } from "./state.js";

const L = window.L;

const markersById = new Map();
let map;
let cluster;
let lastIds = "";
let lastSelected = undefined;

function pinSvg(color, active) {
  const width = active ? 30 : 24;
  const height = active ? 38 : 30;
  return {
    width,
    height,
    html: `<svg viewBox="0 0 24 32" width="${width}" height="${height}" aria-hidden="true">
      <path fill="${color}" stroke="#fff" stroke-width="1.6"
        d="M12 1.4c-5.2 0-9.4 4.1-9.4 9.2 0 6.8 9.4 19.6 9.4 19.6s9.4-12.8 9.4-19.6c0-5.1-4.2-9.2-9.4-9.2z"/>
      <circle cx="12" cy="10.6" r="3.1" fill="#fff"/>
    </svg>`,
  };
}

function pinIcon(color, active = false) {
  const { width, height, html } = pinSvg(color, active);
  return L.divIcon({
    className: `pin${active ? " is-active" : ""}`,
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 2],
    popupAnchor: [0, -height + 6],
    html,
  });
}

function popupEl(doctor) {
  const phone = doctor.phone || doctor.mobile;
  const node = el("div", { class: "popup" }, [
    el("p", { class: "popup__spec", text: specialtyLabel(doctor.specialty) }),
    el("h3", { text: doctor.name }),
    el("p", {
      class: "popup__addr",
      text: [doctor.address, doctor.area].filter(Boolean).join(", "),
    }),
  ]);

  const links = el("div", { class: "popup__links" });
  if (phone) {
    links.append(el("a", { href: telHref(phone), text: phone }));
  }
  if (doctor.website) {
    links.append(
      el("a", {
        href: doctor.website,
        target: "_blank",
        rel: "noopener noreferrer",
        text: "Сайт",
      })
    );
  }
  links.append(
    el("a", {
      href: mapsHref(doctor.lat, doctor.lng),
      target: "_blank",
      rel: "noopener noreferrer",
      text: "Маршрут",
    })
  );
  node.append(links);
  return node;
}

export function initMap(container) {
  if (!L?.map || !L.markerClusterGroup) {
    throw new Error("Не удалось загрузить карту Leaflet");
  }

  map = L.map(container, {
    zoomControl: false,
    attributionControl: true,
  }).setView(CITY_CENTER, DEFAULT_ZOOM);

  L.control.zoom({ position: "topright" }).addTo(map);

  L.tileLayer(TILE_URL, {
    attribution: TILE_ATTR,
    subdomains: "abcd",
    maxZoom: 19,
  }).addTo(map);

  cluster = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 46,
    spiderfyOnMaxZoom: true,
    disableClusteringAtZoom: 16,
    iconCreateFunction(group) {
      return L.divIcon({
        html: `<span>${group.getChildCount()}</span>`,
        className: "cluster",
        iconSize: [40, 40],
      });
    },
  });

  map.addLayer(cluster);
  window.addEventListener("resize", invalidateMap);
  window.matchMedia("(max-width: 860px)").addEventListener("change", invalidateMap);
  return map;
}

export function invalidateMap() {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => map?.invalidateSize());
  });
}

function rebuild(doctors) {
  cluster.clearLayers();
  markersById.clear();

  for (const doctor of doctors) {
    const marker = L.marker([doctor.lat, doctor.lng], {
      icon: pinIcon(specialtyColor(doctor.specialty), doctor.id === state.selectedId),
      title: doctor.name,
      riseOnHover: true,
    });
    marker.bindPopup(() => popupEl(doctor), { className: "popup-wrap" });
    marker.on("click", () => selectDoctor(doctor.id, { fromMap: true }));
    cluster.addLayer(marker);
    markersById.set(doctor.id, marker);
  }

  if (doctors.length && !state.selectedId) {
    map.fitBounds(cluster.getBounds().pad(0.16), { maxZoom: 14, animate: false });
  } else if (!doctors.length) {
    map.setView(CITY_CENTER, DEFAULT_ZOOM);
  }
}

function focusDoctor(id, fromMap) {
  const marker = markersById.get(id);
  if (!marker) return;

  if (fromMap) {
    marker.openPopup();
    return;
  }

  cluster.zoomToShowLayer(marker, () => {
    marker.setIcon(pinIcon(specialtyColor(state.doctors.find((d) => d.id === id)?.specialty), true));
    marker.openPopup();
  });
}

export function syncMap(doctors) {
  const ids = doctors.map((doctor) => doctor.id).join("|");
  const rebuilt = ids !== lastIds;
  if (rebuilt) {
    lastIds = ids;
    rebuild(doctors);
  } else {
    for (const [id, marker] of markersById) {
      const doctor = state.doctors.find((item) => item.id === id);
      if (!doctor) continue;
      marker.setIcon(pinIcon(specialtyColor(doctor.specialty), id === state.selectedId));
    }
  }

  if (state.selectedId && (rebuilt || state.selectedId !== lastSelected)) {
    focusDoctor(state.selectedId, state.fromMap && !rebuilt);
  }
  lastSelected = state.selectedId;
}
