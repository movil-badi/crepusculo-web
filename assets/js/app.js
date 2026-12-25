'use strict';

/**
 * Radio Móvil Crepúsculo — Candidato P02
 * Lógica local de demostración (sin envíos, llamadas, reservas ni transmisión de coordenadas).
 */

const SERVICES = [
  { id: 'taxi-puerta-a-puerta', num: '01', name: 'Taxi puerta a puerta', category: 'movilidad' },
  { id: 'aeropuerto', num: '02', name: 'Aeropuerto', category: 'movilidad' },
  { id: 'chofer-designado', num: '03', name: 'Chofer designado', category: 'movilidad' },
  { id: 'delivery', num: '04', name: 'Delivery', category: 'encargos' },
  { id: 'licoreria', num: '05', name: 'Licorería', category: 'encargos' },
  { id: 'farmacia', num: '06', name: 'Farmacia', category: 'encargos' },
  { id: 'mensajeria', num: '07', name: 'Mensajería', category: 'encargos' },
  { id: 'paqueteria', num: '08', name: 'Paquetería', category: 'encargos' },
  { id: 'gas-licuado', num: '09', name: 'Gas licuado', category: 'hogar' }
];

const SIM_LOCATION_STATES = {
  success: {
    tone: 'ok',
    icon: 'check',
    title: 'Ubicación simulada obtenida (solo local)',
    text: 'Ejemplo de respuesta favorable del navegador. En una integración real, esta referencia ayudaría a indicar el punto de recogida únicamente si decides compartirla.',
    detail: 'Coordenadas ficticias de demostración: -17.3935, -66.1570 · Precisión referencial: ±25 m · Ningún dato salió de tu dispositivo.',
    shareText: 'Referencia de demostración (simulada): -17.3935, -66.1570 (Cochabamba, datos ficticios sin envío).'
  },
  denied: {
    tone: 'warn',
    icon: 'shield',
    title: 'Permiso de ubicación denegado',
    text: 'Si prefieres no autorizar el GPS o rechazaste el aviso del navegador, puedes escribir tu calle, esquina o referencia visual en el formulario manual.',
    detail: 'Estado simulado: PERMISSION_DENIED (código 1). Usa la alternativa manual para preparar tu consulta.',
    shareText: ''
  },
  timeout: {
    tone: 'warn',
    icon: 'clock',
    title: 'Tiempo de espera agotado',
    text: 'El dispositivo tardó demasiado en responder. Puedes reintentar la prueba voluntaria o completar la referencia manual para continuar sin demoras.',
    detail: 'Estado simulado: TIMEOUT (código 3). No se guardaron ni enviaron coordenadas.',
    shareText: ''
  },
  unavailable: {
    tone: 'err',
    icon: 'alert',
    title: 'Ubicación no disponible en este equipo',
    text: 'El navegador o el entorno actual no puede determinar una posición precisa. Continúa con la referencia manual escribiendo zona y esquina cercana.',
    detail: 'Estado simulado: POSITION_UNAVAILABLE (código 2). Flujo alternativo manual siempre disponible.',
    shareText: ''
  },
  blocked: {
    tone: 'err',
    icon: 'block',
    title: 'Apertura externa bloqueada por el navegador',
    text: 'Cuando el navegador impide abrir una aplicación externa de mapa o mensajería, mostramos el texto local para que puedas copiarlo manualmente.',
    detail: 'Estado simulado: ventana externa bloqueada. Ninguna pestaña ni servicio externo fue invocado.',
    shareText: ''
  }
};

const ICON_PATHS = {
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-14v.01M11 12h1v4h1',
  check: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-4',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-14v4l3 2',
  alert: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0ZM12 9v4M12 17h.01',
  block: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM4.93 4.93l14.14 14.14',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z',
  message: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z'
};

const state = {
  selectedService: 'Taxi puerta a puerta',
  manualZone: '',
  manualReference: '',
  activeLocationText: '',
  lastContactAction: 'idle', // 'idle' | 'call' | 'whatsapp' | 'blocked'
  lastLocationState: 'idle'
};

function setStatusIcon(svgEl, iconKey) {
  if (!svgEl) return;
  const path = svgEl.querySelector('path');
  if (path && ICON_PATHS[iconKey]) {
    path.setAttribute('d', ICON_PATHS[iconKey]);
  }
}

function buildDraftText() {
  const lines = [
    'Radio Móvil Crepúsculo — Consulta de demostración (sin envío real)',
    `Servicio de interés: ${state.selectedService}`,
    'Ciudad: Cochabamba, Bolivia'
  ];

  const manualParts = [state.manualZone, state.manualReference].filter(Boolean);
  if (manualParts.length > 0) {
    lines.push(`Referencia manual local: ${manualParts.join(' — ')}`);
  } else if (state.activeLocationText) {
    lines.push(state.activeLocationText);
  } else {
    lines.push('Referencia de ubicación: Pendiente (no compartida).');
  }

  lines.push('Nota: Texto generado localmente en este prototipo. No se envió ni registró ninguna solicitud.');
  return lines.join('\n');
}

function renderDraftPreview() {
  const preview = document.getElementById('draft-preview');
  if (preview) {
    preview.textContent = buildDraftText();
  }
}

function updateContactStatus(mode) {
  state.lastContactAction = mode;
  const box = document.getElementById('contact-status-box');
  const icon = document.getElementById('contact-status-icon');
  const title = document.getElementById('contact-status-title');
  const text = document.getElementById('contact-status-text');
  const detail = document.getElementById('contact-status-detail');

  if (!box || !title || !text || !detail) return;

  if (mode === 'call') {
    box.dataset.tone = 'ok';
    setStatusIcon(icon, 'phone');
    title.textContent = 'Demostración de llamada telefónica (destino inerte)';
    text.textContent =
      'En el sitio definitivo, este botón abriría el marcador del teléfono con el número oficial verificado de Radio Móvil Crepúsculo. Aquí no se inició ninguna llamada.';
    detail.textContent = `Servicio seleccionado: ${state.selectedService} · Destino simulado sin número real.`;
  } else if (mode === 'whatsapp') {
    box.dataset.tone = 'ok';
    setStatusIcon(icon, 'message');
    title.textContent = 'Borrador de WhatsApp listo solo en pantalla (no enviado)';
    text.textContent =
      'Preparamos el mensaje de prueba abajo para que evalúes el flujo. Ningún mensaje fue enviado y no se abrió ninguna ventana de WhatsApp real.';
    detail.textContent = `Servicio seleccionado: ${state.selectedService} · Destino inerte de demostración.`;
  } else if (mode === 'blocked') {
    box.dataset.tone = 'err';
    setStatusIcon(icon, 'block');
    title.textContent = 'Apertura externa bloqueada (simulación)';
    text.textContent =
      'Si el navegador o un bloqueador impide abrir la aplicación de llamadas o WhatsApp, el usuario conserva el texto local aquí y puede copiarlo manualmente sin perder su avance.';
    detail.textContent = 'No se realizó ningún intento de conexión ni redirección externa.';
  } else {
    box.dataset.tone = 'neutral';
    setStatusIcon(icon, 'info');
    title.textContent = 'Listo para probar los flujos de contacto';
    text.textContent =
      'Elige un servicio y pulsa cualquiera de los botones de demostración. Ninguna acción envía mensajes, realiza llamadas ni registra reservas.';
    detail.textContent = 'Entorno local · Sin integraciones operativas.';
  }

  renderDraftPreview();
}

function renderLocationStatus({ tone, icon, title, text, detail, shareText }, activeSimKey = null) {
  const box = document.getElementById('location-status-box');
  const iconEl = document.getElementById('location-status-icon');
  const titleEl = document.getElementById('location-status-title');
  const textEl = document.getElementById('location-status-text');
  const detailEl = document.getElementById('location-status-detail');

  if (!box || !titleEl || !textEl || !detailEl) return;

  box.dataset.tone = tone;
  setStatusIcon(iconEl, icon);
  titleEl.textContent = title;
  textEl.textContent = text;
  detailEl.textContent = detail;

  state.activeLocationText = shareText || '';
  state.lastLocationState = activeSimKey || tone;

  document.querySelectorAll('[data-sim-state]').forEach((btn) => {
    const isActive = activeSimKey && btn.dataset.simState === activeSimKey;
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  renderDraftPreview();
}

function setupMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const panel = document.getElementById('mobile-nav-panel');
  if (!toggle || !panel) return;

  const closeMenu = (restoreFocus = false) => {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú de navegación');
    if (restoreFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    const isOpen = !panel.hidden;
    if (isOpen) {
      closeMenu(false);
    } else {
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Cerrar menú de navegación');
      const firstLink = panel.querySelector('a');
      if (firstLink) firstLink.focus();
    }
  });

  panel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      closeMenu(true);
    }
  });
}

function setupImageFallbacks() {
  document.querySelectorAll('.media-frame img').forEach((img) => {
    const markBroken = () => {
      const frame = img.closest('.media-frame');
      if (frame) frame.classList.add('is-broken');
    };
    img.addEventListener('error', markBroken);
    if (img.complete && img.naturalWidth === 0) {
      markBroken();
    }
  });
}

function setupServiceFilters() {
  const filterBtns = document.querySelectorAll('[data-filter]');
  const items = document.querySelectorAll('.service-item');
  const countLive = document.getElementById('services-filter-status');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.filter;
      filterBtns.forEach((other) => {
        other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
      });

      let visibleCount = 0;
      items.forEach((item) => {
        const match = target === 'all' || item.dataset.category === target;
        item.hidden = !match;
        if (match) visibleCount += 1;
      });

      if (countLive) {
        countLive.textContent =
          target === 'all'
            ? `Mostrando los ${visibleCount} servicios confirmados.`
            : `Mostrando ${visibleCount} ${visibleCount === 1 ? 'servicio' : 'servicios'} en esta categoría.`;
      }
    });
  });
}

function setupContactDemo() {
  const serviceSelect = document.getElementById('service-select');
  const blockToggle = document.getElementById('simulate-blocked-toggle');
  const callBtn = document.getElementById('demo-call-btn');
  const waBtn = document.getElementById('demo-wa-btn');
  const blockedBtn = document.getElementById('demo-blocked-btn');
  const copyBtn = document.getElementById('copy-draft-btn');
  const copyFeedback = document.getElementById('copy-feedback');

  if (serviceSelect) {
    serviceSelect.addEventListener('change', () => {
      state.selectedService = serviceSelect.value;
      renderDraftPreview();
      if (state.lastContactAction !== 'idle') {
        updateContactStatus(state.lastContactAction);
      }
    });
  }

  const runAction = (action) => {
    if (blockToggle && blockToggle.checked && (action === 'call' || action === 'whatsapp')) {
      updateContactStatus('blocked');
    } else {
      updateContactStatus(action);
    }
  };

  if (callBtn) callBtn.addEventListener('click', () => runAction('call'));
  if (waBtn) waBtn.addEventListener('click', () => runAction('whatsapp'));
  if (blockedBtn) blockedBtn.addEventListener('click', () => updateContactStatus('blocked'));

  document.querySelectorAll('[data-select-service]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.selectService;
      if (!name) return;
      state.selectedService = name;
      if (serviceSelect) serviceSelect.value = name;
      updateContactStatus('whatsapp');
      const contactSection = document.getElementById('contacto');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      if (serviceSelect) {
        setTimeout(() => serviceSelect.focus({ preventScroll: true }), 220);
      }
    });
  });

  document.querySelectorAll('[data-dock-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.dockAction;
      runAction(action === 'call' ? 'call' : 'whatsapp');
      const contactSection = document.getElementById('contacto');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const draft = buildDraftText();
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(draft);
          if (copyFeedback) copyFeedback.textContent = 'Texto de prueba copiado localmente.';
        } else {
          throw new Error('clipboard unavailable');
        }
      } catch {
        // Alternativa manual segura cuando el portapapeles no está disponible
        const fallbackArea = document.createElement('textarea');
        fallbackArea.value = draft;
        fallbackArea.setAttribute('readonly', '');
        fallbackArea.style.position = 'fixed';
        fallbackArea.style.opacity = '0';
        document.body.appendChild(fallbackArea);
        fallbackArea.select();
        let copied = false;
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
        document.body.removeChild(fallbackArea);
        if (copyFeedback) {
          copyFeedback.textContent = copied
            ? 'Texto de prueba copiado localmente.'
            : 'No fue posible copiar automáticamente; selecciona y copia el texto de arriba.';
        }
      }
    });
  }
}

function setupLocationDemo() {
  const form = document.getElementById('manual-location-form');
  const zoneSelect = document.getElementById('manual-zone');
  const refInput = document.getElementById('manual-reference');
  const clearBtn = document.getElementById('manual-clear-btn');
  const manualFeedback = document.getElementById('manual-feedback');
  const geoBtn = document.getElementById('request-geo-btn');
  const focusManualBtn = document.getElementById('focus-manual-btn');

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const zone = zoneSelect ? zoneSelect.value.trim() : '';
      const reference = refInput ? refInput.value.trim() : '';

      if (!zone && !reference) {
        if (manualFeedback) {
          manualFeedback.textContent = 'Escribe al menos una calle, esquina o referencia para guardar el ejemplo local.';
        }
        if (refInput) refInput.focus();
        return;
      }

      state.manualZone = zone;
      state.manualReference = reference;
      state.activeLocationText = '';
      renderDraftPreview();

      if (manualFeedback) {
        manualFeedback.textContent =
          'Referencia guardada únicamente en esta pestaña e incluida en tu borrador local de consulta.';
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (zoneSelect) zoneSelect.value = '';
      if (refInput) refInput.value = '';
      state.manualZone = '';
      state.manualReference = '';
      state.activeLocationText = '';
      if (manualFeedback) {
        manualFeedback.textContent = 'Referencia manual borrada de la memoria local.';
      }
      renderLocationStatus({
        tone: 'neutral',
        icon: 'info',
        title: 'Sin ubicación seleccionada',
        text: 'Puedes intentar una lectura voluntaria en tu navegador, simular cualquiera de los cinco estados o escribir una referencia manual.',
        detail: 'Ninguna coordenada se almacena ni se transmite a servidores.',
        shareText: ''
      });
    });
  }

  if (focusManualBtn) {
    focusManualBtn.addEventListener('click', () => {
      if (refInput) {
        refInput.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
        setTimeout(() => refInput.focus({ preventScroll: true }), 180);
      }
    });
  }

  document.querySelectorAll('[data-sim-state]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.simState;
      const preset = SIM_LOCATION_STATES[key];
      if (preset) {
        renderLocationStatus(preset, key);
      }
    });
  });

  if (geoBtn) {
    geoBtn.addEventListener('click', () => {
      if (!('geolocation' in navigator)) {
        renderLocationStatus(
          {
            tone: 'err',
            icon: 'alert',
            title: 'Geolocalización no compatible',
            text: 'Tu navegador no ofrece acceso a la ubicación geográfica. Utiliza el formulario manual para describir dónde te encuentras.',
            detail: 'Alternativa manual lista a la izquierda. No se enviaron datos.',
            shareText: ''
          },
          'unavailable'
        );
        return;
      }

      renderLocationStatus({
        tone: 'neutral',
        icon: 'clock',
        title: 'Esperando respuesta voluntaria del navegador',
        text: 'Si aparece un aviso de permiso, puedes aceptarlo o rechazarlo. Las coordenadas no salen de este dispositivo.',
        detail: 'Tiempo máximo de espera: 8 segundos.',
        shareText: ''
      });

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(5);
          const lng = pos.coords.longitude.toFixed(5);
          const acc = Math.round(pos.coords.accuracy);
          renderLocationStatus({
            tone: 'ok',
            icon: 'check',
            title: 'Ubicación obtenida localmente',
            text: 'Lectura realizada exclusivamente en tu navegador. No fue enviada a ningún servidor ni compartida con terceros.',
            detail: `Coordenadas locales: ${lat}, ${lng} · Precisión aprox.: ±${acc} m.`,
            shareText: `Coordenadas locales (no enviadas): ${lat}, ${lng} (±${acc} m).`
          });
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            renderLocationStatus(
              {
                tone: 'warn',
                icon: 'shield',
                title: 'Permiso de ubicación denegado',
                text: 'No otorgaste permiso para leer tu posición. Completa el formulario manual para continuar sin usar GPS.',
                detail: 'Código del navegador: PERMISSION_DENIED (1).',
                shareText: ''
              },
              'denied'
            );
          } else if (error.code === error.TIMEOUT) {
            renderLocationStatus(
              {
                tone: 'warn',
                icon: 'clock',
                title: 'Tiempo de espera agotado',
                text: 'No fue posible obtener la ubicación dentro del límite de 8 segundos. Puedes reintentar o usar la referencia manual.',
                detail: 'Código del navegador: TIMEOUT (3).',
                shareText: ''
              },
              'timeout'
            );
          } else {
            renderLocationStatus(
              {
                tone: 'err',
                icon: 'alert',
                title: 'Ubicación no disponible',
                text: 'El navegador informó que no puede determinar la posición en este momento. Usa el formulario manual como alternativa.',
                detail: 'Código del navegador: POSITION_UNAVAILABLE (2).',
                shareText: ''
              },
              'unavailable'
            );
          }
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 }
      );
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setupMobileMenu();
  setupImageFallbacks();
  setupServiceFilters();
  setupContactDemo();
  setupLocationDemo();
  updateContactStatus('idle');
  renderDraftPreview();
});
