// Radio Móvil Crepúsculo — Candidato P03
// Interacciones locales en demostración:
// - Sin llamadas, mensajes ni reservas reales.
// - Sin envío ni almacenamiento de coordenadas en servidores.
// - Sin destinos externos reales ni window.open/window.alert.

const state = {
  service: "Consulta general",
  locationMode: "none", // "none" | "geo-live" | "geo-demo" | "manual"
  locationText: "",
  coordsLabel: "",
  lastTrigger: null,
};

const ICON_PATHS = {
  idle: '<circle cx="12" cy="12" r="9"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>',
  success: '<circle cx="12" cy="12" r="9"></circle><polyline points="9 12 11.2 14.2 15.5 9.8"></polyline>',
  denied: '<circle cx="12" cy="12" r="9"></circle><line x1="9" y1="9" x2="15" y2="15"></line><line x1="15" y1="9" x2="9" y2="15"></line>',
  timeout: '<circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15.5 14"></polyline>',
  unavailable: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  "popup-blocked": '<rect x="3" y="5" width="18" height="14" rx="2"></rect><line x1="3" y1="10" x2="21" y2="10"></line><line x1="9.5" y1="13.5" x2="14.5" y2="17.5"></line><line x1="14.5" y1="13.5" x2="9.5" y2="17.5"></line>',
};

function createSvgIcon(kind) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  // Static trusted icon path definitions only
  svg.innerHTML = ICON_PATHS[kind] || ICON_PATHS.idle;
  return svg;
}

function buildDraftMessage(serviceName = state.service) {
  const lines = [
    "Hola, quisiera consultar por el servicio de Radio Móvil Crepúsculo en Cochabamba.",
    `Servicio: ${serviceName || "Consulta general"}`,
  ];

  if (state.locationMode !== "none" && state.locationText) {
    lines.push(`Referencia de ubicación: ${state.locationText}`);
  } else {
    lines.push("Referencia de ubicación: (aún no indicada)");
  }

  lines.push("Gracias. [Borrador de demostración — no enviado]");
  return lines.join("\n");
}

function syncDraftViews() {
  const text = buildDraftMessage(state.service);
  const inlinePreview = document.getElementById("inlineDraftPreview");
  const dialogTextarea = document.getElementById("dialogDraftText");
  const inlineSelect = document.getElementById("inlineServiceSelect");
  const dialogSelect = document.getElementById("dialogServiceSelect");

  if (inlinePreview) inlinePreview.textContent = text;
  if (dialogTextarea) dialogTextarea.value = text;
  if (inlineSelect && inlineSelect.value !== state.service) inlineSelect.value = state.service;
  if (dialogSelect && dialogSelect.value !== state.service) dialogSelect.value = state.service;
}

async function copyTextLocally(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Continúa con respaldo local
  }

  try {
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    const ok = document.execCommand("copy");
    temp.remove();
    return ok;
  } catch {
    return false;
  }
}

/* ---------- Menú móvil ---------- */
const menuToggle = document.getElementById("menuToggle");
const mobileNav = document.getElementById("mobileNav");

function setMobileNavOpen(open) {
  if (!menuToggle || !mobileNav) return;
  mobileNav.hidden = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Cerrar menú de navegación" : "Abrir menú de navegación");
}

if (menuToggle && mobileNav) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    setMobileNavOpen(!isExpanded);
  });

  mobileNav.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("click", () => setMobileNavOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileNav.hidden) {
      setMobileNavOpen(false);
      menuToggle.focus();
    }
  });
}

/* ---------- Filtro de servicios ---------- */
const filterButtons = document.querySelectorAll("[data-filter]");
const serviceCards = document.querySelectorAll("#servicesGrid .service-card");
const filterStatus = document.getElementById("filterStatus");

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const filter = btn.getAttribute("data-filter");
    let visibleCount = 0;

    filterButtons.forEach((other) => {
      const active = other === btn;
      other.classList.toggle("is-active", active);
      other.setAttribute("aria-pressed", String(active));
    });

    serviceCards.forEach((card) => {
      const match = filter === "todos" || card.getAttribute("data-category") === filter;
      card.classList.toggle("is-hidden", !match);
      if (match) visibleCount += 1;
    });

    if (filterStatus) {
      filterStatus.textContent = `Mostrando ${visibleCount} servicio${visibleCount === 1 ? "" : "s"} confirmado${visibleCount === 1 ? "" : "s"}.`;
    }
  });
});

/* ---------- Ubicación voluntaria y simulador de estados ---------- */
const stateBox = document.getElementById("locationStateBox");
const stateIcon = document.getElementById("locationStateIcon");
const stateTitle = document.getElementById("locationStateTitle");
const stateMessage = document.getElementById("locationStateMessage");
const stateCoords = document.getElementById("locationCoords");
const stateActions = document.getElementById("locationStateActions");
const simButtons = document.querySelectorAll("[data-sim-state]");
const btnGetLocation = document.getElementById("btnGetLocation");
const btnClearLocation = document.getElementById("btnClearLocation");
const manualStreet = document.getElementById("manualStreet");
const manualZone = document.getElementById("manualZone");
const manualNotes = document.getElementById("manualNotes");
const manualStreetError = document.getElementById("manualStreetError");
const manualForm = document.getElementById("manualLocationForm");

function focusManualForm() {
  if (manualStreet) {
    manualStreet.focus();
    manualStreet.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }
}

function setActiveSimButton(activeKey) {
  simButtons.forEach((btn) => {
    const isMatch = btn.getAttribute("data-sim-state") === activeKey;
    btn.classList.toggle("is-active", isMatch);
    btn.setAttribute("aria-pressed", String(isMatch));
  });
}

function renderLocationState({ type, title, message, coords = "", actions = [] }) {
  if (!stateBox || !stateIcon || !stateTitle || !stateMessage || !stateCoords || !stateActions) return;

  stateBox.setAttribute("data-state", type);
  stateIcon.replaceChildren(createSvgIcon(type));
  stateTitle.textContent = title;
  stateMessage.textContent = message;

  if (coords) {
    stateCoords.textContent = coords;
    stateCoords.hidden = false;
  } else {
    stateCoords.textContent = "";
    stateCoords.hidden = true;
  }

  stateActions.replaceChildren();
  if (actions.length > 0) {
    actions.forEach(({ label, onClick, variant }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = variant === "primary" ? "btn btn-dark btn-sm" : "btn btn-outline-dark btn-sm";
      button.textContent = label;
      button.addEventListener("click", onClick);
      stateActions.appendChild(button);
    });
    stateActions.hidden = false;
  } else {
    stateActions.hidden = true;
  }
}

function applySimulatedState(kind) {
  setActiveSimButton(kind);

  if (kind === "success") {
    const demoCoords = "-17.3935, -66.1570 (coordenadas simuladas en Cochabamba)";
    state.locationMode = "geo-demo";
    state.locationText = "Referencia simulada en Cochabamba (-17.3935, -66.1570)";
    state.coordsLabel = demoCoords;
    syncDraftViews();
    renderLocationState({
      type: "success",
      title: "Ubicación de demostración cargada localmente",
      message: "Se añadió una referencia simulada al borrador local. Ninguna coordenada se envió a un servidor.",
      coords: demoCoords,
      actions: [
        {
          label: "Abrir borrador en contacto (demo)",
          variant: "primary",
          onClick: () => openContactDialog("whatsapp", state.service, btnGetLocation),
        },
      ],
    });
    return;
  }

  if (kind === "denied") {
    state.locationMode = "none";
    state.locationText = "";
    syncDraftViews();
    renderLocationState({
      type: "denied",
      title: "Permiso de ubicación denegado",
      message: "El navegador no autorizó el acceso a tu ubicación. Puedes continuar sin problema escribiendo tu calle o zona manualmente.",
      actions: [
        { label: "Ir a referencia manual", variant: "primary", onClick: focusManualForm },
      ],
    });
    return;
  }

  if (kind === "timeout") {
    state.locationMode = "none";
    state.locationText = "";
    syncDraftViews();
    renderLocationState({
      type: "timeout",
      title: "Tiempo de espera agotado",
      message: "No se obtuvo respuesta de ubicación a tiempo. Puedes volver a intentarlo o ingresar tu dirección manualmente.",
      actions: [
        { label: "Reintentar ubicación", variant: "primary", onClick: requestBrowserLocation },
        { label: "Escribir referencia manual", variant: "secondary", onClick: focusManualForm },
      ],
    });
    return;
  }

  if (kind === "unavailable") {
    state.locationMode = "none";
    state.locationText = "";
    syncDraftViews();
    renderLocationState({
      type: "unavailable",
      title: "Ubicación no disponible en este dispositivo",
      message: "El navegador o el entorno actual no ofrece señal de geolocalización. Utiliza la alternativa manual para preparar tu consulta.",
      actions: [
        { label: "Ir a referencia manual", variant: "primary", onClick: focusManualForm },
      ],
    });
    return;
  }

  if (kind === "popup-blocked") {
    renderLocationState({
      type: "popup-blocked",
      title: "Apertura externa bloqueada por el navegador",
      message: "En esta demostración no se abren ventanas externas reales. Si el navegador bloqueara WhatsApp o el marcador telefónico, copia el borrador manualmente.",
      actions: [
        {
          label: "Copiar borrador local",
          variant: "primary",
          onClick: async () => {
            const copied = await copyTextLocally(buildDraftMessage(state.service));
            renderLocationState({
              type: copied ? "success" : "popup-blocked",
              title: copied ? "Borrador copiado al portapapeles" : "Copia manual disponible",
              message: copied
                ? "Puedes revisar el texto copiado. No se envió ningún mensaje ni se realizó ninguna llamada."
                : "Selecciona y copia el texto directamente desde la sección de borrador de contacto.",
            });
          },
        },
        {
          label: "Ver borrador en ventana",
          variant: "secondary",
          onClick: () => openContactDialog("whatsapp", state.service, btnGetLocation),
        },
      ],
    });
  }
}

function requestBrowserLocation() {
  setActiveSimButton("");

  if (!navigator.geolocation) {
    applySimulatedState("unavailable");
    return;
  }

  renderLocationState({
    type: "idle",
    title: "Consultando ubicación en el navegador...",
    message: "Responde al aviso de permiso de tu navegador. Ninguna coordenada saldrá de tu dispositivo.",
  });

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(5);
      const lng = pos.coords.longitude.toFixed(5);
      const acc = Math.round(pos.coords.accuracy);
      const label = `${lat}, ${lng} (precisión aprox. ±${acc} m · solo local)`;
      state.locationMode = "geo-live";
      state.locationText = `Coordenadas locales: ${lat}, ${lng} (aprox. ±${acc} m)`;
      state.coordsLabel = label;
      syncDraftViews();
      renderLocationState({
        type: "success",
        title: "Ubicación obtenida localmente",
        message: "Se guardó únicamente en memoria dentro de esta pestaña para preparar tu borrador. No se envió a ningún servidor.",
        coords: label,
        actions: [
          {
            label: "Usar en borrador (demo)",
            variant: "primary",
            onClick: () => openContactDialog("whatsapp", state.service, btnGetLocation),
          },
        ],
      });
    },
    (error) => {
      if (error.code === error.PERMISSION_DENIED) {
        applySimulatedState("denied");
      } else if (error.code === error.TIMEOUT) {
        applySimulatedState("timeout");
      } else {
        applySimulatedState("unavailable");
      }
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
  );
}

simButtons.forEach((btn) => {
  btn.setAttribute("aria-pressed", "false");
  btn.addEventListener("click", () => {
    applySimulatedState(btn.getAttribute("data-sim-state"));
  });
});

if (btnGetLocation) {
  btnGetLocation.addEventListener("click", requestBrowserLocation);
}

if (btnClearLocation) {
  btnClearLocation.addEventListener("click", () => {
    state.locationMode = "none";
    state.locationText = "";
    state.coordsLabel = "";
    setActiveSimButton("");
    if (manualZone) manualZone.value = "";
    if (manualStreet) {
      manualStreet.value = "";
      manualStreet.removeAttribute("aria-invalid");
    }
    if (manualNotes) manualNotes.value = "";
    if (manualStreetError) {
      manualStreetError.textContent = "";
      manualStreetError.hidden = true;
    }
    syncDraftViews();
    renderLocationState({
      type: "idle",
      title: "Sin ubicación seleccionada",
      message: "Se limpió la referencia local. Los datos permanecen únicamente en este navegador.",
    });
  });
}

if (manualForm && manualStreet && manualStreetError) {
  manualForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const street = manualStreet.value.trim();
    const zone = manualZone ? manualZone.value.trim() : "";
    const notes = manualNotes ? manualNotes.value.trim() : "";

    if (street.length < 4) {
      manualStreet.setAttribute("aria-invalid", "true");
      manualStreetError.textContent = "Escribe al menos una calle y referencia breve (mínimo 4 caracteres).";
      manualStreetError.hidden = false;
      manualStreet.focus();
      return;
    }

    manualStreet.removeAttribute("aria-invalid");
    manualStreetError.textContent = "";
    manualStreetError.hidden = true;

    const parts = [];
    if (zone) parts.push(`Zona ${zone}`);
    parts.push(street);
    if (notes) parts.push(`Ref.: ${notes}`);

    state.locationMode = "manual";
    state.locationText = parts.join(" — ");
    state.coordsLabel = "";
    setActiveSimButton("");
    syncDraftViews();

    renderLocationState({
      type: "success",
      title: "Referencia manual guardada localmente",
      message: "Tu dirección manual quedó lista para el borrador de demostración. No se transmitió a ningún servidor.",
      coords: state.locationText,
      actions: [
        {
          label: "Preparar mensaje (demo)",
          variant: "primary",
          onClick: () => openContactDialog("whatsapp", state.service, manualStreet),
        },
      ],
    });
  });

  manualStreet.addEventListener("input", () => {
    if (manualStreet.getAttribute("aria-invalid") === "true" && manualStreet.value.trim().length >= 4) {
      manualStreet.removeAttribute("aria-invalid");
      manualStreetError.textContent = "";
      manualStreetError.hidden = true;
    }
  });
}

/* ---------- Compositor de contacto en línea ---------- */
const inlineServiceSelect = document.getElementById("inlineServiceSelect");
const btnInlineCopy = document.getElementById("btnInlineCopy");
const btnInlineBlocked = document.getElementById("btnInlineBlocked");
const inlineFeedback = document.getElementById("inlineFeedback");

function showInlineFeedback(message) {
  if (!inlineFeedback) return;
  inlineFeedback.textContent = message;
  inlineFeedback.hidden = false;
}

if (inlineServiceSelect) {
  inlineServiceSelect.addEventListener("change", () => {
    state.service = inlineServiceSelect.value;
    syncDraftViews();
  });
}

if (btnInlineCopy) {
  btnInlineCopy.addEventListener("click", async () => {
    const ok = await copyTextLocally(buildDraftMessage(state.service));
    showInlineFeedback(
      ok
        ? "Borrador copiado localmente. No se envió ningún mensaje real."
        : "No se pudo copiar automáticamente; abre la ventana de contacto para copiarlo."
    );
  });
}

if (btnInlineBlocked) {
  btnInlineBlocked.addEventListener("click", () => {
    showInlineFeedback(
      "Simulación: el navegador bloqueó la apertura externa. Puedes copiar el borrador localmente; ningún mensaje salió del navegador."
    );
  });
}

/* ---------- Diálogo accesible de contacto simulado ---------- */
const contactDialog = document.getElementById("contactDialog");
const dialogClose = document.getElementById("dialogClose");
const tabPhone = document.getElementById("tabPhone");
const tabWhatsapp = document.getElementById("tabWhatsapp");
const panelPhone = document.getElementById("panelPhone");
const panelWhatsapp = document.getElementById("panelWhatsapp");
const dialogServiceSelect = document.getElementById("dialogServiceSelect");
const dialogFeedback = document.getElementById("dialogFeedback");
const dialogFeedbackTitle = document.getElementById("dialogFeedbackTitle");
const dialogFeedbackText = document.getElementById("dialogFeedbackText");

function hideDialogFeedback() {
  if (dialogFeedback) {
    dialogFeedback.hidden = true;
    dialogFeedback.removeAttribute("data-tone");
  }
}

function showDialogFeedback(tone, title, text) {
  if (!dialogFeedback || !dialogFeedbackTitle || !dialogFeedbackText) return;
  dialogFeedback.setAttribute("data-tone", tone);
  dialogFeedbackTitle.textContent = title;
  dialogFeedbackText.textContent = text;
  dialogFeedback.hidden = false;
}

function selectDialogTab(channel) {
  const isPhone = channel === "phone";
  if (tabPhone && tabWhatsapp && panelPhone && panelWhatsapp) {
    tabPhone.classList.toggle("is-active", isPhone);
    tabPhone.setAttribute("aria-selected", String(isPhone));
    tabPhone.tabIndex = isPhone ? 0 : -1;

    tabWhatsapp.classList.toggle("is-active", !isPhone);
    tabWhatsapp.setAttribute("aria-selected", String(!isPhone));
    tabWhatsapp.tabIndex = !isPhone ? 0 : -1;

    panelPhone.hidden = !isPhone;
    panelWhatsapp.hidden = isPhone;
  }
  hideDialogFeedback();
}

function openContactDialog(channel = "whatsapp", service = "", trigger = null) {
  if (!contactDialog) return;
  state.lastTrigger = trigger || document.activeElement;
  if (service) state.service = service;
  syncDraftViews();
  selectDialogTab(channel);

  if (typeof contactDialog.showModal === "function") {
    if (!contactDialog.open) contactDialog.showModal();
  } else {
    contactDialog.setAttribute("open", "");
  }

  const targetFocus = channel === "phone" ? tabPhone : tabWhatsapp;
  if (targetFocus) targetFocus.focus();
}

function closeContactDialog() {
  if (!contactDialog) return;
  if (typeof contactDialog.close === "function" && contactDialog.open) {
    contactDialog.close();
  } else {
    contactDialog.removeAttribute("open");
  }
}

document.querySelectorAll("[data-open-contact]").forEach((el) => {
  el.addEventListener("click", () => {
    const channel = el.getAttribute("data-open-contact") || "whatsapp";
    const service = el.getAttribute("data-service") || "";
    openContactDialog(channel, service, el);
  });
});

if (dialogClose) dialogClose.addEventListener("click", closeContactDialog);

if (contactDialog) {
  contactDialog.addEventListener("close", () => {
    hideDialogFeedback();
    if (state.lastTrigger && typeof state.lastTrigger.focus === "function") {
      state.lastTrigger.focus();
    }
  });

  contactDialog.addEventListener("click", (event) => {
    if (event.target === contactDialog) closeContactDialog();
  });
}

[tabPhone, tabWhatsapp].forEach((tab) => {
  if (!tab) return;
  tab.addEventListener("click", () => {
    selectDialogTab(tab === tabPhone ? "phone" : "whatsapp");
  });
  tab.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const next = tab === tabPhone ? "whatsapp" : "phone";
      selectDialogTab(next);
      (next === "phone" ? tabPhone : tabWhatsapp).focus();
    }
  });
});

if (dialogServiceSelect) {
  dialogServiceSelect.addEventListener("change", () => {
    state.service = dialogServiceSelect.value;
    syncDraftViews();
    hideDialogFeedback();
  });
}

document.getElementById("btnSimulateCall")?.addEventListener("click", () => {
  showDialogFeedback(
    "ok",
    "Llamada simulada completada",
    `Se probó el acceso al destino inerte 000 000 0000 para "${state.service}". No se realizó ninguna llamada telefónica real.`
  );
});

document.getElementById("btnSimulateCallBlocked")?.addEventListener("click", () => {
  showDialogFeedback(
    "warn",
    "Apertura externa bloqueada (simulación)",
    "Si tu navegador impide abrir la aplicación de teléfono, podrás marcar el número oficial manualmente cuando esté confirmado."
  );
});

document.getElementById("btnSimulateWhatsapp")?.addEventListener("click", () => {
  showDialogFeedback(
    "ok",
    "Apertura de WhatsApp simulada",
    "Se preparó la conversación hacia wa.demo (destino inerte). No se envió ningún mensaje ni se reservó ningún servicio."
  );
});

document.getElementById("btnSimulateWaBlocked")?.addEventListener("click", () => {
  showDialogFeedback(
    "warn",
    "Ventana externa bloqueada (simulación)",
    "Tu navegador simuló el bloqueo de la apertura externa. Usa «Copiar borrador» para guardar el mensaje localmente."
  );
});

document.getElementById("btnCopyDraft")?.addEventListener("click", async () => {
  const ok = await copyTextLocally(buildDraftMessage(state.service));
  showDialogFeedback(
    ok ? "ok" : "warn",
    ok ? "Borrador copiado al portapapeles" : "No se pudo copiar automáticamente",
    ok
      ? "El texto quedó copiado únicamente en tu dispositivo. Ningún mensaje fue enviado."
      : "Selecciona el texto del cuadro superior y cópialo manualmente."
  );
});

/* ---------- Inicialización ---------- */
syncDraftViews();
