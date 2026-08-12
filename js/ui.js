import { CONTRIBUTE_URL, LANG_LABELS, REPO_URL } from "./config.js";
import {
  filteredDoctors,
  patch,
  resetFilters,
  selectDoctor,
  setLanguage,
  specialtyColor,
  specialtyLabel,
  state,
  toggleSpecialty,
  usedLanguages,
  usedSpecialties,
} from "./state.js";
import { debounce, el, formatLanguages, isMobile, mapsHref, pluralDoctors, telHref } from "./util.js";
import { invalidateMap } from "./map.js";

const els = {
  panel: document.getElementById("panel"),
  list: document.getElementById("doctor-list"),
  specialties: document.getElementById("specialty-filters"),
  languages: document.getElementById("language-filters"),
  search: document.getElementById("search"),
  count: document.getElementById("result-count"),
  peekCount: document.getElementById("peek-count"),
  reset: document.getElementById("reset-filters"),
  peek: document.getElementById("panel-peek"),
};

function actionLink(href, label, extra = {}) {
  return el("a", { href, text: label, ...extra });
}

function cardActions(doctor) {
  const actions = el("div", { class: "card__actions", onClick: (event) => event.stopPropagation() });

  if (doctor.phone) {
    actions.append(actionLink(telHref(doctor.phone), "Позвонить"));
  } else if (doctor.mobile) {
    actions.append(actionLink(telHref(doctor.mobile), "Позвонить"));
  }
  if (doctor.phone && doctor.mobile) {
    actions.append(actionLink(telHref(doctor.mobile), "Моб."));
  }
  if (doctor.website) {
    actions.append(
      actionLink(doctor.website, "Сайт", { target: "_blank", rel: "noopener noreferrer" })
    );
  }
  if (doctor.email) {
    actions.append(actionLink(`mailto:${doctor.email}`, "Email"));
  }
  actions.append(
    actionLink(mapsHref(doctor.lat, doctor.lng), "Маршрут", {
      target: "_blank",
      rel: "noopener noreferrer",
    })
  );
  return actions;
}

function renderCard(doctor) {
  const active = doctor.id === state.selectedId;
  const card = el("article", {
    class: `card${active ? " is-active" : ""}`,
    tabindex: "0",
    dataset: { id: doctor.id },
    onClick: () => selectDoctor(doctor.id),
    onKeydown: (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectDoctor(doctor.id);
      }
    },
  });

  const pill = el("span", {
    class: "pill",
    text: specialtyLabel(doctor.specialty),
    style: { "--pill-color": specialtyColor(doctor.specialty) },
  });

  card.append(
    el("div", { class: "card__top" }, [
      pill,
      doctor.verified ? el("span", { class: "badge", text: "проверено" }) : null,
    ]),
    el("h2", { class: "card__name", text: doctor.name })
  );

  if (doctor.specialty_note) {
    card.append(el("p", { class: "card__note", text: doctor.specialty_note }));
  }

  card.append(
    el("p", {
      class: "card__addr",
      text: [doctor.address, doctor.area, doctor.postal].filter(Boolean).join(", "),
    }),
    el("p", { class: "card__langs", text: `Языки: ${formatLanguages(doctor.languages)}` })
  );

  if (doctor.notes) {
    card.append(el("p", { class: "card__warn", text: doctor.notes }));
  }

  card.append(cardActions(doctor));
  return card;
}

function renderList() {
  const doctors = filteredDoctors();
  const label = `${doctors.length} ${pluralDoctors(doctors.length)}`;
  els.count.textContent = label;
  if (els.peekCount) els.peekCount.textContent = label;

  els.list.replaceChildren();

  if (state.error) {
    els.list.append(el("div", { class: "empty", text: state.error }));
    return;
  }

  if (!doctors.length) {
    els.list.append(
      el("div", {
        class: "empty",
        text: "Ничего не найдено. Сбросьте фильтры или добавьте врача через GitHub.",
      })
    );
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const doctor of doctors) fragment.append(renderCard(doctor));
  els.list.append(fragment);

  if (state.selectedId && !state.fromMap) {
    const card = els.list.querySelector(`[data-id="${CSS.escape(state.selectedId)}"]`);
    card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function chip(label, active, color, onClick) {
  return el("button", {
    type: "button",
    class: `chip${active ? " is-active" : ""}`,
    text: label,
    style: color ? { "--chip-color": color } : undefined,
    onClick,
  });
}

function renderFilters() {
  els.specialties.replaceChildren(
    ...usedSpecialties().map(([key, count]) =>
      chip(
        `${specialtyLabel(key)} · ${count}`,
        state.specialtyKeys.has(key),
        specialtyColor(key),
        () => toggleSpecialty(key)
      )
    )
  );

  els.languages.replaceChildren(
    ...usedLanguages().map(([code, count]) =>
      chip(`${LANG_LABELS[code] ?? code} · ${count}`, state.language === code, null, () =>
        setLanguage(code)
      )
    )
  );
}

function syncPanel() {
  els.panel.classList.toggle("is-open", state.panelOpen);
  els.peek?.setAttribute("aria-expanded", String(state.panelOpen));
  const title = els.peek?.querySelector(".peek__title");
  if (title) title.textContent = state.panelOpen ? "Свернуть список" : "Список врачей";
  invalidateMap();
}

export function renderUi() {
  renderFilters();
  renderList();
  syncPanel();
}

export function bindUi() {
  els.search.addEventListener(
    "input",
    debounce((event) => {
      patch({ query: event.target.value, selectedId: null, fromMap: false });
    }, 140)
  );

  els.reset.addEventListener("click", () => {
    els.search.value = "";
    resetFilters();
  });

  els.peek?.addEventListener("click", () => {
    patch({ panelOpen: !state.panelOpen });
  });

  document.getElementById("add-doctor")?.setAttribute("href", CONTRIBUTE_URL);
  document.getElementById("github-link")?.setAttribute("href", REPO_URL);

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.selectedId) patch({ selectedId: null, fromMap: false });
      else if (isMobile() && state.panelOpen) patch({ panelOpen: false });
    }
  });
}
