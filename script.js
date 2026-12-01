document.documentElement.classList.add("has-js");

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

const siteHeader = document.querySelector(".site-header");
const navigationToggle = document.querySelector(".nav-toggle");
const primaryNavigation = document.querySelector("#primary-navigation");

function textWraps(element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  const linePositions = new Set(
    [...range.getClientRects()].map((rect) => Math.round(rect.top)),
  );
  return linePositions.size > 1;
}

if (siteHeader && navigationToggle && primaryNavigation) {
  const submenuItems = [
    ...primaryNavigation.querySelectorAll(".nav-item-has-submenu"),
  ];

  const setSubmenuOpen = (item, isOpen) => {
    item.classList.toggle("is-submenu-open", isOpen);
    const toggle = item.querySelector(".nav-submenu-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", String(isOpen));
  };

  const closeAllSubmenus = (exceptItem = null) => {
    submenuItems.forEach((item) => {
      if (item !== exceptItem) setSubmenuOpen(item, false);
    });
  };

  const setNavigationOpen = (isOpen) => {
    siteHeader.classList.toggle("is-menu-open", isOpen);
    navigationToggle.setAttribute("aria-expanded", String(isOpen));
    navigationToggle.setAttribute(
      "aria-label",
      isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación",
    );
    if (!isOpen) closeAllSubmenus();
  };

  navigationToggle.addEventListener("click", () => {
    setNavigationOpen(
      navigationToggle.getAttribute("aria-expanded") !== "true",
    );
  });

  submenuItems.forEach((item) => {
    const toggle = item.querySelector(".nav-submenu-toggle");
    if (!toggle) return;

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = !item.classList.contains("is-submenu-open");
      closeAllSubmenus(willOpen ? item : null);
      setSubmenuOpen(item, willOpen);
    });
  });

  primaryNavigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) setNavigationOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    const activeSubmenu = submenuItems.find(
      (item) =>
        item.classList.contains("is-submenu-open") ||
        item.contains(document.activeElement),
    );

    if (navigationToggle.getAttribute("aria-expanded") === "true") {
      setNavigationOpen(false);
      navigationToggle.focus();
      return;
    }

    if (activeSubmenu) {
      const wasFocusedInside = activeSubmenu.contains(document.activeElement);
      closeAllSubmenus();
      if (wasFocusedInside) {
        activeSubmenu.querySelector(".nav-submenu-toggle")?.focus();
      }
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (
      siteHeader.classList.contains("is-menu-open") &&
      !siteHeader.contains(event.target)
    ) {
      setNavigationOpen(false);
      return;
    }

    if (!event.target.closest(".nav-item-has-submenu")) {
      closeAllSubmenus();
    }
  });

  const diagBtn = siteHeader.querySelector(".btn-diagnostico");
  const headerLabels = [
    ...primaryNavigation.querySelectorAll(".menu-item"),
    ...(diagBtn ? [diagBtn] : []),
  ];

  let headerLayoutRaf = 0;
  let lastHeaderWidth = 0;
  let lastViewportWidth = window.innerWidth;

  const updateHeaderLayout = () => {
    const wasCompact = siteHeader.classList.contains("is-compact");
    if (wasCompact && window.innerWidth > 900) {
      siteHeader.classList.remove("is-compact");
      void siteHeader.offsetWidth;
    }

    const shouldCompact =
      window.innerWidth <= 900 || headerLabels.some(textWraps);
    siteHeader.classList.toggle("is-compact", shouldCompact);

    if (!shouldCompact) setNavigationOpen(false);
    lastHeaderWidth = Math.round(siteHeader.getBoundingClientRect().width);
    lastViewportWidth = window.innerWidth;
  };

  const scheduleHeaderLayout = () => {
    if (headerLayoutRaf) return;
    headerLayoutRaf = requestAnimationFrame(() => {
      headerLayoutRaf = 0;
      updateHeaderLayout();
    });
  };

  window.addEventListener("resize", () => {
    if (window.innerWidth !== lastViewportWidth) {
      scheduleHeaderLayout();
    }
  });
  if ("ResizeObserver" in window) {
    const headerObserver = new ResizeObserver((entries) => {
      const shouldUpdate = entries.some((entry) => {
        if (entry.target === siteHeader) {
          const width = Math.round(entry.contentRect.width);
          return width !== lastHeaderWidth;
        }
        return !siteHeader.classList.contains("is-compact");
      });
      if (shouldUpdate) scheduleHeaderLayout();
    });
    headerObserver.observe(siteHeader);
    headerLabels.forEach((label) => headerObserver.observe(label));
  }
  document.fonts?.ready.then(scheduleHeaderLayout);
  updateHeaderLayout();
}

const hero = document.querySelector(".hero");

if (hero) {
  if (siteHeader) {
    const updateHeaderSurface = () => {
      // The hero's bottom padding is the light fade zone, so the dark area ends earlier.
      const darkBottom =
        hero.getBoundingClientRect().bottom -
        parseFloat(getComputedStyle(hero).paddingBottom) * 0.6;
      siteHeader.classList.toggle("is-at-top", window.scrollY <= 8);
      siteHeader.classList.toggle(
        "is-over-hero",
        darkBottom > siteHeader.offsetHeight,
      );
    };

    let headerSurfaceRaf = 0;
    const scheduleHeaderSurface = () => {
      if (headerSurfaceRaf) return;
      headerSurfaceRaf = requestAnimationFrame(() => {
        headerSurfaceRaf = 0;
        updateHeaderSurface();
      });
    };

    window.addEventListener("scroll", scheduleHeaderSurface, { passive: true });
    window.addEventListener("resize", scheduleHeaderSurface);
    updateHeaderSurface();
  }

  const syncHeroHeight = () => {
    hero.parentElement.style.setProperty("--hero-h", `${hero.offsetHeight}px`);
  };

  if ("ResizeObserver" in window)
    new ResizeObserver(syncHeroHeight).observe(hero);
  syncHeroHeight();

  const setActiveAccent = (accent) => {
    if (accent) hero.dataset.activeAccent = accent;
    else delete hero.dataset.activeAccent;
  };

  const heroCards = [...hero.querySelectorAll(".hero-card")];
  heroCards.forEach((card) => {
    const activate = () => setActiveAccent(card.dataset.accent);
    const releaseIfIdle = () => {
      if (card.matches(":hover") || card.contains(document.activeElement))
        return;
      const activeCard = heroCards.find(
        (other) =>
          other !== card &&
          (other.matches(":hover") || other.contains(document.activeElement)),
      );
      if (activeCard) {
        setActiveAccent(activeCard.dataset.accent);
        return;
      }
      if (hero.dataset.activeAccent === card.dataset.accent) setActiveAccent();
    };

    card.addEventListener("pointerenter", activate);
    card.addEventListener("focusin", activate);
    card.addEventListener("pointerleave", releaseIfIdle);
    // focusout fires before focus moves, so check once activeElement is updated.
    card.addEventListener("focusout", () =>
      requestAnimationFrame(releaseIfIdle),
    );
  });
}

function initHeroInteraction() {
  try {
    if (!hero || !window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;
    let hasPoint = false;

    const resetHeroParallax = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      hasPoint = false;
      hero.classList.remove("is-pointer-active");
      hero.style.setProperty("--parallax-x", "0px");
      hero.style.setProperty("--parallax-y", "0px");
    };

    const step = () => {
      rafId = 0;
      if (reducedMotionQuery.matches) {
        resetHeroParallax();
        return;
      }
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;

      if (Math.hypot(targetX - currentX, targetY - currentY) < 0.4) {
        currentX = targetX;
        currentY = targetY;
      } else {
        rafId = requestAnimationFrame(step);
      }

      const parallaxX = (currentX / rect.width - 0.5) * -14;
      const parallaxY = (currentY / rect.height - 0.5) * -10;

      hero.style.setProperty("--cursor-x", `${currentX.toFixed(1)}px`);
      hero.style.setProperty("--cursor-y", `${currentY.toFixed(1)}px`);
      hero.style.setProperty("--parallax-x", `${parallaxX.toFixed(2)}px`);
      hero.style.setProperty("--parallax-y", `${parallaxY.toFixed(2)}px`);
    };

    hero.addEventListener("pointermove", (event) => {
      if (reducedMotionQuery.matches) return;
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      targetX = event.clientX - rect.left;
      targetY = event.clientY - rect.top;

      if (!hasPoint) {
        currentX = rect.width * 0.5;
        currentY = rect.height * 0.42;
        hasPoint = true;
      }

      hero.classList.add("is-pointer-active");
      if (!rafId) rafId = requestAnimationFrame(step);
    });

    hero.addEventListener("pointerleave", resetHeroParallax);

    const cardResetters = [];
    hero.querySelectorAll(".hero-card").forEach((card) => {
      const resetTilt = () => {
        card.classList.remove("is-tilting");
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      };
      cardResetters.push(resetTilt);

      card.addEventListener("pointerenter", () => {
        if (reducedMotionQuery.matches) return;
        card.classList.add("is-tilting");
      });

      card.addEventListener("pointermove", (event) => {
        if (reducedMotionQuery.matches) {
          resetTilt();
          return;
        }
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const nx = x / rect.width - 0.5;
        const ny = y / rect.height - 0.5;

        card.style.setProperty("--card-x", `${x.toFixed(1)}px`);
        card.style.setProperty("--card-y", `${y.toFixed(1)}px`);
        card.style.setProperty("--tilt-x", `${(-ny * 9).toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${(nx * 10).toFixed(2)}deg`);
      });

      card.addEventListener("pointerleave", resetTilt);
      card.addEventListener("pointercancel", resetTilt);
    });

    reducedMotionQuery.addEventListener?.("change", (event) => {
      if (!event.matches) return;
      resetHeroParallax();
      cardResetters.forEach((resetTilt) => resetTilt());
    });
  } catch {
    // Mantiene el hero funcional si falla la inicialización interactiva.
  }
}

initHeroInteraction();

const serviceSection = document.querySelector(".service-section");
if (serviceSection && "IntersectionObserver" in window) {
  const serviceObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      serviceSection.classList.add("is-visible");
      serviceObserver.disconnect();
    },
    { threshold: 0.18 },
  );
  serviceObserver.observe(serviceSection);
} else {
  serviceSection?.classList.add("is-visible");
}

if (serviceSection) {
  serviceSection.querySelectorAll(".service-panel").forEach((panel) => {
    const cta = panel.querySelector(".service-card-cta");
    if (!cta) return;

    panel.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      if (window.getSelection()?.toString()) return;
      window.location.href = cta.href;
    });

    panel.addEventListener("keydown", (event) => {
      if (event.target !== panel) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      window.location.href = cta.href;
    });
  });
}

function initIndustriesSection() {
  try {
    const industriesSection = document.querySelector(".industries-section");
    const tabsList = industriesSection?.querySelector(".industries-tabs");
    const tabs = tabsList ? [...tabsList.querySelectorAll(".industry-tab")] : [];
    const panelShell = industriesSection?.querySelector(
      ".industries-panel-shell",
    );
    const connector = panelShell?.querySelector(".industries-connector");
    const panels = panelShell
      ? [...panelShell.querySelectorAll(".industry-panel")]
      : [];
    const stage = industriesSection?.querySelector(".industries-stage");

    if (
      !industriesSection ||
      !tabsList ||
      !tabs.length ||
      !panelShell ||
      !panels.length
    ) {
      return;
    }

    const markInteractive = () => {
      industriesSection.classList.add("is-interactive");
    };

    const ACTIVE_FLEX = 2.15;
    const INACTIVE_FLEX = 0.78;

    const getActiveTab = () =>
      tabs.find(
        (tab) => tab.dataset.sector === industriesSection.dataset.activeSector,
      ) ||
      tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ||
      tabs[0];

    const syncIndustryOrigin = (activeTab, { predicted = false } = {}) => {
      if (!activeTab) return;

      const tabsStyles = getComputedStyle(tabsList);
      const isHorizontal =
        tabsStyles.gridTemplateColumns.trim().split(/\s+/).length > 1;
      tabsList.setAttribute(
        "aria-orientation",
        isHorizontal ? "horizontal" : "vertical",
      );

      let offsetY;
      let tabHeight;
      let centerY;

      if (predicted && tabsStyles.flexDirection === "column") {
        const gap = parseFloat(tabsStyles.rowGap) || 12;
        const minH = parseFloat(getComputedStyle(activeTab).minHeight) || 92;
        const available = Math.max(
          0,
          tabsList.clientHeight - gap * (tabs.length - 1),
        );
        const inactiveH = Math.max(
          minH,
          (available * INACTIVE_FLEX) /
            (ACTIVE_FLEX + INACTIVE_FLEX * (tabs.length - 1)),
        );
        const activeH = Math.max(
          minH,
          available - inactiveH * (tabs.length - 1),
        );
        const activeIndex = tabs.indexOf(activeTab);

        offsetY = Math.round(activeIndex * (inactiveH + gap));
        tabHeight = Math.round(activeH);
        centerY = Math.round(offsetY + tabHeight / 2);
      } else {
        const tabRect = activeTab.getBoundingClientRect();
        const shellRect = panelShell.getBoundingClientRect();
        offsetY = Math.round(tabRect.top - shellRect.top);
        tabHeight = Math.round(tabRect.height);
        centerY = Math.round(offsetY + tabHeight / 2);
      }

      panelShell.style.setProperty("--origin-y", `${centerY}px`);
      panelShell.style.setProperty("--connector-y", `${offsetY}px`);
      panelShell.style.setProperty("--connector-h", `${tabHeight}px`);
    };

    let pulseRaf = 0;

    const activateIndustrySector = (
      sector,
      { animate = true, moveFocus = false } = {},
    ) => {
      const activeTab =
        tabs.find((tab) => tab.dataset.sector === sector) || tabs[0];
      const targetSector = activeTab.dataset.sector;

      if (animate && industriesSection.dataset.activeSector === targetSector) {
        if (moveFocus) {
          activeTab.focus();
        }
        return;
      }

      const activePanel = panels.find(
        (panel) => panel.dataset.sector === targetSector,
      );

      industriesSection.dataset.activeSector = targetSector;

      tabs.forEach((tab) => {
        const isSelected = tab === activeTab;
        tab.setAttribute("aria-selected", String(isSelected));
        tab.setAttribute("tabindex", isSelected ? "0" : "-1");
      });

      panels.forEach((panel) => {
        const isActive = panel === activePanel;
        panel.classList.toggle("is-active", isActive);
        panel.setAttribute("aria-hidden", String(!isActive));
        panel.inert = !isActive;
      });

      syncIndustryOrigin(activeTab, { predicted: animate });

      if (animate && connector) {
        if (pulseRaf) {
          cancelAnimationFrame(pulseRaf);
          pulseRaf = 0;
        }
        connector.classList.remove("is-pulsing");
        pulseRaf = requestAnimationFrame(() => {
          pulseRaf = 0;
          connector.classList.add("is-pulsing");
        });
      }

      if (animate && activePanel) {
        panels.forEach((panel) => panel.classList.remove("is-animating"));
        activePanel.classList.add("is-animating");
      }

      if (moveFocus) {
        activeTab.focus();
      }
    };

    if (connector) {
      connector.addEventListener("animationend", () => {
        connector.classList.remove("is-pulsing");
      });
    }

    tabsList.addEventListener("pointerenter", markInteractive, { once: true });
    tabsList.addEventListener("click", markInteractive, { once: true });

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        markInteractive();
        activateIndustrySector(tab.dataset.sector, { animate: true });
      });
    });

    tabsList.addEventListener("keydown", (event) => {
      const currentTab = event.target.closest(".industry-tab");
      if (!currentTab) return;

      const currentIndex = tabs.indexOf(currentTab);
      if (currentIndex === -1) return;

      const isHorizontal =
        getComputedStyle(tabsList).gridTemplateColumns.trim().split(/\s+/)
          .length > 1;

      let nextIndex = null;

      if (event.key === "ArrowDown" || (isHorizontal && event.key === "ArrowRight")) {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (
        event.key === "ArrowUp" ||
        (isHorizontal && event.key === "ArrowLeft")
      ) {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex === null) return;

      event.preventDefault();
      markInteractive();
      activateIndustrySector(tabs[nextIndex].dataset.sector, {
        animate: true,
        moveFocus: true,
      });
    });

    let resizeRaf = 0;
    const scheduleOriginSync = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        syncIndustryOrigin(getActiveTab());
      });
    };

    window.addEventListener("resize", scheduleOriginSync);

    tabsList.addEventListener("transitionend", (event) => {
      if (
        event.propertyName === "flex-grow" &&
        event.target === getActiveTab()
      ) {
        syncIndustryOrigin(getActiveTab());
      }
    });

    if ("ResizeObserver" in window && stage) {
      const stageObserver = new ResizeObserver(scheduleOriginSync);
      stageObserver.observe(stage);
    }

    document.fonts?.ready.then(() => syncIndustryOrigin(getActiveTab()));

    activateIndustrySector(industriesSection.dataset.activeSector || "lab", {
      animate: false,
    });

    if ("IntersectionObserver" in window) {
      const industriesObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          industriesSection.classList.add("is-visible");
          setTimeout(markInteractive, 750);
          industriesObserver.disconnect();
        },
        { threshold: 0.18 },
      );
      industriesObserver.observe(industriesSection);
    } else {
      industriesSection.classList.add("is-visible");
      markInteractive();
    }
  } catch {
    // Mantiene el contenido accesible aunque falle la inicialización interactiva.
  }
}

initIndustriesSection();

function initMethodSection() {
  try {
    const methodSection = document.querySelector(".method-section");
    const cardsGrid = methodSection?.querySelector(".method-cards");
    const cards = cardsGrid
      ? [...cardsGrid.querySelectorAll(".method-flip-card")]
      : [];

    if (!methodSection || !cardsGrid || !cards.length) {
      return;
    }

    const markInteractive = () => {
      methodSection.classList.add("is-interactive");
    };

    const syncCardFaces = (card, isFlipped) => {
      card.setAttribute("aria-pressed", String(isFlipped));
      card
        .querySelector(".method-face--front")
        ?.setAttribute("aria-hidden", String(isFlipped));
      card
        .querySelector(".method-face--back")
        ?.setAttribute("aria-hidden", String(!isFlipped));
    };

    cardsGrid.addEventListener("pointerenter", markInteractive, { once: true });

    cards.forEach((card) => {
      syncCardFaces(card, card.classList.contains("is-flipped"));
      card.addEventListener("click", () => {
        const isFlipped = card.classList.toggle("is-flipped");
        syncCardFaces(card, isFlipped);
        methodSection.classList.add("has-flipped");
        if (isFlipped) {
          methodSection.dataset.activePhase = card.dataset.phase || "1";
        }
        markInteractive();
      });
    });

    if ("IntersectionObserver" in window) {
      const methodObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          methodSection.classList.add("is-visible");
          setTimeout(markInteractive, 750);
          methodObserver.disconnect();
        },
        { threshold: 0.15 },
      );
      methodObserver.observe(methodSection);
    } else {
      methodSection.classList.add("is-visible");
      markInteractive();
    }
  } catch {
    // Mantiene el contenido accesible aunque falle la inicialización interactiva.
  }
}

initMethodSection();

function initResourcesDiagnostic() {
  try {
    const QUESTIONS = [
      {
        text: "¿Tus sistemas computarizados críticos utilizan usuarios individuales (sin cuentas compartidas)?",
        priority:
          "Eliminar cuentas compartidas e implementar perfiles individuales con control de accesos.",
      },
      {
        text: "¿Tus hojas de cálculo críticas tienen fórmulas protegidas y control de versiones?",
        priority:
          "Bloquear fórmulas críticas, establecer control de versiones y verificar hojas de cálculo clave.",
      },
      {
        text: "¿Cuentas con registros automáticos para rastrear quién modificó un dato, cuándo y por qué?",
        priority:
          "Habilitar pistas de auditoría automáticas y revisión periódica de registros electrónicos.",
      },
      {
        text: "¿Los respaldos de datos crudos se prueban periódicamente para verificar su recuperación?",
        priority:
          "Documentar una rutina periódica de respaldo y pruebas reales de restauración de datos crudos.",
      },
      {
        text: "¿Existe un proceso formal para evaluar riesgos y volver a probar tras una actualización?",
        priority:
          "Establecer control de cambios basado en riesgo antes de aplicar actualizaciones a sistemas críticos.",
      },
    ];

    const computeDiagnosticResult = (answers) => {
      const total = answers.reduce((sum, val) => sum + (Number(val) || 0), 0);

      let level = "low";
      let title = "Base sólida de cumplimiento";
      let summary =
        "Tu operación muestra controles maduros. Un diagnóstico focalizado te permitirá sostener el estado validado ante cambios y futuras inspecciones.";

      if (total <= 4) {
        level = "high";
        title = "Exposición alta ante auditoría";
        summary =
          "Existen brechas sensibles en el control y trazabilidad de tus datos críticos que conviene atender antes de una inspección oficial.";
      } else if (total <= 7) {
        level = "medium";
        title = "Cumplimiento parcial";
        summary =
          "Cuentas con buenas prácticas iniciales, pero hay puntos clave sin formalizar que pueden generar observaciones en una auditoría.";
      }

      const gapIndices = answers
        .map((score, index) => ({ score: Number(score) || 0, index }))
        .filter((item) => item.score < 2)
        .sort((a, b) => a.score - b.score || a.index - b.index)
        .slice(0, 2)
        .map((item) => item.index);

      const priorities =
        gapIndices.length > 0
          ? gapIndices.map((index) => QUESTIONS[index].priority)
          : [
              "Mantener revisiones periódicas de accesos, respaldos y pistas de auditoría.",
              "Asegurar la evaluación de impacto antes de cualquier actualización o cambio de plataforma.",
            ];

      return { total, level, title, summary, priorities };
    };

    const section = document.querySelector(".resources-section");
    const meter = section?.querySelector("#diagnostic-meter");
    const meterCount = section?.querySelector("#diagnostic-meter-count");
    const meterValue = section?.querySelector("#diagnostic-meter-value");
    const meterStatus = section?.querySelector("#diagnostic-meter-status");
    const meterTrack = section?.querySelector("#diagnostic-meter-track");
    const segments = section
      ? [...section.querySelectorAll(".diagnostic-segment")]
      : [];
    const stepLabel = section?.querySelector("#diagnostic-step-label");
    const questionView = section?.querySelector("#diagnostic-question-view");
    const questionText = section?.querySelector("#diagnostic-question-text");
    const options = section
      ? [...section.querySelectorAll(".diagnostic-option")]
      : [];
    const backBtn = section?.querySelector("#diagnostic-back-btn");
    const resultView = section?.querySelector("#diagnostic-result-view");
    const resultLevel = section?.querySelector("#diagnostic-result-level");
    const resultSummary = section?.querySelector("#diagnostic-result-summary");
    const prioritiesList = section?.querySelector(
      "#diagnostic-priorities-list",
    );
    const resetBtn = section?.querySelector("#diagnostic-reset-btn");

    if (
      !section ||
      !meter ||
      !meterCount ||
      !meterValue ||
      !meterStatus ||
      !meterTrack ||
      !segments.length ||
      !stepLabel ||
      !questionView ||
      !questionText ||
      !options.length ||
      !backBtn ||
      !resultView ||
      !resultLevel ||
      !resultSummary ||
      !prioritiesList ||
      !resetBtn
    ) {
      return;
    }

    const answers = Array(QUESTIONS.length).fill(null);
    let currentStep = 0;
    let maxReached = 0;
    let isTransitioning = false;
    let displayedPct = 0;
    let meterRaf = 0;

    const animateMeterValue = (targetPct) => {
      if (meterRaf) {
        cancelAnimationFrame(meterRaf);
        meterRaf = 0;
      }

      if (reducedMotionQuery.matches || displayedPct === targetPct) {
        displayedPct = targetPct;
        meterValue.textContent = `${targetPct}%`;
        return;
      }

      const startPct = displayedPct;
      const delta = targetPct - startPct;
      const duration = 380;
      const startTime = performance.now();

      const tick = (now) => {
        const elapsed = Math.min(1, (now - startTime) / duration);
        const eased = 1 - (1 - elapsed) ** 3;
        const current = Math.round(startPct + delta * eased);

        displayedPct = current;
        meterValue.textContent = `${current}%`;

        if (elapsed < 1) {
          meterRaf = requestAnimationFrame(tick);
        } else {
          displayedPct = targetPct;
          meterValue.textContent = `${targetPct}%`;
          meterRaf = 0;
        }
      };

      meterRaf = requestAnimationFrame(tick);
    };

    const updateLiveMeter = () => {
      const answeredCount = answers.filter((val) => val !== null).length;

      let pct = 0;
      let level = "idle";
      let status = "Responde para calcular";

      if (answeredCount > 0) {
        const sum = answers.reduce(
          (acc, val) => acc + (val !== null ? Number(val) : 0),
          0,
        );
        pct = Math.round((sum / (answeredCount * 2)) * 100);

        if (pct <= 45) {
          level = "high";
          status = "Exposición alta";
        } else if (pct <= 75) {
          level = "medium";
          status = "Cumplimiento parcial";
        } else {
          level = "low";
          status = "Base sólida";
        }
      }

      meter.dataset.level = level;
      meter.style.setProperty("--meter-pct", `${pct}%`);
      meterTrack.setAttribute("aria-valuenow", String(pct));
      meterCount.textContent = `${answeredCount} / ${QUESTIONS.length} respondidas`;
      meterStatus.textContent = status;
      animateMeterValue(pct);

      const isShowingResult = !resultView.hidden;
      segments.forEach((seg) => {
        const idx = Number(seg.dataset.step);
        const isDone = answers[idx] !== null;
        const isCurrent = !isShowingResult && idx === currentStep;
        seg.classList.toggle("is-done", isDone);
        seg.classList.toggle("is-current", isCurrent);
        seg.disabled = idx > maxReached;
      });
    };

    const renderQuestion = (index, { animate = true } = {}) => {
      questionView.hidden = false;
      resultView.hidden = true;
      questionView.classList.remove("is-leaving", "is-entering");

      stepLabel.textContent = `Pregunta 0${index + 1} de 0${QUESTIONS.length}`;
      questionText.textContent = QUESTIONS[index].text;

      options.forEach((btn) => {
        btn.classList.remove("is-picked");
        const isSelected =
          answers[index] !== null &&
          Number(btn.dataset.score) === answers[index];
        btn.classList.toggle("is-selected", isSelected);
      });

      backBtn.disabled = index === 0;
      updateLiveMeter();

      if (animate && !reducedMotionQuery.matches) {
        void questionView.offsetWidth;
        questionView.classList.add("is-entering");
      }
    };

    const renderResult = () => {
      const result = computeDiagnosticResult(answers);

      questionView.hidden = true;
      resultView.hidden = false;
      questionView.classList.remove("is-leaving", "is-entering");

      resultLevel.textContent = result.title;
      resultSummary.textContent = result.summary;

      prioritiesList.textContent = "";
      result.priorities.forEach((priorityText) => {
        const li = document.createElement("li");
        li.textContent = priorityText;
        prioritiesList.appendChild(li);
      });

      updateLiveMeter();
    };

    const selectOption = (btn) => {
      if (isTransitioning) return;
      isTransitioning = true;

      answers[currentStep] = Number(btn.dataset.score);
      maxReached = Math.max(
        maxReached,
        Math.min(QUESTIONS.length - 1, currentStep + 1),
      );

      options.forEach((opt) => opt.classList.toggle("is-picked", opt === btn));
      updateLiveMeter();

      const advance = () => {
        if (currentStep < QUESTIONS.length - 1) {
          currentStep += 1;
          renderQuestion(currentStep, { animate: true });
        } else {
          renderResult();
        }
        isTransitioning = false;
      };

      if (reducedMotionQuery.matches) {
        advance();
        return;
      }

      setTimeout(() => {
        questionView.classList.remove("is-entering");
        questionView.classList.add("is-leaving");
        setTimeout(advance, 190);
      }, 210);
    };

    options.forEach((btn) => {
      btn.addEventListener("click", () => selectOption(btn));
    });

    segments.forEach((seg) => {
      seg.addEventListener("click", () => {
        if (isTransitioning || seg.disabled) return;
        currentStep = Number(seg.dataset.step);
        renderQuestion(currentStep, { animate: true });
      });
    });

    backBtn.addEventListener("click", () => {
      if (isTransitioning || currentStep <= 0) return;
      currentStep -= 1;
      renderQuestion(currentStep, { animate: true });
    });

    resetBtn.addEventListener("click", () => {
      if (isTransitioning) return;
      answers.fill(null);
      currentStep = 0;
      maxReached = 0;
      renderQuestion(0, { animate: true });
    });

    document.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (questionView.hidden || isTransitioning) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.matches("input, textarea, select")
      ) {
        return;
      }

      const rect = section.getBoundingClientRect();
      const isInViewport =
        rect.top < window.innerHeight * 0.85 &&
        rect.bottom > window.innerHeight * 0.15;
      if (!section.contains(event.target) && !isInViewport) return;

      const keyToScore = { 1: 2, 2: 1, 3: 0 };
      if (!(event.key in keyToScore)) return;

      const targetScore = keyToScore[event.key];
      const targetOption = options.find(
        (opt) => Number(opt.dataset.score) === targetScore,
      );
      if (!targetOption) return;

      event.preventDefault();
      selectOption(targetOption);
    });

    if ("IntersectionObserver" in window) {
      const resourcesObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          section.classList.add("is-visible");
          resourcesObserver.disconnect();
        },
        { threshold: 0.15 },
      );
      resourcesObserver.observe(section);
    } else {
      section.classList.add("is-visible");
    }

    renderQuestion(0, { animate: false });
  } catch {
    // Mantiene el bloque accesible aunque falle la inicialización interactiva.
  }
}

initResourcesDiagnostic();

function initContactSection() {
  try {
    const footerYear = document.querySelector("#footer-year");
    if (footerYear) {
      footerYear.textContent = String(new Date().getFullYear());
    }

    document.querySelectorAll(".footer-placeholder-link").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
      });
    });

    const contactSection = document.querySelector(".contact-section");
    const form = contactSection?.querySelector("#contact-form");
    const nameInput = form?.querySelector("#contact-name");
    const emailInput = form?.querySelector("#contact-email");
    const companyInput = form?.querySelector("#contact-company");
    const sectorSelect = form?.querySelector("#contact-sector");
    const serviceSelect = form?.querySelector("#contact-service");
    const messageInput = form?.querySelector("#contact-message");
    const consentInput = form?.querySelector("#contact-consent");
    const submitBtn = form?.querySelector("#contact-submit");
    const clearBtn = form?.querySelector("#contact-clear");
    const feedback = form?.querySelector("#contact-feedback");

    const nameError = form?.querySelector("#error-contact-name");
    const emailError = form?.querySelector("#error-contact-email");
    const companyError = form?.querySelector("#error-contact-company");
    const sectorError = form?.querySelector("#error-contact-sector");
    const serviceError = form?.querySelector("#error-contact-service");
    const messageError = form?.querySelector("#error-contact-message");
    const consentError = form?.querySelector("#error-contact-consent");

    if (contactSection && "IntersectionObserver" in window) {
      const contactObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          contactSection.classList.add("is-visible");
          contactObserver.disconnect();
        },
        { threshold: 0.14 },
      );
      contactObserver.observe(contactSection);
    } else {
      contactSection?.classList.add("is-visible");
    }

    if (
      !contactSection ||
      !form ||
      !nameInput ||
      !emailInput ||
      !companyInput ||
      !sectorSelect ||
      !messageInput ||
      !consentInput ||
      !submitBtn ||
      !clearBtn ||
      !feedback ||
      !nameError ||
      !emailError ||
      !companyError ||
      !sectorError ||
      !messageError ||
      !consentError
    ) {
      return;
    }

    const hasServiceField = Boolean(serviceSelect && serviceError);
    const submitIdleLabel =
      submitBtn.firstChild?.textContent?.trim() || "Enviar solicitud";

    const validateContactFields = ({
      name,
      email,
      company,
      sector,
      service,
      message,
      consent,
    }) => {
      const errors = {
        name: "",
        email: "",
        company: "",
        sector: "",
        message: "",
        consent: "",
      };
      if (hasServiceField) {
        errors.service = service
          ? ""
          : "Selecciona el servicio o alcance de interés.";
      }
      if (name.trim().length < 2) {
        errors.name = "Ingresa tu nombre completo.";
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errors.email = "Ingresa un correo corporativo válido.";
      }
      if (company.trim().length < 2) {
        errors.company = "Ingresa el nombre de tu organización o laboratorio.";
      }
      if (!sector) {
        errors.sector = "Selecciona un sector.";
      }
      if (message.trim().length < 10) {
        errors.message =
          "Cuéntanos brevemente tu necesidad (mínimo 10 caracteres).";
      }
      if (!consent) {
        errors.consent =
          "Debes aceptar la Política de privacidad y la Política de confidencialidad para continuar.";
      }
      return errors;
    };

    const submitContactForm = async (payload) => {
      void payload;
      await new Promise((resolve) => setTimeout(resolve, 550));
    };

    const fieldMap = {
      name: { input: nameInput, errorEl: nameError },
      email: { input: emailInput, errorEl: emailError },
      company: { input: companyInput, errorEl: companyError },
      sector: { input: sectorSelect, errorEl: sectorError },
      ...(hasServiceField
        ? { service: { input: serviceSelect, errorEl: serviceError } }
        : {}),
      message: { input: messageInput, errorEl: messageError },
      consent: { input: consentInput, errorEl: consentError },
    };

    const setFieldError = (key, message) => {
      const { input, errorEl } = fieldMap[key];
      errorEl.textContent = message;
      if (message) {
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
      }
    };

    const getPayload = () => ({
      name: nameInput.value,
      email: emailInput.value,
      company: companyInput.value,
      sector: sectorSelect.value,
      ...(hasServiceField ? { service: serviceSelect.value } : {}),
      message: messageInput.value,
      consent: consentInput.checked,
    });

    let isSubmitting = false;

    const syncFormState = () => {
      const payload = getPayload();
      const errors = validateContactFields(payload);
      const keys = Object.keys(fieldMap);
      const validCount = keys.filter((key) => !errors[key]).length;
      const hasAnyValue = keys.some((key) =>
        typeof payload[key] === "boolean"
          ? payload[key]
          : String(payload[key] ?? "").trim().length > 0,
      );

      contactSection.style.setProperty(
        "--contact-progress",
        `${Math.round((validCount / keys.length) * 100)}%`,
      );
      submitBtn.disabled = isSubmitting || validCount < keys.length;
      clearBtn.disabled = isSubmitting || !hasAnyValue;
    };

    const prefillServiceRequest = (rawService) => {
      const normalizedService = rawService.trim();
      if (!normalizedService) return;

      if (hasServiceField) {
        const hasOption = [...serviceSelect.options].some(
          (opt) => opt.value === normalizedService,
        );
        if (hasOption) {
          serviceSelect.value = normalizedService;
          setFieldError("service", "");
        }
      }

      if (
        !messageInput.value.trim() ||
        messageInput.dataset.prefilled === "true"
      ) {
        const prefix = hasServiceField
          ? "Hola, me gustaría recibir una cotización para:"
          : "Hola, me interesa recibir orientación sobre:";
        messageInput.value = `${prefix} ${normalizedService}.`;
        messageInput.dataset.prefilled = "true";
        setFieldError("message", "");
      }

      syncFormState();
    };

    document.addEventListener("valcoa:prefill-service", (event) => {
      const requestedService = event.detail?.service;
      if (typeof requestedService === "string") {
        prefillServiceRequest(requestedService);
      }
    });

    const diagnosticCta = document.querySelector(".diagnostic-cta");
    if (diagnosticCta) {
      diagnosticCta.addEventListener("click", () => {
        if (
          messageInput.value.trim() &&
          messageInput.dataset.prefilled !== "true"
        ) {
          return;
        }

        const meterFill = document.querySelector("#diagnostic-meter-track");
        const meterValueEl = document.querySelector("#diagnostic-meter-value");
        const rawPct = meterFill?.getAttribute("aria-valuenow");
        const pct =
          rawPct !== null && rawPct !== ""
            ? `${rawPct}%`
            : meterValueEl?.textContent?.trim() || "0%";
        const level =
          document.querySelector("#diagnostic-result-level")?.textContent?.trim() ||
          "Diagnóstico completado";
        const priorities = [
          ...document.querySelectorAll("#diagnostic-priorities-list li"),
        ]
          .map((item) => item.textContent?.trim())
          .filter(Boolean);

        const summary = `Hola, completé el autodiagnóstico en la web (${pct} — ${level}). Prioridades detectadas: ${priorities.join(" / ")}. Me gustaría agendar una orientación técnica.`;
        messageInput.value = summary;
        messageInput.dataset.prefilled = "true";
        setFieldError("message", "");
        syncFormState();
      });
    }

    const handleFieldUpdate = (key, input) => {
      if (key === "message") {
        delete input.dataset.prefilled;
      }
      if (
        feedback.classList.contains("is-error") ||
        feedback.classList.contains("is-success")
      ) {
        feedback.textContent = "";
        feedback.classList.remove("is-success", "is-error");
      }
      const errors = validateContactFields(getPayload());
      if (!errors[key]) {
        setFieldError(key, "");
      } else if (input.getAttribute("aria-invalid") === "true") {
        setFieldError(key, errors[key]);
      }
      syncFormState();
    };

    Object.entries(fieldMap).forEach(([key, { input }]) => {
      input.addEventListener("input", () => handleFieldUpdate(key, input));
      input.addEventListener("change", () => handleFieldUpdate(key, input));
      input.addEventListener("blur", () => {
        const errors = validateContactFields(getPayload());
        setFieldError(key, errors[key]);
      });
    });

    clearBtn.addEventListener("click", () => {
      form.reset();
      delete messageInput.dataset.prefilled;
      Object.keys(fieldMap).forEach((key) => setFieldError(key, ""));
      feedback.textContent = "";
      feedback.classList.remove("is-success", "is-error");
      syncFormState();
      nameInput.focus();
    });

    const restoreSubmitButton = () => {
      const arrowSpan = document.createElement("span");
      arrowSpan.setAttribute("aria-hidden", "true");
      arrowSpan.textContent = "\u2192";
      submitBtn.replaceChildren(`${submitIdleLabel} `, arrowSpan);
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      feedback.textContent = "";
      feedback.classList.remove("is-success", "is-error");

      const payload = getPayload();
      const errors = validateContactFields(payload);
      const keys = Object.keys(fieldMap);
      keys.forEach((key) => setFieldError(key, errors[key]));

      const firstInvalidKey = keys.find((key) => Boolean(errors[key]));
      if (firstInvalidKey) {
        fieldMap[firstInvalidKey].input.focus();
        syncFormState();
        return;
      }

      isSubmitting = true;
      submitBtn.disabled = true;
      submitBtn.classList.add("is-loading");
      clearBtn.disabled = true;
      submitBtn.textContent = "Enviando...";

      try {
        await submitContactForm({
          name: payload.name.trim(),
          email: payload.email.trim(),
          company: payload.company.trim(),
          sector: payload.sector,
          ...(hasServiceField ? { service: payload.service } : {}),
          message: payload.message.trim(),
          consent: payload.consent,
        });
        feedback.textContent =
          "Solicitud registrada. Te responderemos en menos de 24 horas hábiles.";
        feedback.classList.add("is-success");
        form.reset();
        delete messageInput.dataset.prefilled;
        keys.forEach((key) => setFieldError(key, ""));
      } catch {
        feedback.textContent =
          "No pudimos enviar tu solicitud en este momento. Escríbenos a contacto@valcoa.com.";
        feedback.classList.add("is-error");
      } finally {
        isSubmitting = false;
        submitBtn.classList.remove("is-loading");
        restoreSubmitButton();
        syncFormState();
      }
    });

    const serviceParam = new URLSearchParams(window.location.search).get(
      "service",
    );
    if (serviceParam) {
      prefillServiceRequest(serviceParam);
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.hash,
      );
    }

    syncFormState();
  } catch {
    // Mantiene la sección de contacto usable aunque falle la inicialización JS.
  }
}

initContactSection();

function initScrollSpy(navLinks, targets, onActivate) {
  if (!navLinks.length || !targets.length) return;

  let clickLockUntil = 0;
  let scrollRaf = 0;

  const updateActiveTarget = () => {
    if (performance.now() < clickLockUntil) return;

    let activeId = targets[0].id;
    const reachedBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 48;

    if (reachedBottom) {
      activeId = targets[targets.length - 1].id;
    } else {
      for (const target of targets) {
        if (target.getBoundingClientRect().top <= 160) {
          activeId = target.id;
        }
      }
    }

    if (activeId) onActivate(activeId);
  };

  const scheduleUpdate = () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      updateActiveTarget();
    });
  };

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const targetId = link.getAttribute("href")?.slice(1);
      if (!targetId) return;
      clickLockUntil = performance.now() + 700;
      onActivate(targetId);
    });
  });

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  updateActiveTarget();
}

function initFaqAccordion() {
  const faqMain = document.querySelector(".faq-main");
  const faqItems = [...document.querySelectorAll(".faq-item")];
  if (!faqItems.length) return;

  if (faqMain) {
    requestAnimationFrame(() => faqMain.classList.add("is-visible"));
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    const panelId = trigger?.getAttribute("aria-controls");
    const panel = panelId
      ? document.getElementById(panelId)
      : item.querySelector(".faq-panel");
    if (!trigger || !panel) return;

    let openRaf = 0;
    let closeFallbackTimer = 0;
    let closeTransitionHandler = null;

    const cancelOpenRaf = () => {
      if (!openRaf) return;
      cancelAnimationFrame(openRaf);
      openRaf = 0;
    };

    const clearCloseListener = () => {
      if (closeFallbackTimer) {
        clearTimeout(closeFallbackTimer);
        closeFallbackTimer = 0;
      }
      if (!closeTransitionHandler) return;
      panel.removeEventListener("transitionend", closeTransitionHandler);
      closeTransitionHandler = null;
    };

    trigger.addEventListener("click", () => {
      const isOpen = trigger.getAttribute("aria-expanded") === "true";

      if (!isOpen) {
        cancelOpenRaf();
        clearCloseListener();
        trigger.setAttribute("aria-expanded", "true");
        panel.hidden = false;

        if (reducedMotion.matches) {
          item.classList.add("is-open");
          return;
        }

        openRaf = requestAnimationFrame(() => {
          openRaf = requestAnimationFrame(() => {
            openRaf = 0;
            if (trigger.getAttribute("aria-expanded") === "true") {
              item.classList.add("is-open");
            }
          });
        });
        return;
      }

      const wasPendingOpen = Boolean(openRaf) || !item.classList.contains("is-open");
      cancelOpenRaf();
      clearCloseListener();
      trigger.setAttribute("aria-expanded", "false");
      item.classList.remove("is-open");

      if (reducedMotion.matches || wasPendingOpen) {
        panel.hidden = true;
        return;
      }

      const finishClose = () => {
        clearCloseListener();
        if (trigger.getAttribute("aria-expanded") === "false") {
          panel.hidden = true;
        }
      };

      closeTransitionHandler = (event) => {
        if (
          event.target !== panel ||
          event.propertyName !== "grid-template-rows"
        ) {
          return;
        }
        finishClose();
      };
      panel.addEventListener("transitionend", closeTransitionHandler);
      closeFallbackTimer = window.setTimeout(finishClose, 320);
    });
  });

  const navLinks = [...document.querySelectorAll('.faq-nav a[href^="#"]')];
  const groups = [...document.querySelectorAll(".faq-group[id]")];
  if (!navLinks.length || !groups.length) return;

  const setActiveCategory = (id) => {
    if (faqMain) {
      faqMain.dataset.activeGroup = id.replace(/^faq-/, "");
    }
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
    });
  };

  initScrollSpy(navLinks, groups, setActiveCategory);
}

initFaqAccordion();

function initHelpContactPage() {
  const helpMain = document.querySelector(".help-contact-main");
  const form = helpMain?.querySelector("#help-contact-form");
  if (!helpMain || !form) return;

  requestAnimationFrame(() => helpMain.classList.add("is-visible"));

  const formShell = helpMain.querySelector(".help-contact-form-shell");
  const intentList = helpMain.querySelector(".intent-list");
  const intentCards = [...helpMain.querySelectorAll(".intent-card")];
  const headingEl = helpMain.querySelector("#hc-form-heading");
  const subEl = helpMain.querySelector("#hc-form-sub");
  const emailLabelEl = helpMain.querySelector("#hc-email-label");
  const orgLabelEl = helpMain.querySelector("#hc-org-label");
  const messageLabelEl = helpMain.querySelector("#hc-message-label");

  const nameInput = form.querySelector("#hc-name");
  const emailInput = form.querySelector("#hc-email");
  const orgInput = form.querySelector("#hc-org");
  const sectorSelect = form.querySelector("#hc-sector");
  const serviceSelect = form.querySelector("#hc-service");
  const pqrsSelect = form.querySelector("#hc-pqrs-type");
  const subjectInput = form.querySelector("#hc-subject");
  const messageInput = form.querySelector("#hc-message");
  const consentInput = form.querySelector("#hc-consent");

  const sectorField = form.querySelector("#hc-field-sector");
  const serviceField = form.querySelector("#hc-field-service");
  const pqrsField = form.querySelector("#hc-field-pqrs-type");
  const subjectField = form.querySelector("#hc-field-subject");

  const submitBtn = form.querySelector("#hc-submit");
  const clearBtn = form.querySelector("#hc-clear");
  const feedback = form.querySelector("#hc-feedback");

  const nameError = form.querySelector("#error-hc-name");
  const emailError = form.querySelector("#error-hc-email");
  const orgError = form.querySelector("#error-hc-org");
  const sectorError = form.querySelector("#error-hc-sector");
  const serviceError = form.querySelector("#error-hc-service");
  const pqrsError = form.querySelector("#error-hc-pqrs-type");
  const subjectError = form.querySelector("#error-hc-subject");
  const messageError = form.querySelector("#error-hc-message");
  const consentError = form.querySelector("#error-hc-consent");

  if (
    !formShell ||
    !intentList ||
    intentCards.length === 0 ||
    !headingEl ||
    !subEl ||
    !messageLabelEl ||
    !nameInput ||
    !emailInput ||
    !orgInput ||
    !sectorSelect ||
    !serviceSelect ||
    !pqrsSelect ||
    !subjectInput ||
    !messageInput ||
    !consentInput ||
    !sectorField ||
    !serviceField ||
    !pqrsField ||
    !subjectField ||
    !submitBtn ||
    !clearBtn ||
    !feedback ||
    !nameError ||
    !emailError ||
    !orgError ||
    !sectorError ||
    !serviceError ||
    !pqrsError ||
    !subjectError ||
    !messageError ||
    !consentError
  ) {
    return;
  }

  const INTENT_CONFIG = {
    quote: {
      heading: "Cotizar un servicio",
      sub: "Elige el alcance que necesitas o cuéntanos tu contexto. En menos de 24 horas hábiles recibirás una orientación técnica clara y una propuesta proporcional al riesgo de tu operación.",
      emailLabel: "Correo corporativo",
      emailPlaceholder: "nombre@empresa.com",
      orgLabel: "Organización / Laboratorio",
      orgPlaceholder: "Nombre de tu empresa",
      messageLabel: "Cuéntanos sobre tu sistema o proyecto",
      messagePlaceholder:
        "Indica cantidad aproximada de hojas o plataformas, etapa actual y si tienes alguna auditoría próxima...",
      submitLabel: "Solicitar cotización",
      activeFields: [
        "name",
        "email",
        "org",
        "sector",
        "service",
        "message",
        "consent",
      ],
    },
    pqrs: {
      heading: "Radicar PQRS",
      sub: "Registra tu petición, queja, reclamo o solicitud formal y obtén un código de seguimiento.",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "nombre@organizacion.com",
      orgLabel: "Organización / Entidad",
      orgPlaceholder: "Nombre de tu empresa o entidad",
      messageLabel: "Descripción de la PQRS",
      messagePlaceholder:
        "Describe los hechos, fechas de referencia o el detalle de tu solicitud formal...",
      submitLabel: "Radicar PQRS",
      activeFields: [
        "name",
        "email",
        "org",
        "pqrsType",
        "subject",
        "message",
        "consent",
      ],
    },
    general: {
      heading: "Consulta general",
      sub: "Escríbenos sobre dudas administrativas, alianzas o seguimiento de procesos.",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "nombre@organizacion.com",
      orgLabel: "Organización / Entidad",
      orgPlaceholder: "Nombre de tu empresa o entidad",
      messageLabel: "Mensaje",
      messagePlaceholder:
        "Cuéntanos brevemente en qué podemos orientarte...",
      submitLabel: "Enviar consulta",
      activeFields: [
        "name",
        "email",
        "org",
        "subject",
        "message",
        "consent",
      ],
    },
  };

  const fieldMap = {
    name: { input: nameInput, errorEl: nameError },
    email: { input: emailInput, errorEl: emailError },
    org: { input: orgInput, errorEl: orgError },
    sector: { input: sectorSelect, errorEl: sectorError, wrapper: sectorField },
    service: {
      input: serviceSelect,
      errorEl: serviceError,
      wrapper: serviceField,
    },
    pqrsType: {
      input: pqrsSelect,
      errorEl: pqrsError,
      wrapper: pqrsField,
    },
    subject: {
      input: subjectInput,
      errorEl: subjectError,
      wrapper: subjectField,
    },
    message: { input: messageInput, errorEl: messageError },
    consent: { input: consentInput, errorEl: consentError },
  };

  const conditionalKeys = ["sector", "service", "pqrsType", "subject"];
  let currentIntent =
    INTENT_CONFIG[helpMain.dataset.activeIntent] ? helpMain.dataset.activeIntent : "quote";
  let isSubmitting = false;

  const setFieldError = (key, message) => {
    const { input, errorEl } = fieldMap[key];
    errorEl.textContent = message;
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  };

  const getPayload = () => ({
    name: nameInput.value,
    email: emailInput.value,
    org: orgInput.value,
    sector: sectorSelect.value,
    service: serviceSelect.value,
    pqrsType: pqrsSelect.value,
    subject: subjectInput.value,
    message: messageInput.value,
    consent: consentInput.checked,
  });

  const validateFields = (payload, activeFields) => {
    const errors = {
      name: "",
      email: "",
      org: "",
      sector: "",
      service: "",
      pqrsType: "",
      subject: "",
      message: "",
      consent: "",
    };

    if (activeFields.includes("name") && payload.name.trim().length < 2) {
      errors.name = "Ingresa tu nombre completo.";
    }
    if (
      activeFields.includes("email") &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())
    ) {
      errors.email = "Ingresa un correo electrónico válido.";
    }
    if (activeFields.includes("org") && payload.org.trim().length < 2) {
      errors.org = "Ingresa el nombre de tu organización o entidad.";
    }
    if (activeFields.includes("sector") && !payload.sector) {
      errors.sector = "Selecciona un sector.";
    }
    if (activeFields.includes("service") && !payload.service) {
      errors.service = "Selecciona el servicio o alcance de interés.";
    }
    if (activeFields.includes("pqrsType") && !payload.pqrsType) {
      errors.pqrsType = "Selecciona el tipo de PQRS.";
    }
    if (
      activeFields.includes("subject") &&
      payload.subject.trim().length < 4
    ) {
      errors.subject = "Indica un asunto breve (mínimo 4 caracteres).";
    }
    if (
      activeFields.includes("message") &&
      payload.message.trim().length < 10
    ) {
      errors.message =
        "Cuéntanos brevemente tu solicitud (mínimo 10 caracteres).";
    }
    if (activeFields.includes("consent") && !payload.consent) {
      errors.consent =
        "Debes aceptar la Política de privacidad y la Política de confidencialidad para continuar.";
    }

    return errors;
  };

  const renderSubmitButtonLabel = () => {
    const label = INTENT_CONFIG[currentIntent].submitLabel;
    const arrowSpan = document.createElement("span");
    arrowSpan.setAttribute("aria-hidden", "true");
    arrowSpan.textContent = "\u2192";
    submitBtn.replaceChildren(`${label} `, arrowSpan);
  };

  const syncFormState = () => {
    const { activeFields } = INTENT_CONFIG[currentIntent];
    const payload = getPayload();
    const errors = validateFields(payload, activeFields);
    const validCount = activeFields.filter((key) => !errors[key]).length;
    const hasAnyValue = activeFields.some((key) =>
      typeof payload[key] === "boolean"
        ? payload[key]
        : payload[key].trim().length > 0,
    );

    formShell.style.setProperty(
      "--contact-progress",
      `${Math.round((validCount / activeFields.length) * 100)}%`,
    );
    submitBtn.disabled = isSubmitting || validCount < activeFields.length;
    clearBtn.disabled = isSubmitting || !hasAnyValue;
  };

  const applyIntent = (nextIntent) => {
    const config = INTENT_CONFIG[nextIntent];
    if (!config) return;

    currentIntent = nextIntent;
    helpMain.dataset.activeIntent = nextIntent;

    intentCards.forEach((card) => {
      const isSelected = card.dataset.intent === nextIntent;
      card.setAttribute("aria-checked", String(isSelected));
      card.setAttribute("tabindex", isSelected ? "0" : "-1");
    });

    headingEl.textContent = config.heading;
    subEl.textContent = config.sub;
    if (emailLabelEl) emailLabelEl.textContent = config.emailLabel;
    emailInput.placeholder = config.emailPlaceholder;
    if (orgLabelEl) orgLabelEl.textContent = config.orgLabel;
    orgInput.placeholder = config.orgPlaceholder;
    messageLabelEl.textContent = config.messageLabel;
    messageInput.placeholder = config.messagePlaceholder;

    conditionalKeys.forEach((key) => {
      const { input, wrapper } = fieldMap[key];
      const isActive = config.activeFields.includes(key);
      if (wrapper) {
        wrapper.hidden = !isActive;
      }
      input.required = isActive;
      input.disabled = !isActive;
      if (!isActive) {
        setFieldError(key, "");
      }
    });

    feedback.textContent = "";
    feedback.classList.remove("is-success", "is-error");
    if (!isSubmitting) {
      renderSubmitButtonLabel();
    }
    syncFormState();
  };

  intentCards.forEach((card) => {
    card.addEventListener("click", () => {
      if (isSubmitting) return;
      const nextIntent = card.dataset.intent;
      if (nextIntent && nextIntent !== currentIntent) {
        applyIntent(nextIntent);
      }
    });
  });

  intentList.addEventListener("keydown", (event) => {
    if (isSubmitting) return;
    const currentIndex = intentCards.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    let nextIndex = -1;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % intentCards.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + intentCards.length) % intentCards.length;
    }
    if (nextIndex === -1) return;

    event.preventDefault();
    const targetCard = intentCards[nextIndex];
    targetCard.focus();
    if (targetCard.dataset.intent) {
      applyIntent(targetCard.dataset.intent);
    }
  });

  const handleFieldUpdate = (key, input) => {
    if (
      feedback.classList.contains("is-error") ||
      feedback.classList.contains("is-success")
    ) {
      feedback.textContent = "";
      feedback.classList.remove("is-success", "is-error");
    }
    const { activeFields } = INTENT_CONFIG[currentIntent];
    const errors = validateFields(getPayload(), activeFields);
    if (!errors[key]) {
      setFieldError(key, "");
    } else if (input.getAttribute("aria-invalid") === "true") {
      setFieldError(key, errors[key]);
    }
    syncFormState();
  };

  Object.entries(fieldMap).forEach(([key, { input }]) => {
    input.addEventListener("input", () => handleFieldUpdate(key, input));
    input.addEventListener("change", () => handleFieldUpdate(key, input));
    input.addEventListener("blur", () => {
      const { activeFields } = INTENT_CONFIG[currentIntent];
      if (!activeFields.includes(key)) return;
      const errors = validateFields(getPayload(), activeFields);
      setFieldError(key, errors[key]);
    });
  });

  clearBtn.addEventListener("click", () => {
    form.reset();
    Object.keys(fieldMap).forEach((key) => setFieldError(key, ""));
    feedback.textContent = "";
    feedback.classList.remove("is-success", "is-error");
    syncFormState();
    nameInput.focus();
  });

  const submitHelpContactForm = async (payload) => {
    void payload;
    await new Promise((resolve) => setTimeout(resolve, 550));
  };

  const generatePqrsCode = () => {
    const year = new Date().getFullYear();
    const digits = String(Math.floor(1000 + Math.random() * 9000));
    return `PQRS-${year}-${digits}`;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    feedback.textContent = "";
    feedback.classList.remove("is-success", "is-error");

    const { activeFields } = INTENT_CONFIG[currentIntent];
    const payload = getPayload();
    const errors = validateFields(payload, activeFields);
    activeFields.forEach((key) => setFieldError(key, errors[key]));

    const firstInvalidKey = activeFields.find((key) => Boolean(errors[key]));
    if (firstInvalidKey) {
      fieldMap[firstInvalidKey].input.focus();
      syncFormState();
      return;
    }

    const submissionIntent = currentIntent;
    const submissionData = {
      intent: submissionIntent,
      name: payload.name.trim(),
      email: payload.email.trim(),
      org: payload.org.trim(),
      message: payload.message.trim(),
      consent: payload.consent,
    };
    if (submissionIntent === "quote") {
      submissionData.sector = payload.sector;
      submissionData.service = payload.service;
    } else if (submissionIntent === "pqrs") {
      submissionData.pqrsType = payload.pqrsType;
      submissionData.subject = payload.subject.trim();
    } else {
      submissionData.subject = payload.subject.trim();
    }

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.classList.add("is-loading");
    clearBtn.disabled = true;
    submitBtn.textContent = "Enviando...";

    try {
      await submitHelpContactForm(submissionData);

      if (submissionIntent === "pqrs") {
        const code = generatePqrsCode();
        feedback.textContent = `Tu PQRS ha sido radicada bajo el código ${code}. Te responderemos conforme a los tiempos de atención.`;
      } else if (submissionIntent === "quote") {
        feedback.textContent =
          "Solicitud registrada. Te responderemos en menos de 24 horas hábiles.";
      } else {
        feedback.textContent =
          "Consulta registrada. Nuestro equipo te responderá muy pronto.";
      }

      feedback.classList.add("is-success");
      form.reset();
      Object.keys(fieldMap).forEach((key) => setFieldError(key, ""));
    } catch {
      feedback.textContent =
        "No pudimos enviar tu mensaje en este momento. Escríbenos a contacto@valcoa.com.";
      feedback.classList.add("is-error");
    } finally {
      isSubmitting = false;
      submitBtn.classList.remove("is-loading");
      renderSubmitButtonLabel();
      syncFormState();
    }
  });

  applyIntent(currentIntent);
}

initHelpContactPage();

function initLegalPage() {
  const legalMain = document.querySelector(".legal-main");
  if (!legalMain) return;

  requestAnimationFrame(() => legalMain.classList.add("is-visible"));

  const navLinks = [...legalMain.querySelectorAll('.legal-nav a[href^="#"]')];
  const sections = [...legalMain.querySelectorAll(".legal-section[id]")];
  if (!navLinks.length || !sections.length) return;

  const setActiveSection = (id) => {
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
    });
  };

  initScrollSpy(navLinks, sections, setActiveSection);
}

initLegalPage();

function initAboutPage() {
  const aboutMain = document.querySelector(".about-main");
  if (!aboutMain) return;

  requestAnimationFrame(() => aboutMain.classList.add("is-visible"));

  const identitySection = document.getElementById("about-identity");
  const symbolList = identitySection?.querySelector(".about-symbol-list");
  const symbolButtons = [
    ...(identitySection?.querySelectorAll(".about-symbol-btn") ?? []),
  ];
  const captionEl = document.getElementById("about-mark-caption");

  if (!identitySection || !symbolList || !symbolButtons.length || !captionEl) {
    return;
  }

  const PART_CAPTIONS = {
    all: "La evolución en integridad de sistemas",
    hex: "01 · Hexágono: estructura molecular y solidez técnica",
    v: "02 · «V» asimétrica: visto bueno de sistema auditado",
    plus: "03 · Signo «+»: servicios expertos y mejora continua",
    colors: "04 · Paleta dual: seguridad digital y luz verde operativa",
    type: "05 · Tipografía firme: precisión sin ambigüedades",
  };

  let pinnedPart = null;
  let activePart = "all";

  const setFocusPart = (part) => {
    activePart = PART_CAPTIONS[part] ? part : "all";
    identitySection.dataset.focusPart = activePart;
    captionEl.textContent = PART_CAPTIONS[activePart];

    symbolButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.part === activePart);
    });
  };

  symbolButtons.forEach((btn) => {
    const part = btn.dataset.part;
    if (!part) return;

    btn.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      setFocusPart(part);
    });

    btn.addEventListener("focus", () => {
      setFocusPart(part);
    });

    btn.addEventListener("click", () => {
      pinnedPart = pinnedPart === part ? null : part;

      symbolButtons.forEach((item) => {
        item.setAttribute(
          "aria-pressed",
          String(item.dataset.part === pinnedPart)
        );
      });

      setFocusPart(pinnedPart || "all");
    });
  });

  symbolList.addEventListener("pointerleave", () => {
    setFocusPart(pinnedPart || "all");
  });

  symbolList.addEventListener("focusout", () => {
    requestAnimationFrame(() => {
      if (!symbolList.contains(document.activeElement)) {
        setFocusPart(pinnedPart || "all");
      }
    });
  });
}

initAboutPage();

function initServicesPage() {
  const servicesMain = document.querySelector(".services-page-main");
  if (!servicesMain) return;

  const rail = servicesMain.querySelector('.services-rail[role="tablist"]');
  const tabs = [...servicesMain.querySelectorAll('.srv-rail-card[role="tab"]')];
  const dossierShell = servicesMain.querySelector(".services-dossier-shell");
  const dossiers = [
    ...servicesMain.querySelectorAll('.services-dossier[role="tabpanel"]'),
  ];

  const horizontalRailQuery = window.matchMedia(
    "(max-width: 900px) and (min-width: 601px)",
  );

  const syncRailOrientation = () => {
    if (!rail) return;
    rail.setAttribute(
      "aria-orientation",
      horizontalRailQuery.matches ? "horizontal" : "vertical",
    );
  };

  syncRailOrientation();
  horizontalRailQuery.addEventListener("change", syncRailOrientation);

  const activateService = (
    serviceKey,
    { focus = false, scrollToTop = false } = {},
  ) => {
    const nextTab = tabs.find((tab) => tab.dataset.service === serviceKey);
    if (!nextTab) return;

    servicesMain.dataset.activeService = serviceKey;

    tabs.forEach((tab) => {
      const isSelected = tab === nextTab;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
    });

    dossiers.forEach((dossier) => {
      const isTarget = dossier.dataset.service === serviceKey;
      dossier.classList.toggle("is-active", isTarget);
      dossier.setAttribute("aria-hidden", String(!isTarget));
      dossier.inert = !isTarget;
    });

    if (
      scrollToTop &&
      dossierShell &&
      dossierShell.getBoundingClientRect().top < 100
    ) {
      dossierShell.scrollIntoView({
        behavior: reducedMotionQuery.matches ? "auto" : "smooth",
        block: "start",
      });
    }

    if (focus) nextTab.focus({ preventScroll: scrollToTop });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const serviceKey = tab.dataset.service;
      if (serviceKey) activateService(serviceKey, { scrollToTop: true });
    });
  });

  if (rail && tabs.length) {
    rail.addEventListener("keydown", (event) => {
      const currentIndex = tabs.indexOf(document.activeElement);
      if (currentIndex === -1) return;

      let nextIndex = -1;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex === -1) return;
      event.preventDefault();
      const targetKey = tabs[nextIndex].dataset.service;
      if (targetKey) {
        activateService(targetKey, { focus: true, scrollToTop: true });
      }
    });
  }

  servicesMain.querySelectorAll("[data-quote-service]").forEach((cta) => {
    cta.addEventListener("click", (event) => {
      const service = cta.dataset.quoteService;
      const targetSection = document.getElementById("contacto");
      if (!service || !targetSection) return;

      event.preventDefault();
      document.dispatchEvent(
        new CustomEvent("valcoa:prefill-service", { detail: { service } }),
      );
      targetSection.scrollIntoView({
        behavior: reducedMotionQuery.matches ? "auto" : "smooth",
      });
      document.getElementById("contact-name")?.focus({ preventScroll: true });
    });
  });

  const params = new URLSearchParams(window.location.search);
  const focusParam = params.get("focus");
  if (focusParam) {
    if (focusParam === "validation" || focusParam === "design") {
      activateService(focusParam);
    }
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.hash,
    );
  }

  requestAnimationFrame(() => servicesMain.classList.add("is-visible"));
}

initServicesPage();
