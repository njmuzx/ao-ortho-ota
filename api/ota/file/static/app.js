/* ==========================================================================
   AO骨科原则 · 智能知识库与临床精读系统 v5.0
   三大工作台无感切换 · UpToDate 双栏联动临床百科 · Apple Books 书刊重排 · Apple Pencil 矢量手写
   ========================================================================== */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const isTouchDevice = () =>
    window.innerWidth <= 1180 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  // ==================== 全局应用状态 ====================
  const state = {
    mode: "library", // library | reader | wiki | hub
    books: [],
    categories: [],
    lastActiveBookId: "ao_principles_2ed",
    libraryCategory: "ALL",
    librarySearch: "",
    bookId: "ao_principles_2ed",
    bookMeta: null,
    pageOffset: 28,
    totalPages: 742,
    pdfPage: 29,
    bookPage: 1,
    toc: [],
    flatToc: [],
    tocDrawerTab: "toc", // toc | bookmarks | ink
    sectionVisitedCounts: {},
    sectionMasteryMap: {},
    currentSectionUid: "",
    currentSectionTitle: "",
    currentBreadcrumb: "",
    currentBboxes: [],
    currentPageOcrLines: [],
    navHistory: [],
    pageEnteredAt: Date.now(),

    // 显示与阅读偏好（固定原版高清阅读）
    viewMode: "image",
    theme: localStorage.getItem("ao_theme") || "light",
    fontFamily: localStorage.getItem("ao_font_family") || "sans",
    pageFilter: localStorage.getItem("ao_page_filter") || "normal",
    fontSize: parseInt(localStorage.getItem("ao_font_size") || "17", 10),
    zoom: parseFloat(localStorage.getItem("ao_zoom") || "1.0"),
    fitMode: "width", // 100% 默认统一为适应页面宽度
    pageFlowMode: localStorage.getItem("ao_page_flow") || "single", // single | seamless
    pageTurnAnim: localStorage.getItem("ao_page_turn_anim") !== "0",
    miniTocOpen: false,
    miniTocFilter: "",
    hlColor: "yellow",
    immersive: false,
    pinnedPage: null,
    cropMode: false,

    // 临床百科检索与右栏实时预览状态
    hubFigScope: "all", // all | current
    partFilter: "all",
    regionFilter: "all",
    chunkTypeFilter: "all",
    lastQuery: "",
    lastSearchData: null,
    activeScopeId: "all",
    activeDimId: "all",
    expandedCardIds: new Set(),
    wikiPreviewBookId: null,
    wikiPreviewPage: null,
    wikiPreviewBboxes: [],
    wikiSelectedChunkId: null,
    wikiScrollTop: 0,
    importStagedFiles: [], // [{uid, file, title, category}]
    importKnownDoneCount: 0,

    // Apple Pencil / 手写笔矢量手写与笔键按住即擦状态
    pencilBarOpen: false,
    pencilDock: (() => {
      const d = localStorage.getItem("ao_pencil_dock") || "bottom";
      return ["top", "bottom", "left", "right"].includes(d) ? d : "bottom";
    })(),
    penHoverEnabled: localStorage.getItem("ao_pen_hover") !== "0",
    penChiselDeg: Math.max(0, Math.min(180, parseInt(localStorage.getItem("ao_pen_chisel_deg") || "45", 10))),
    penRotateFollow: localStorage.getItem("ao_pen_rotate_follow") !== "0",
    _lastStableAzimuthRad: null,
    marginOpen: false,
    baseInkTool: "pen", // 用户主动选择的基础画笔：pen | pencil | hl_free | hl_text | arrow | eraser
    inkTool: "pen",     // 当前实际生效工具（按住笔键时临时为 penBtnTarget，松手即回 baseInkTool）
    penColor: localStorage.getItem("ao_pen_color") || "#0f172a",
    penStyle: localStorage.getItem("ao_pen_style") || "fountain", // fountain(带笔锋) | angle_chisel(角度识别) | fineliner(无笔锋中性笔)
    pencilColor: localStorage.getItem("ao_pencil_color") || "#334155",
    pencilGrade: localStorage.getItem("ao_pencil_grade") || "HB", // 2H | HB | 2B | 4B
    hlMode: localStorage.getItem("ao_hl_mode") || "hl_free", // hl_free | hl_text
    hlHexColor: localStorage.getItem("ao_hl_hex_color") || "#eab308",
    eraserMode: localStorage.getItem("ao_eraser_mode") || "partial", // partial | whole
    customInkColor: localStorage.getItem("ao_custom_ink_color") || "#0f766e",
    inkColor: localStorage.getItem("ao_pen_color") || "#0f172a",
    // 小/中/大三档各自独立记忆 1–10 级（三档物理区间严格零重叠）
    drawSizeSlots: (() => {
      try {
        const a = JSON.parse(localStorage.getItem("ao_draw_tier_lvls") || "null");
        if (Array.isArray(a) && a.length === 3) return a.map((x) => Math.max(1, Math.min(10, parseInt(x, 10) || 5)));
      } catch (_) {}
      return [5, 5, 5];
    })(),
    drawActiveSlot: Math.max(0, Math.min(2, parseInt(localStorage.getItem("ao_draw_active_slot") || "1", 10))),
    eraserSizeSlots: (() => {
      try {
        const a = JSON.parse(localStorage.getItem("ao_eraser_tier_lvls") || "null");
        if (Array.isArray(a) && a.length === 3) return a.map((x) => Math.max(1, Math.min(10, parseInt(x, 10) || 5)));
      } catch (_) {}
      return [5, 5, 5];
    })(),
    eraserActiveSlot: Math.max(0, Math.min(2, parseInt(localStorage.getItem("ao_eraser_active_slot") || "1", 10))),
    inkWidth: 4.2,
    allowTouchDraw: !isTouchDevice(),
    palmRejection: localStorage.getItem("ao_palm_rejection") !== "0",
    lockPageWhileWriting: localStorage.getItem("ao_lock_page_writing") !== "0",
    seamlessObserver: null,
    seamlessInkCache: new Map(),
    seamlessBookId: null,
    _lastStylusTs: 0,
    _lastPenHoverTs: 0,
    _penDownActive: false,
    _abortActiveTouchGesture: false,
    _lastPalmBlockedClickTs: 0,
    _uiDismissedAt: 0,
    _lastToolbarTouchAt: 0,
    wikiBookMode: "current", // current | all | custom
    wikiSelectedBookIds: new Set(),
    wikiBookPickerOpen: false,
    penBtnEraserEnabled: localStorage.getItem("ao_pen_btn_en") !== "0",
    penBtnTarget: localStorage.getItem("ao_pen_btn_target") || "eraser",
    penHoldKeyCode: localStorage.getItem("ao_pen_hold_key") || "KeyE",
    isNativeIpad: Boolean(window.__AO_NATIVE_IPAD__),
    applePencilNativeMode: localStorage.getItem("ao_pencil_native_mode") || "auto",
    showThumbEraserBtn: localStorage.getItem("ao_thumb_eraser") !== null ? localStorage.getItem("ao_thumb_eraser") === "1" : (isTouchDevice() && !Boolean(window.__AO_NATIVE_IPAD__)),
    barrelBtnHeld: false,
    keyBtnHeld: false,
    thumbBtnHeld: false,
    nativeSqueezeHeld: false,
    nativeLatchActive: false,
    _squeezeBeganTs: 0,
    _drewDuringSqueeze: false,
    _wasLatchedBeforeSqueeze: false,
    recordingPenKey: false,
    lastTextHlSnippet: "",
    pageStrokes: [],
    marginStrokes: [],
    marginNote: "",
    inkUndoStack: [],
    inkRedoStack: [],
    inkDirty: false,

    // 云端/离线 AI 与分书独立临床专题库状态
    aiConfig: null,
    aiActiveProvider: "local",
    aiBudgetMode: "compact",
    aiSelectedQuote: "",
    aiRelayHandoff: null, // {id, question, digest_bullets}
    aiExcludedChunkIds: new Set(),
    aiHandoffs: [],
    aiHandoffStats: { total_count: 0, total_tokens: 0, est_saved_tokens: 0 },
    aiSessionsByBook: {}, // bookId -> {question, rawAnswer, matchedFigures, diagramSvg, pageBboxes, activeHandoffId, lastUsageHtml}
    aiCurrentRawAnswer: "",
    aiCurrentFigures: [],
    aiCurrentDiagramSvg: "",
    aiCurrentPageBboxes: {},
    aiCurrentEvidences: [],
    wikiAiEvidences: [],
    aiCurrentHandoffId: null,

    // 书签与行高亮
    bookmarksSet: new Set(),
    pageHighlights: new Map(),

    // 学习与题库状态
    activeStudySection: null,
    hubTab: "plan",
    srsMode: "weak",
    srsCategory: "ALL",
    srsQueue: [],
    srsIndex: 0,
    srsFlipped: false,
    allFlashcards: [],
    glossaryLetter: "ALL",
    aoClassification: null,
    vaultSubTab: "ink",
    vaultScopeBook: "current", // current | all
    lightboxItem: null,
    pageRenderSeq: 0,
  };

  // ==================== 工具函数 ====================
  function escHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function showToast(msg, ms = 2400) {
    const box = $("toastBox");
    if (!box) return;
    box.textContent = msg;
    box.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.add("hidden"), ms);
  }

  async function apiJson(url, opts = {}) {
    const res = await fetch(url, opts);
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try { const j = await res.json(); detail = j.detail || detail; } catch (_) {}
      throw new Error(detail);
    }
    return res.json();
  }

  function quantizedDpi() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const eff = 128 * state.zoom * dpr;
    if (eff <= 165) return 150;
    if (eff <= 225) return 200;
    return 260;
  }

  function pageImageUrl(bookId, pdfPage, dpi = quantizedDpi()) {
    return `/api/books/${encodeURIComponent(bookId)}/page/${pdfPage}/image?dpi=${dpi}`;
  }

  function figureThumbUrl(bookId, figId, dpi = 150) {
    return `/api/books/${encodeURIComponent(bookId)}/figure/${figId}/thumb?dpi=${dpi}`;
  }

  function round4(n) { return Math.round(n * 10000) / 10000; }
  function round5(n) { return Math.round(n * 100000) / 100000; }

  function getCoalescedPointerSamples(e) {
    if (typeof e.getCoalescedEvents === "function") {
      try {
        const list = e.getCoalescedEvents();
        if (list && list.length > 0) return list;
      } catch (_) {}
    }
    return [e];
  }

  function getPredictedPointerPoints(e, getNormFn) {
    if (typeof e.getPredictedEvents !== "function") return null;
    try {
      const list = e.getPredictedEvents();
      if (!list || !list.length) return null;
      const out = [];
      const cap = Math.min(2, list.length);
      for (let i = 0; i < cap; i++) out.push(getNormFn(list[i]));
      return out;
    } catch (_) {
      return null;
    }
  }

  function formatPageLabel(pdfPage, bookPage = null, explicitOffset = null) {
    const off = explicitOffset !== null ? explicitOffset : state.pageOffset;
    if (off > 0) {
      const bp = bookPage !== null && bookPage !== undefined ? bookPage : (pdfPage > off ? pdfPage - off : null);
      return bp ? `原书 P.${bp}` : `扉页/目录 (${pdfPage})`;
    }
    return `第 ${bookPage || pdfPage} 页`;
  }

  // ==================== 书架首页 + 三大工作台无缝切换 ====================
  function switchMode(targetMode) {
    if (state.mode === "wiki" && $("wikiMainScroll")) {
      state.wikiScrollTop = $("wikiMainScroll").scrollTop;
    }
    closePopovers();
    closeDrawers();
    state.mode = targetMode;
    const isLib = targetMode === "library";
    $("libraryNavBtn")?.classList.toggle("active", isLib);
    $("currentBookPill")?.classList.toggle("hidden", isLib || !state.bookMeta);
    $("tocToggleBtn")?.classList.toggle("hidden", isLib);
    document.querySelectorAll("#modeSwitcher .mode-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.val === targetMode)
    );
    $("viewLibrary")?.classList.toggle("hidden", !isLib);
    $("viewReader").classList.toggle("hidden", targetMode !== "reader");
    $("viewWiki").classList.toggle("hidden", targetMode !== "wiki");
    $("viewHub").classList.toggle("hidden", targetMode !== "hub");

    if (isLib) {
      loadBooksList(true);
    } else if (targetMode === "reader") {
      setTimeout(applyPageZoomWidth, 40);
    } else if (targetMode === "wiki") {
      setTimeout(() => {
        if ($("wikiMainScroll")) $("wikiMainScroll").scrollTop = state.wikiScrollTop;
      }, 20);
    } else if (targetMode === "hub") {
      switchHubTab(state.hubTab, true);
    }
  }

  // ==================== 浮层、抽屉与模态窗 ====================
  function closePopovers() { document.querySelectorAll(".popover").forEach((el) => el.classList.add("hidden")); }

  function openAnchoredPopover(popId, triggerEl) {
    const pop = $(popId);
    if (!pop) return;
    const wasHidden = pop.classList.contains("hidden");
    closePopovers();
    if (!wasHidden) return;
    pop.classList.remove("hidden");
    const rect = triggerEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const inPencilTb = triggerEl.closest && triggerEl.closest("#pencilToolbar");
    let left, top;
    if (inPencilTb && (state.pencilDock === "left" || state.pencilDock === "right")) {
      left = state.pencilDock === "left" ? (rect.right + 10) : (rect.left - popRect.width - 10);
      left = Math.max(8, Math.min(window.innerWidth - popRect.width - 8, left));
      top = rect.top + rect.height * 0.5 - popRect.height * 0.5;
      top = Math.max(8, Math.min(window.innerHeight - popRect.height - 8, top));
    } else {
      const centerLeft = rect.left + rect.width * 0.5 - popRect.width * 0.5;
      left = Math.max(8, Math.min(window.innerWidth - popRect.width - 8, centerLeft));
      top = rect.bottom + 8;
      if (top + popRect.height > window.innerHeight - 8) top = Math.max(8, rect.top - popRect.height - 8);
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function closeDrawers() {
    $("drawerBackdrop").classList.add("hidden");
    $("tocDrawer").classList.add("hidden");
    $("sectionBriefDrawer").classList.add("hidden");
    $("notesDrawer").classList.add("hidden");
  }

  function openDrawer(drawerId) {
    closePopovers();
    closeDrawers();
    $("drawerBackdrop").classList.remove("hidden");
    $(drawerId).classList.remove("hidden");
  }

  function closeModals() { document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden")); }
  function openModal(modalId) { closePopovers(); closeModals(); $(modalId).classList.remove("hidden"); }
  function closeLightbox() { $("figLightbox").classList.add("hidden"); }

  function closeTopLayer() {
    if (!$("figLightbox").classList.contains("hidden")) return closeLightbox();
    if (Array.from(document.querySelectorAll(".modal-backdrop")).some((m) => !m.classList.contains("hidden"))) return closeModals();
    if (Array.from(document.querySelectorAll(".popover")).some((p) => !p.classList.contains("hidden"))) return closePopovers();
    if (!$("drawerBackdrop").classList.contains("hidden")) return closeDrawers();
    if ($("wikiPreviewPane").classList.contains("mobile-open")) {
      $("wikiPreviewPane").classList.remove("mobile-open");
      return;
    }
    if (state.cropMode) return toggleCropMode(false);
    if (state.immersive) return toggleImmersive(false);
  }

  function isZoomLocked100() {
    return Math.abs((state.zoom || 1.0) - 1.0) < 0.015;
  }

  function isFixedSinglePageView() {
    return Boolean(state.pageFlowMode !== "seamless" && state.viewMode === "image" && isZoomLocked100());
  }

  // ==================== 排版、主题与缩放 ====================
  function applyDisplayPrefs() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.documentElement.setAttribute("data-font", state.fontFamily);
    document.documentElement.setAttribute("data-page-filter", state.pageFilter);
    document.documentElement.style.setProperty("--reader-font-size", `${state.fontSize}px`);
    if ($("fontSizeVal")) $("fontSizeVal").textContent = `${state.fontSize}px`;

    document.querySelectorAll("#pageFlowSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === state.pageFlowMode));
    if ($("flowModeQuickBtn")) {
      $("flowModeQuickBtn").textContent = state.pageFlowMode === "seamless" ? "无缝" : "单页";
      $("flowModeQuickBtn").classList.toggle("active", state.pageFlowMode === "seamless");
    }
    document.querySelectorAll("#themeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === state.theme));
    document.querySelectorAll("#fontFamilySeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === state.fontFamily));
    document.querySelectorAll("#pageFilterSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === state.pageFilter));
    document.querySelectorAll("#viewModeSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === state.viewMode));
    document.querySelectorAll("#pageAnimSeg .seg-btn").forEach((b) => b.classList.toggle("active", (b.dataset.val === "on") === Boolean(state.pageTurnAnim)));

    const isSeamless = state.pageFlowMode === "seamless";
    const locked100 = isZoomLocked100();
    const scroll = $("readerScroll");
    scroll.classList.toggle("dual-mode", !isSeamless && state.viewMode === "dual");
    scroll.classList.toggle("single-page-mode", !isSeamless && state.viewMode === "image");
    scroll.classList.toggle("zoom-locked-100", locked100);
    scroll.classList.toggle("fit-page-locked", false);
    scroll.classList.toggle("seamless-mode", isSeamless);
    $("readerCanvasRow")?.classList.toggle("hidden", isSeamless);
    $("seamlessPagesCol")?.classList.toggle("hidden", !isSeamless);
    document.querySelectorAll(".page-turn-paddle").forEach((el) => el.classList.toggle("hidden", isSeamless));
    $("pageFrameWrap").classList.toggle("hidden", state.viewMode === "text");
    $("textPane").classList.toggle("hidden", state.viewMode === "image");
    $("marginPad").classList.toggle("hidden", !state.marginOpen || state.viewMode === "text");
    $("marginPadBtn").classList.toggle("active", state.marginOpen);

    if (isSeamless) {
      updateSeamlessPageWidths();
      if (locked100) scroll.scrollLeft = 0;
    } else {
      applyPageZoomWidth();
    }
  }

  function applyPageZoomWidth() {
    const frame = $("pageFrameWrap");
    const scroll = $("readerScroll");
    if (!frame || !scroll || state.mode !== "reader") return;
    const padX = state.marginOpen ? 392 : (state.immersive ? 12 : 16);
    const availW = Math.max(240, scroll.clientWidth - padX);

    // 100% 默认严格等于适应页面宽度（统一基准，缩放绝不跳变）
    let baseW;
    if (state.viewMode === "dual") baseW = Math.max(340, Math.min(720, Math.round(availW * 0.50)));
    else if (state.marginOpen) baseW = Math.max(340, Math.min(820, availW - 360));
    else baseW = Math.min(1100, availW);

    const locked100 = isZoomLocked100();
    const targetW = locked100 ? Math.max(240, Math.round(baseW)) : Math.max(200, Math.round(baseW * state.zoom));
    frame.style.width = `${targetW}px`;

    if (locked100) {
      scroll.scrollLeft = 0;
    }
    requestAnimationFrame(() => {
      const fitsHeight = frame.offsetHeight > 0 && frame.offsetHeight <= scroll.clientHeight + 8;
      // 仅当整页高度本就小于视口高度时才锁定双轴居中，绝不在竖屏滚到下半页落笔时强制弹回顶部！
      const shouldLockBoth = Boolean(locked100 && state.pageFlowMode !== "seamless" && state.viewMode === "image" && fitsHeight);
      scroll.classList.toggle("lock-both-axes", shouldLockBoth);
      if (shouldLockBoth) {
        scroll.scrollTop = 0;
        scroll.scrollLeft = 0;
      }
      if (!state._penDownActive) {
        resizeAndRedrawCanvas("page");
        if (state.marginOpen) resizeAndRedrawCanvas("margin");
      }
    });
  }

  function toggleFitMode() {
    state.fitMode = "width";
    state.zoom = 1.0;
    localStorage.setItem("ao_zoom", "1.0");
    applyDisplayPrefs();
    showToast("已恢复 100% 适应页面宽度（页面已锁定）");
  }

  // ==================== 跨端阅读进度自动保存 ====================
  let readingSaveTimer = null;
  function getScrollRatio() {
    const el = $("readerScroll");
    if (!el) return 0;
    return round4(Math.max(0, Math.min(1, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight))));
  }

  function saveReadingState(immediate = false, useBeacon = false) {
    localStorage.setItem(`ao_last_page_${state.bookId}`, String(state.pdfPage));
    const doSend = () => {
      const dwell = immediate ? Math.round((Date.now() - state.pageEnteredAt) / 1000) : 0;
      if (immediate && dwell >= 4) state.pageEnteredAt = Date.now();
      const jsonStr = JSON.stringify({
        book_id: state.bookId,
        pdf_page: state.pdfPage,
        book_page: state.bookPage,
        section_uid: state.currentSectionUid,
        section_title: state.currentSectionTitle,
        scroll_ratio: getScrollRatio(),
        view_mode: state.viewMode,
        zoom: state.zoom,
        margin_open: state.marginOpen,
        device_hint: isTouchDevice() ? "iPad/Touch" : "Desktop",
        dwell_seconds: dwell,
      });
      if (useBeacon && navigator.sendBeacon) {
        navigator.sendBeacon("/api/reading-state", new Blob([jsonStr], { type: "text/plain;charset=UTF-8" }));
        return;
      }
      fetch("/api/reading-state", { method: "POST", headers: { "Content-Type": "application/json" }, body: jsonStr, keepalive: Boolean(useBeacon) }).catch(() => {});
    };
    clearTimeout(readingSaveTimer);
    if (immediate) doSend();
    else readingSaveTimer = setTimeout(doSend, 750);
  }

  // ==================== Apple Pencil 矢量手写批注引擎 ====================
  let inkSaveTimer = null;
  function updateInkSaveBadge(text) { const el = $("inkSaveBadge"); if (el) el.textContent = text; }

  function applyPencilDock(dock = state.pencilDock) {
    const valid = ["top", "bottom", "left", "right"].includes(dock) ? dock : "bottom";
    state.pencilDock = valid;
    localStorage.setItem("ao_pencil_dock", valid);
    const tb = $("pencilToolbar");
    if (tb) {
      tb.style.left = "";
      tb.style.top = "";
      tb.style.right = "";
      tb.style.bottom = "";
      tb.classList.remove("dock-top", "dock-bottom", "dock-left", "dock-right", "vertical-preview", "corner-tl", "corner-tr", "corner-bl", "corner-br");
      tb.classList.add(`dock-${valid}`);
    }
    const cornerBar = $("immersiveCornerBar");
    if (cornerBar) {
      cornerBar.classList.remove("dodge-left");
    }
  }

  function computeNearestEdgeDock(cx, cy) {
    const W = Math.max(1, window.innerWidth);
    const H = Math.max(1, window.innerHeight);
    const nx = Math.max(0, Math.min(1, cx / W));
    const ny = Math.max(0, Math.min(1, cy / H));
    if (nx <= 0.20 && ny >= 0.14 && ny <= 0.86) return "left";
    if (nx >= 0.80 && ny >= 0.14 && ny <= 0.86) return "right";
    const dists = [
      { dock: "top", d: ny + 0.20 * Math.abs(nx - 0.5) },
      { dock: "bottom", d: (1 - ny) + 0.20 * Math.abs(nx - 0.5) },
      { dock: "left", d: nx + 0.20 * Math.abs(ny - 0.5) },
      { dock: "right", d: (1 - nx) + 0.20 * Math.abs(ny - 0.5) },
    ];
    dists.sort((a, b) => a.d - b.d);
    return dists[0].dock;
  }

  function updatePencilDockZonesPreview(activeDock, visible) {
    const overlay = $("pencilDockZonesOverlay");
    if (!overlay) return;
    overlay.classList.toggle("hidden", !visible);
    if (!visible) return;
    overlay.querySelectorAll(".pencil-dock-zone").forEach((el) => {
      const isTarget = el.dataset.dockZone === activeDock;
      el.classList.toggle("active-target", isTarget);
      const badge = el.querySelector(".dock-zone-badge");
      if (badge) {
        const defLabel = badge.dataset.defaultLabel || "";
        badge.textContent = isTarget ? `松手吸附 · ${defLabel}` : defLabel;
      }
    });
  }

  function initPencilCapsuleDrag() {
    const tb = $("pencilToolbar");
    const handle = $("pencilDragHandle");
    if (!tb || !handle) return;
    let dragging = false, pid = null, offX = 0, offY = 0;
    let previewDock = state.pencilDock || "bottom";

    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closePopovers();
      dragging = true;
      pid = e.pointerId;
      previewDock = state.pencilDock || "bottom";
      const rect = tb.getBoundingClientRect();
      offX = e.clientX - rect.left;
      offY = e.clientY - rect.top;
      const wasVert = state.pencilDock === "left" || state.pencilDock === "right";
      tb.classList.add("dragging");
      tb.classList.toggle("vertical-preview", wasVert);
      tb.classList.remove("dock-top", "dock-bottom", "dock-left", "dock-right", "dock-snap-flash");
      tb.style.right = "auto";
      tb.style.bottom = "auto";
      tb.style.left = `${Math.round(rect.left)}px`;
      tb.style.top = `${Math.round(rect.top)}px`;
      updatePencilDockZonesPreview(previewDock, true);
      try { handle.setPointerCapture(pid); } catch (_) {}
    });

    handle.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== pid) return;
      e.preventDefault();
      previewDock = computeNearestEdgeDock(e.clientX, e.clientY);
      updatePencilDockZonesPreview(previewDock, true);
      const wantVert = previewDock === "left" || previewDock === "right";
      if (tb.classList.contains("vertical-preview") !== wantVert) {
        tb.classList.toggle("vertical-preview", wantVert);
        offX = tb.offsetWidth * 0.5;
        offY = Math.min(44, tb.offsetHeight * 0.25);
      }
      const maxL = Math.max(8, window.innerWidth - tb.offsetWidth - 8);
      const maxT = Math.max(8, window.innerHeight - tb.offsetHeight - 8);
      const nl = Math.max(8, Math.min(maxL, e.clientX - offX));
      const nt = Math.max(8, Math.min(maxT, e.clientY - offY));
      tb.style.left = `${Math.round(nl)}px`;
      tb.style.top = `${Math.round(nt)}px`;
    });

    const endDrag = (e) => {
      if (!dragging || (pid !== null && e.pointerId !== pid)) return;
      dragging = false;
      try { handle.releasePointerCapture(pid); } catch (_) {}
      pid = null;
      const snap = (Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && (e.clientX > 0 || e.clientY > 0))
        ? computeNearestEdgeDock(e.clientX, e.clientY)
        : previewDock;
      updatePencilDockZonesPreview(null, false);
      tb.classList.remove("dragging", "vertical-preview");
      applyPencilDock(snap);
      tb.classList.add("dock-snap-flash");
      setTimeout(() => tb.classList.remove("dock-snap-flash"), 320);
      const names = { top: "顶部居中", bottom: "底部居中", left: "左侧居中（竖排）", right: "右侧居中（竖排）" };
      showToast(`批注胶囊已吸附至${names[snap] || snap}`, 1300);
    };
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
  }

  // 小 / 中 / 大三档各自 1–10 级，物理粗细与橡皮半径严格零重叠！
  const SIZE_TIER_NAMES = ["小", "中", "大"];
  const DRAW_TIER_WIDTHS = [
    [0, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6],       // 小 (0.8 ~ 2.6 pt)
    [0, 3.0, 3.3, 3.6, 3.9, 4.2, 4.5, 4.8, 5.1, 5.4, 5.7],       // 中 (3.0 ~ 5.7 pt)
    [0, 6.2, 6.8, 7.4, 8.0, 8.6, 9.2, 9.8, 10.4, 11.0, 11.8],    // 大 (6.2 ~ 11.8 pt)
  ];
  const ERASER_TIER_RADII = [
    [0, 0.005, 0.006, 0.007, 0.008, 0.009, 0.010, 0.011, 0.012, 0.013, 0.014], // 小橡皮
    [0, 0.017, 0.019, 0.021, 0.023, 0.025, 0.027, 0.029, 0.031, 0.033, 0.035], // 中橡皮
    [0, 0.039, 0.044, 0.049, 0.054, 0.059, 0.064, 0.069, 0.074, 0.079, 0.085], // 大橡皮
  ];

  function getCurrentSizeLevel() {
    if (state.inkTool === "eraser") return state.eraserSizeSlots[state.eraserActiveSlot] || 5;
    return state.drawSizeSlots[state.drawActiveSlot] || 5;
  }

  function getEffectiveInkWidth() {
    const tier = Math.max(0, Math.min(2, state.drawActiveSlot));
    const lvl = Math.max(1, Math.min(10, state.drawSizeSlots[tier] || 5));
    return DRAW_TIER_WIDTHS[tier][lvl] || 4.2;
  }

  function getEffectiveEraserRadius() {
    const tier = Math.max(0, Math.min(2, state.eraserActiveSlot));
    const lvl = Math.max(1, Math.min(10, state.eraserSizeSlots[tier] || 5));
    return ERASER_TIER_RADII[tier][lvl] || 0.025;
  }

  function updateSizeSliderPreview() {
    const isEraser = state.inkTool === "eraser";
    const tierIdx = isEraser ? state.eraserActiveSlot : state.drawActiveSlot;
    const tierName = SIZE_TIER_NAMES[tierIdx] || "中";
    const lvl = getCurrentSizeLevel();
    if ($("sizeSliderTitle")) $("sizeSliderTitle").textContent = isEraser ? `${tierName}橡皮（本区间 1–10 档）` : `${tierName}笔尖（本区间 1–10 档）`;
    if ($("sizePreviewVal")) {
      if (isEraser) {
        const pct = (getEffectiveEraserRadius() * 100).toFixed(1);
        $("sizePreviewVal").textContent = `${tierName} · ${lvl} 档 (${pct}%)`;
      } else {
        $("sizePreviewVal").textContent = `${tierName} · ${lvl} 档 (${getEffectiveInkWidth().toFixed(1)}pt)`;
      }
    }
    if ($("sizeLevelRange")) $("sizeLevelRange").value = String(lvl);
    const dot = $("sizePreviewDot");
    if (dot) {
      const px = isEraser
        ? Math.round(10 + getEffectiveEraserRadius() * 520)
        : Math.round(2 + getEffectiveInkWidth() * 2.8);
      dot.style.width = `${Math.min(48, Math.max(4, px))}px`;
      dot.style.height = `${Math.min(48, Math.max(4, px))}px`;
      dot.classList.toggle("eraser-ring", isEraser);
      dot.style.background = isEraser ? "" : (state.inkColor || "#0f172a");
    }
  }

  function syncSizeSlotsUI() {
    const isEraser = state.inkTool === "eraser";
    const slots = isEraser ? state.eraserSizeSlots : state.drawSizeSlots;
    const activeIdx = isEraser ? state.eraserActiveSlot : state.drawActiveSlot;
    state.inkWidth = getEffectiveInkWidth();
    const baseDots = [5, 8.5, 13];
    for (let i = 0; i < 3; i++) {
      const lvl = slots[i] || 5;
      const btn = $(`sizeSlotBtn${i}`);
      const dot = $(`sizeSlotDot${i}`);
      const lbl = $(`sizeSlotLvl${i}`);
      if (btn) {
        btn.classList.toggle("active", i === activeIdx);
        btn.title = `${SIZE_TIER_NAMES[i]}${isEraser ? "橡皮" : "笔尖"} · 当前 ${lvl} 档（再次点击微调本区间 1–10 档）`;
      }
      if (dot) {
        const px = Math.round(baseDots[i] + (lvl - 5) * 0.25);
        dot.style.width = `${px}px`;
        dot.style.height = `${px}px`;
        dot.style.background = isEraser ? "transparent" : "var(--text-1)";
        dot.style.border = isEraser ? "1.6px dashed var(--accent)" : "none";
      }
      if (lbl) lbl.textContent = SIZE_TIER_NAMES[i];
    }
    updateSizeSliderPreview();
  }

  function selectSizeSlot(slotIdx, triggerEl) {
    const idx = Math.max(0, Math.min(2, parseInt(slotIdx, 10) || 0));
    const isEraser = state.inkTool === "eraser";
    const prevIdx = isEraser ? state.eraserActiveSlot : state.drawActiveSlot;
    if (idx === prevIdx) {
      updateSizeSliderPreview();
      openAnchoredPopover("sizeSliderPopover", triggerEl);
      return;
    }
    closePopovers();
    if (isEraser) {
      state.eraserActiveSlot = idx;
      localStorage.setItem("ao_eraser_active_slot", String(idx));
    } else {
      state.drawActiveSlot = idx;
      localStorage.setItem("ao_draw_active_slot", String(idx));
    }
    syncSizeSlotsUI();
  }

  function updateTouchDrawUI() {
    // 触屏 iPad 设备严格保持「仅 Apple Pencil 落笔」，手指只负责翻页/缩放
    if (isTouchDevice()) state.allowTouchDraw = false;
    const lockActive = Boolean(state.pencilBarOpen && state.lockPageWhileWriting);
    const palmBtn = $("palmRejectionBtn");
    if (palmBtn) {
      palmBtn.classList.toggle("active", state.palmRejection);
      palmBtn.innerHTML = state.palmRejection ? "<span>🖐️ 智能掌侧防误触：已开启</span>" : "<span>🖐️ 智能掌侧防误触：已关闭</span>";
    }
    const lockBtn = $("lockPageScrollBtn");
    if (lockBtn) {
      lockBtn.classList.toggle("active", state.lockPageWhileWriting);
      lockBtn.innerHTML = state.lockPageWhileWriting ? "<span>🔒 锁页防误触：已开启</span>" : "<span>🔓 锁页防误触：已关闭</span>";
    }
    $("readerScroll")?.classList.toggle("pencil-lock", lockActive);
    ["inkCanvas", "marginInkCanvas"].forEach((id) => {
      const cv = $(id);
      if (!cv) return;
      cv.classList.toggle("pencil-lock", lockActive);
      cv.classList.toggle("touch-draw-on", state.allowTouchDraw);
      cv.classList.toggle("eraser-on", state.inkTool === "eraser");
    });
    document.querySelectorAll(".seamless-page-slot .ink-canvas").forEach((cv) => {
      cv.classList.toggle("pencil-lock", lockActive);
      cv.classList.toggle("touch-draw-on", state.allowTouchDraw);
      cv.classList.toggle("eraser-on", state.inkTool === "eraser");
    });
  }

  function togglePencilBar(force = null, opts = {}) {
    if (state.mode !== "reader" && force !== false) switchMode("reader");
    state.pencilBarOpen = force !== null ? force : !state.pencilBarOpen;
    $("pencilToolbar").classList.toggle("hidden", !state.pencilBarOpen);
    $("pencilToggleBtn").classList.toggle("active", state.pencilBarOpen);
    $("immersivePencilBtn")?.classList.toggle("active", state.pencilBarOpen);
    document.body.classList.toggle("pencil-bar-open", state.pencilBarOpen);
    applyPencilDock(state.pencilDock);
    if (!opts.skipLayout) {
      if (state.pencilBarOpen && state.viewMode === "text") {
        state.viewMode = "image";
        localStorage.setItem("ao_view_mode", "image");
        applyDisplayPrefs();
      } else if (state.pageFlowMode !== "seamless" && !state._penDownActive) {
        applyPageZoomWidth();
      }
    }
    updatePenBtnSettingsUI();
    updateTouchDrawUI();
  }

  function toggleMarginPad(force = null) {
    state.marginOpen = force !== null ? force : !state.marginOpen;
    if (state.marginOpen && state.viewMode === "text") {
      state.viewMode = "image";
      localStorage.setItem("ao_view_mode", "image");
    }
    applyDisplayPrefs();
    saveReadingState(false);
    if (state.marginOpen) setTimeout(() => resizeAndRedrawCanvas("margin"), 80);
  }

  function pushInkUndoSnapshot() {
    // 浅拷贝不可变笔画数组（<0.01ms，彻底告别每落一笔 JSON.stringify 几十毫秒卡顿）
    state.inkUndoStack.push({ page: state.pageStrokes.slice(), margin: state.marginStrokes.slice() });
    if (state.inkUndoStack.length > 48) state.inkUndoStack.shift();
    state.inkRedoStack = [];
  }

  function undoInk() {
    if (!state.inkUndoStack.length) return showToast("没有可撤销的笔画");
    state.inkRedoStack.push({ page: state.pageStrokes.slice(), margin: state.marginStrokes.slice() });
    const snap = state.inkUndoStack.pop();
    state.pageStrokes = snap.page.slice(); state.marginStrokes = snap.margin.slice();
    invalidateCommittedLayer("page"); invalidateCommittedLayer("margin");
    redrawCanvas("page"); redrawCanvas("margin"); scheduleInkSave();
  }

  function redoInk() {
    if (!state.inkRedoStack.length) return showToast("没有可重做的笔画");
    state.inkUndoStack.push({ page: state.pageStrokes.slice(), margin: state.marginStrokes.slice() });
    const snap = state.inkRedoStack.pop();
    state.pageStrokes = snap.page.slice(); state.marginStrokes = snap.margin.slice();
    invalidateCommittedLayer("page"); invalidateCommittedLayer("margin");
    redrawCanvas("page"); redrawCanvas("margin"); scheduleInkSave();
  }

  const INK_TOOL_LABELS = { pen: "钢笔", pencil: "铅笔", hl_free: "荧光·随意涂", hl_text: "荧光·框选字", arrow: "力线", eraser: "橡皮擦" };

  function getActiveToolDisplayName(t) {
    if (t === "pen") {
      if (state.penStyle === "angle_chisel") return "钢笔(角度扁尖)";
      return state.penStyle === "fineliner" ? "钢笔(无笔锋)" : "钢笔(带笔锋)";
    }
    if (t === "pencil") return `铅笔(${state.pencilGrade || "HB"})`;
    if (t === "eraser") return state.eraserMode === "whole" ? "橡皮(整笔)" : "橡皮(局部)";
    return INK_TOOL_LABELS[t] || t;
  }

  function syncPenAndPencilSubUI() {
    if ($("penTipSubBadge")) {
      $("penTipSubBadge").textContent = state.penStyle === "angle_chisel" ? "角" : (state.penStyle === "fineliner" ? "匀" : "锋");
    }
    if ($("pencilGradeSubBadge")) $("pencilGradeSubBadge").textContent = state.pencilGrade || "HB";
    if ($("hlModeSubBadge")) $("hlModeSubBadge").textContent = state.hlMode === "hl_text" ? "字" : "涂";
    if ($("eraserModeSubBadge")) $("eraserModeSubBadge").textContent = state.eraserMode === "whole" ? "整" : "局";
    if ($("penHoverEnabledChk")) $("penHoverEnabledChk").checked = state.penHoverEnabled;
    if ($("anglePenConfigBox")) $("anglePenConfigBox").classList.toggle("hidden", state.penStyle !== "angle_chisel");
    if ($("chiselAngleValLabel")) $("chiselAngleValLabel").textContent = `${state.penChiselDeg}°`;
    if ($("chiselAngleRange")) $("chiselAngleRange").value = String(state.penChiselDeg);
    if ($("penRotateFollowChk")) $("penRotateFollowChk").checked = state.penRotateFollow;
    document.querySelectorAll('#chiselAngleChips [data-action="set-chisel-angle"]').forEach((b) =>
      b.classList.toggle("active", parseInt(b.dataset.val || "-1", 10) === state.penChiselDeg)
    );
    document.querySelectorAll('#penTipPopover [data-action="set-pen-style"]').forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.penStyle)
    );
    document.querySelectorAll('#pencilGradePopover [data-action="set-pencil-grade"]').forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.pencilGrade)
    );
    document.querySelectorAll('#hlModePopover [data-action="set-hl-mode"]').forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.hlMode)
    );
    document.querySelectorAll('#eraserModePopover [data-action="set-eraser-mode"]').forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.eraserMode)
    );
  }

  function hasBlockingPopover() {
    return Boolean(document.querySelector(".popover:not(.hidden)"));
  }

  function hasOpenFloatingUI() {
    if (document.querySelector(".popover:not(.hidden)")) return true;
    if (state.miniTocOpen) return true;
    if ($("textHlActionBar") && !$("textHlActionBar").classList.contains("hidden")) return true;
    return false;
  }

  function dismissAllFloatingUI() {
    closePopovers();
    if (state.miniTocOpen) toggleMiniToc(false);
    hideTextHlActionBar();
    state._uiDismissedAt = Date.now();
  }

  function hslToHex(h, s, l) {
    const s1 = s / 100, l1 = l / 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s1 * Math.min(l1, 1 - l1);
    const f = (n) => Math.round(255 * (l1 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
    return `#${[f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
  }

  function syncInkColorSwatchesUI() {
    const cur = (state.inkColor || "#0f172a").toLowerCase();
    document.querySelectorAll("#customColorPopover .color-preset-dot").forEach((b) => {
      b.classList.toggle("active", (b.dataset.val || "").toLowerCase() === cur);
    });
    if ($("activeColorCore")) $("activeColorCore").style.background = state.inkColor || "#0f172a";
    if ($("customLiveDot")) $("customLiveDot").style.background = state.inkColor || "#0f766e";
    if ($("customColorPreviewHex")) $("customColorPreviewHex").textContent = state.inkColor || "#0f766e";
    if ($("customHexInput") && document.activeElement !== $("customHexInput")) $("customHexInput").value = state.inkColor || "#0f766e";
    updateSizeSliderPreview();
  }

  function applyCustomOrPresetColor(val) {
    if (!val) return;
    state.inkColor = val;
    if (state.inkTool === "hl_free" || state.inkTool === "hl_text") {
      state.hlHexColor = val;
      localStorage.setItem("ao_hl_hex_color", val);
    } else if (state.inkTool === "pencil") {
      state.pencilColor = val;
      localStorage.setItem("ao_pencil_color", val);
    } else {
      state.penColor = val;
      localStorage.setItem("ao_pen_color", val);
    }
    syncInkColorSwatchesUI();
    if (state.inkTool === "eraser") setActiveInkTool("pen", true);
  }

  function isAnyHoldOverrideActive() {
    return Boolean(state.penBtnEraserEnabled && (state.barrelBtnHeld || state.keyBtnHeld || state.thumbBtnHeld || state.nativeSqueezeHeld || state.nativeLatchActive));
  }

  function applyEffectiveInkTool(silent = true) {
    const holding = isAnyHoldOverrideActive();
    const t = holding ? (state.penBtnTarget || "eraser") : (state.baseInkTool || "pen");
    state.inkTool = t;
    if (t === "hl_free" || t === "hl_text") {
      state.inkColor = state.hlHexColor || "#eab308";
    } else if (t === "pencil") {
      state.inkColor = state.pencilColor || "#334155";
    } else if (t === "pen" || t === "arrow") {
      state.inkColor = state.penColor || "#0f172a";
    }
    document.querySelectorAll('#pencilToolbar [data-action="set-ink-tool"]').forEach((b) => {
      const v = b.dataset.val;
      const isAct = v === "hl" ? (t === "hl_free" || t === "hl_text") : (v === t);
      b.classList.toggle("active", isAct);
    });
    syncPenAndPencilSubUI();
    syncInkColorSwatchesUI();
    syncSizeSlotsUI();
    const thumbBtn = $("thumbHoldEraserBtn");
    if (thumbBtn) thumbBtn.classList.toggle("holding", holding);
    if (holding) {
      updateInkSaveBadge(`按住笔键：${getActiveToolDisplayName(t)}`);
    } else {
      const cnt = state.pageStrokes.length + state.marginStrokes.length;
      updateInkSaveBadge(`${getActiveToolDisplayName(t)}${cnt > 0 ? ` · ${cnt}笔` : ""}`);
    }
    updateTouchDrawUI();
    if (!silent && !holding && t === "hl_text") {
      showToast("精准框选文字已开启：用 Apple Pencil 或鼠标划过/框选文字即可吸附高亮", 2200);
    }
  }

  function setActiveInkTool(toolVal, silent = false) {
    const t = toolVal === "highlighter" ? "hl_free" : toolVal;
    state.baseInkTool = t;
    state.nativeLatchActive = false;
    state.nativeSqueezeHeld = false;
    applyEffectiveInkTool(silent);
  }

  let penIndicatorTimer = null;
  function flashPenIndicator(clientX, clientY, text) {
    const el = $("penSwitchIndicator");
    if (!el) return;
    el.textContent = text;
    const x = clientX !== null && clientX !== undefined ? clientX : window.innerWidth / 2;
    const y = clientY !== null && clientY !== undefined ? clientY - 24 : 96;
    el.style.left = `${Math.max(90, Math.min(window.innerWidth - 90, x))}px`;
    el.style.top = `${Math.max(54, y)}px`;
    el.classList.remove("hidden");
    clearTimeout(penIndicatorTimer);
    penIndicatorTimer = setTimeout(() => el.classList.add("hidden"), 750);
  }

  function setHoldFlag(flagName, active, clientX = null, clientY = null) {
    const prevOverride = isAnyHoldOverrideActive();
    const nextVal = Boolean(active);
    if (state[flagName] === nextVal) return;
    state[flagName] = nextVal;
    const nextOverride = isAnyHoldOverrideActive();
    if (prevOverride !== nextOverride) {
      applyEffectiveInkTool(true);
      const lbl = INK_TOOL_LABELS[state.inkTool] || state.inkTool;
      if (nextOverride) {
        flashPenIndicator(clientX, clientY, `按住笔键 → ${lbl}`);
      } else {
        flashPenIndicator(clientX, clientY, `松手恢复 → ${lbl}`);
        const cnt = state.pageStrokes.length + state.marginStrokes.length;
        updateInkSaveBadge(cnt > 0 ? `${cnt} 笔批注` : "Pencil就绪");
      }
    }
  }

  function updatePenBtnSettingsUI() {
    const targetLbl = INK_TOOL_LABELS[state.penBtnTarget] || "橡皮擦";
    const btn = $("pencilSettingsBtn");
    if (btn) {
      btn.textContent = state.penBtnEraserEnabled ? `⚙ 笔键→${targetLbl.replace("荧光·", "")}` : "⚙ 笔键已关";
      btn.classList.toggle("active", state.penBtnEraserEnabled);
    }
    if ($("penBtnEraserEnabledChk")) $("penBtnEraserEnabledChk").checked = state.penBtnEraserEnabled;
    if ($("penBtnTargetSelect")) $("penBtnTargetSelect").value = state.penBtnTarget;
    if ($("applePencilNativeModeSelect")) $("applePencilNativeModeSelect").value = state.applePencilNativeMode || "auto";
    if ($("penHoldKeyLabel")) $("penHoldKeyLabel").textContent = state.recordingPenKey ? "请按下笔键或键盘按键..." : state.penHoldKeyCode;
    if ($("showThumbEraserChk")) $("showThumbEraserChk").checked = state.showThumbEraserBtn;
    const thumbBtn = $("thumbHoldEraserBtn");
    if (thumbBtn) {
      const showThumb = state.pencilBarOpen && state.showThumbEraserBtn && state.penBtnEraserEnabled;
      thumbBtn.classList.toggle("hidden", !showThumb);
      thumbBtn.textContent = `按住即${targetLbl.replace("荧光·", "")}`;
    }
  }

  function syncNativeIpadCapabilities() {
    if (!window.__AO_NATIVE_IPAD__) return;
    state.isNativeIpad = true;
    document.body.classList.add("native-ipad");
    $("nativeServerSwitchBtn")?.classList.remove("hidden");
    if (window.__AO_STANDALONE_IPAD__) {
      document.body.classList.add("standalone-ipad");
      $("standaloneIpadImportBox")?.classList.remove("hidden");
      $("importDropZone")?.classList.add("hidden");
      $("moreIpadConnectItem")?.classList.add("hidden");
      $("moreExportUsbPacksItem")?.classList.add("hidden");
      $("morePcSyncItem")?.classList.remove("hidden");
      $("libPcSyncBtn")?.classList.remove("hidden");
      $("libAirdropBtn")?.classList.remove("hidden");
      $("moreShutdownItem")?.classList.add("hidden");
      $("moreShutdownSep")?.classList.add("hidden");
    }
    if (localStorage.getItem("ao_thumb_eraser") === null) {
      state.showThumbEraserBtn = false;
    }
    const sig = $("penBtnSignalText");
    if (sig && sig.textContent.includes("等待检测")) {
      sig.textContent = "✅ 已连接 iPad 原生应用：支持 Apple Pencil Pro 轻捏笔杆与 Pencil 2 双击笔杆切换橡皮擦";
    }
    updatePenBtnSettingsUI();
  }

  // 接收微信 / WPS / 文件 App / AirDrop 批量 .aopack 分享导入通知
  window.aoOnNativePdfImported = async function (payload) {
    try {
      const title = (payload && payload.title) || "新教材";
      const bookId = payload && payload.book_id;
      const openNow = Boolean(payload && payload.open_now);
      const isPack = Boolean(payload && payload.is_pack);
      const batchCount = parseInt((payload && payload.batch_count) || "1", 10) || 1;
      closeModals();
      if (batchCount > 1) {
        showToast(isPack ? `✅ 已批量接收并极速挂载 ${batchCount} 本已向量化教材（含《${title}》等，0 秒免 OCR）` : `✅ 已批量导入 ${batchCount} 本教材（含《${title}》等）`, 4200);
      } else {
        showToast(isPack ? `✅ 已极速挂载已向量化教材《${title}》（无需重跑 OCR）` : `已接收《${title}》，可立即阅读批注，后台正在端侧 OCR 建库...`, 3600);
      }
      await loadBooksList(true);
      pollImportQueue(true);
      if (bookId && openNow && batchCount === 1) {
        await selectBook(bookId, 1, "reader");
      }
    } catch (_) {}
  };

  window.aoOnScannedSyncURL = function (url) {
    if ($("pcSyncUrlInput") && url) {
      $("pcSyncUrlInput").value = url;
      localStorage.setItem("ao_pc_sync_url", url);
      probePcSyncManifest();
    }
  };

  window.aoOnScannedOtaURL = function (url) {
    if ($("otaPcUrlInput") && url) {
      $("otaPcUrlInput").value = url;
      localStorage.setItem("ao_ota_pc_url", url);
      checkOtaUpdate(true);
    }
  };

  window.aoOnNativeStudyImported = function () {
    showToast("✅ 已通过隔空投送导入并合并手写批注、书签与学习笔记", 3600);
    if (state.mode === "reader" && state.bookId) loadPage(state.pdfPage, [], false);
    else loadBooksList(false);
  };

  // ==================== AirDrop 隔空投送批量传阅 ====================
  let airdropSelectedIds = new Set();

  function updateAirdropSelectionUI() {
    const books = state.books || [];
    const validIds = new Set(books.map((b) => b.book_id));
    airdropSelectedIds = new Set(Array.from(airdropSelectedIds).filter((id) => validIds.has(id)));
    const cnt = airdropSelectedIds.size;
    if ($("airdropSelectionSummary")) {
      $("airdropSelectionSummary").textContent = `已选 ${cnt} / ${books.length} 本`;
    }
    const labelUnit = cnt > 1 ? `批量投送已选 ${cnt} 本` : (cnt === 1 ? "投送已选 1 本" : "请先勾选教材");
    if ($("airdropSendPackBtn")) $("airdropSendPackBtn").textContent = `📡 AirDrop ${labelUnit}整书向量包 (.aopack)`;
    if ($("airdropSendStudyBtn")) $("airdropSendStudyBtn").textContent = `📡 AirDrop ${labelUnit}学习批注 (.aostudy)`;
    if ($("airdropSendPdfBtn")) $("airdropSendPdfBtn").textContent = `📡 AirDrop ${labelUnit}原版 PDF`;
  }

  function renderAirdropBooksList() {
    const listEl = $("airdropBooksList");
    if (!listEl) return;
    const books = state.books || [];
    if (!books.length) {
      listEl.innerHTML = `<div style="padding:14px;text-align:center;color:var(--text-3);font-size:12px;">书架暂无教材</div>`;
      updateAirdropSelectionUI();
      return;
    }
    listEl.innerHTML = books.map((b) => {
      const checked = airdropSelectedIds.has(b.book_id);
      return `
        <label class="airdrop-book-item${checked ? " checked" : ""}">
          <input type="checkbox" class="airdrop-book-chk" data-bid="${escHtml(b.book_id)}" ${checked ? "checked" : ""} />
          <div class="airdrop-book-item-meta">
            <div class="airdrop-book-item-title">${escHtml(b.title || b.book_id)}</div>
            <div class="airdrop-book-item-sub">${escHtml(b.category || "未分类")} · ${b.total_pages || 0} 页 · ${b.total_figures || 0} 图谱</div>
          </div>
          ${b.book_id === state.bookId ? `<span class="badge">当前</span>` : ""}
        </label>`;
    }).join("");
    listEl.querySelectorAll(".airdrop-book-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        const bid = chk.dataset.bid;
        if (chk.checked) airdropSelectedIds.add(bid);
        else airdropSelectedIds.delete(bid);
        chk.closest(".airdrop-book-item")?.classList.toggle("checked", chk.checked);
        updateAirdropSelectionUI();
      });
    });
    updateAirdropSelectionUI();
  }

  function openAirdropModal(preselectBookId = null) {
    closePopovers();
    const books = state.books || [];
    if (preselectBookId) {
      airdropSelectedIds = new Set([preselectBookId]);
    } else if (!airdropSelectedIds.size) {
      const defId = state.bookId || (books[0] && books[0].book_id) || "";
      if (defId) airdropSelectedIds = new Set([defId]);
    }
    const catSel = $("airdropCatSelect");
    if (catSel) {
      const cats = Array.from(new Set(books.map((b) => b.category || "未分类")));
      catSel.innerHTML = `<option value="">按分类快选…</option>` + cats.map((c) => `<option value="${escHtml(c)}">勾选「${escHtml(c)}」</option>`).join("");
      catSel.value = "";
    }
    const incChk = $("airdropIncludeStudyChk");
    if (incChk) {
      incChk.checked = localStorage.getItem("ao_airdrop_inc_study") === "1";
    }
    renderAirdropBooksList();
    openModal("airdropModal");
  }

  async function triggerAirDropSend(mode) {
    const selectedIds = Array.from(airdropSelectedIds);
    if (!selectedIds.length) {
      showToast("请至少勾选一本要传阅的教材");
      return;
    }
    const includeStudy = Boolean($("airdropIncludeStudyChk")?.checked);
    localStorage.setItem("ao_airdrop_inc_study", includeStudy ? "1" : "0");

    if (window.__AO_NATIVE_IPAD__ && window.webkit?.messageHandlers?.aoNative) {
      if (selectedIds.length > 1 && !window.__AO_NATIVE_IPAD__.supportsBatchAirDrop) {
        showToast("批量投送多本教材需先安装 v7.3.2 原生 IPA（当前可先单选 1 本直接 AirDrop 投送）", 4200);
        return;
      }
      postNativeMessage({
        action: "airdropShare",
        mode,
        bookIds: selectedIds,
        bookId: selectedIds[0],
        includeStudy,
      });
      return;
    }
    if (mode === "aostudy") {
      downloadUrlOrWeb(`/api/sync/study-bundle?book_ids=${encodeURIComponent(selectedIds.join(","))}`);
      showToast(`已导出所选 ${selectedIds.length} 本教材的学习批注包 (.aostudy)`, 3000);
    } else if (mode === "pdf") {
      downloadUrlOrWeb(`/api/sync/book/${encodeURIComponent(selectedIds[0])}/file/book.pdf`);
      if (selectedIds.length > 1) {
        showToast(`浏览器端已开始下载首本 PDF（批量多本 AirDrop 直传请在 iPad 端使用）`, 3400);
      } else {
        showToast("已开始下载原版 PDF", 2500);
      }
    } else {
      showToast(`正在流式打包所选 ${selectedIds.length} 本教材为离线合集包 (.aopack)...`, 4500);
      try {
        const res = await apiJson("/api/sync/export-batch-aopack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ book_ids: selectedIds, include_study: includeStudy }),
        });
        showToast(`✅ 已导出 ${res.count} 本教材合集包（${(res.total_bytes / 1048576).toFixed(1)} MB）并打开文件夹，可直接传给同事 iPad！`, 4800);
      } catch (err) {
        showToast(`导出失败：${err.message}`, 3600);
      }
    }
  }

  // ==================== 内置版本同步更新模块（电脑扫码 -> iPad 1 秒无线热更新） ====================
  async function openOtaUpdateModal() {
    closePopovers();
    openModal("otaUpdateModal");
    const isStandaloneIpad = Boolean(window.__AO_STANDALONE_IPAD__);
    $("otaPcPanel")?.classList.toggle("hidden", isStandaloneIpad);
    $("otaIpadPanel")?.classList.toggle("hidden", !isStandaloneIpad);

    if (!isStandaloneIpad) {
      try {
        const mf = await apiJson("/api/ota/manifest");
        if ($("otaPcVersionLabel")) $("otaPcVersionLabel").textContent = `v${mf.version || ""}`;
        if ($("otaPcBuildLabel")) $("otaPcBuildLabel").textContent = `(${mf.build_id || ""})`;
        if ($("otaPcQrBox")) $("otaPcQrBox").innerHTML = mf.qr_svg || "<div style='color:var(--text-3);padding:12px;'>未生成二维码</div>";
        if ($("otaPcUrlLabel")) $("otaPcUrlLabel").textContent = mf.primary_url || "";
      } catch (err) {
        if ($("otaPcQrBox")) $("otaPcQrBox").textContent = `加载失败: ${err.message}`;
      }
      return;
    }

    try {
      const st = await apiJson("/api/local-ota/status");
      if ($("otaIpadCurVer")) $("otaIpadCurVer").textContent = `v${st.version || "7.2.0"}`;
      if ($("otaIpadHotBadge")) {
        $("otaIpadHotBadge").textContent = st.is_hot_updated ? "已无线热更新" : "出厂内置";
        $("otaIpadHotBadge").className = st.is_hot_updated ? "badge badge-accent" : "badge";
      }
      if ($("otaIpadCurBuild")) {
        $("otaIpadCurBuild").textContent = `原生内核 v${st.native_version || "7.2.0"} · 构建 ${st.build_id || ""}`;
      }
      $("otaResetBtn")?.classList.toggle("hidden", !st.is_hot_updated);
      const saved = st.saved_pc_url || localStorage.getItem("ao_ota_pc_url") || localStorage.getItem("ao_pc_sync_url") || "";
      if ($("otaPcUrlInput") && !$("otaPcUrlInput").value.trim() && saved) {
        $("otaPcUrlInput").value = saved;
      }
    } catch (err) {
      showToast(`读取本机版本状态失败: ${err.message}`);
    }
  }

  async function checkOtaUpdate(autoApplyIfReady = false) {
    const pcUrl = ($("otaPcUrlInput")?.value || "").trim().replace(/\/+$/, "");
    if (!pcUrl) {
      showToast("请先扫码或输入电脑端局域网地址");
      return;
    }
    localStorage.setItem("ao_ota_pc_url", pcUrl);
    const box = $("otaCheckResultBox");
    const txt = $("otaCheckResultText");
    const applyBtn = $("otaApplyBtn");
    box?.classList.remove("hidden");
    applyBtn?.classList.add("hidden");
    if (txt) txt.textContent = "正在连接电脑检测最新版本与 SHA-256 指纹...";
    try {
      const res = await apiJson(`/api/local-ota/check?pc_url=${encodeURIComponent(pcUrl)}`);
      if (!res.ok) {
        if (txt) txt.innerHTML = `<span style="color:var(--danger);">检测失败：${escHtml(res.error || "无法连接电脑")}</span>`;
        return;
      }
      const kb = ((res.total_bytes || 0) / 1024).toFixed(0);
      if (!res.has_update) {
        if (txt) txt.innerHTML = `✅ 当前 iPad 已是电脑端最新一致版本 <strong>v${escHtml(res.pc_version)}</strong>（<code>${escHtml(res.pc_build_id)}</code>），无需重复更新。`;
        return;
      }
      const ipaTip = res.needs_ipa_upgrade
        ? `<div style="margin-top:6px;color:var(--gold);font-size:12px;">⚠ 本次电脑更新同时包含底层 iOS 原生内核升级（需 v${escHtml(res.min_native_version)}），可先热更新最新界面与词库，后续再用 Sideloadly 覆盖安装新版 IPA。</div>`
        : "";
      if (txt) {
        txt.innerHTML = `🎉 发现电脑端新版本：<strong>v${escHtml(res.pc_version)}</strong>（<code>${escHtml(res.pc_build_id)}</code>），共 ${res.files_count || 0} 个资源文件（仅 ${kb} KB，SHA-256 校验）。${ipaTip}`;
      }
      applyBtn?.classList.remove("hidden");
      if (autoApplyIfReady && res.can_hot_update) {
        await applyOtaUpdate();
      }
    } catch (err) {
      if (txt) txt.innerHTML = `<span style="color:var(--danger);">检测异常：${escHtml(err.message)}</span>`;
    }
  }

  async function applyOtaUpdate() {
    const pcUrl = ($("otaPcUrlInput")?.value || "").trim().replace(/\/+$/, "");
    if (!pcUrl) return;
    const btn = $("otaApplyBtn");
    if (btn) { btn.disabled = true; btn.textContent = "正在下载并校验 SHA-256..."; }
    try {
      const res = await apiJson("/api/local-ota/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pc_url: pcUrl }),
      });
      if (!res.ok) {
        showToast(`更新失败：${res.error || "未知错误"}`, 4000);
        if (btn) { btn.disabled = false; btn.textContent = "⚡ 立即无线热更新到 iPad（1 秒生效）"; }
        return;
      }
      showToast(`✅ 已成功热更新至 v${res.version}，正在刷新界面...`, 2600);
      setTimeout(() => window.location.reload(), 700);
    } catch (err) {
      showToast(`热更新失败：${err.message}`, 4000);
      if (btn) { btn.disabled = false; btn.textContent = "⚡ 立即无线热更新到 iPad（1 秒生效）"; }
    }
  }

  async function resetOtaUpdate() {
    if (!confirm("确定清除已热更新的界面缓存，恢复为当前 IPA 出厂内置版本吗？（你的书籍、手写批注和笔记不会受影响）")) return;
    try {
      const res = await apiJson("/api/local-ota/reset", { method: "POST" });
      if (res.ok) {
        showToast("✅ 已恢复出厂内置版本，正在刷新...");
        setTimeout(() => window.location.reload(), 600);
      }
    } catch (err) {
      showToast(`恢复失败: ${err.message}`);
    }
  }

  // ==================== iPad 独立版：电脑 Wi-Fi 同步 & USB 离线书包挂载 ====================
  let pcSyncManifestBooks = [];
  let pcSyncSelectedIds = new Set();
  let pcSyncPollTimer = null;

  function openPcSyncModal() {
    openModal("pcSyncModal");
    if ($("pcSyncUrlInput") && !$("pcSyncUrlInput").value.trim()) {
      $("pcSyncUrlInput").value = localStorage.getItem("ao_pc_sync_url") || "http://192.168.30.10:18766";
    }
    pollPcSyncStatus(true);
  }

  function renderPcSyncBookRows() {
    const listEl = $("pcSyncBooksList");
    if (!listEl) return;
    const localIds = new Set((state.books || []).map((b) => b.book_id));
    listEl.innerHTML = pcSyncManifestBooks.map((b) => {
      const checked = pcSyncSelectedIds.has(b.book_id);
      const synced = localIds.has(b.book_id);
      return `
        <label style="display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:8px;background:var(--bg-surface);border:1px solid var(--border);cursor:pointer;">
          <input type="checkbox" class="pc-sync-book-chk" data-bid="${escHtml(b.book_id)}" ${checked ? "checked" : ""} />
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(b.title)}</div>
            <div style="font-size:11.5px;color:var(--text-3);">${escHtml(b.category)} · ${b.total_pages} 页 · ${b.total_chunks} 向量段 · ${b.total_figures} 图谱 · <strong>${b.size_mb} MB</strong></div>
          </div>
          <span class="badge ${synced ? "badge-success" : ""}">${synced ? "✓ 本机已有" : "待同步"}</span>
        </label>`;
    }).join("");
    listEl.querySelectorAll(".pc-sync-book-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        const bid = chk.dataset.bid;
        if (chk.checked) pcSyncSelectedIds.add(bid);
        else pcSyncSelectedIds.delete(bid);
        updatePcSyncSelectionSummary();
      });
    });
    updatePcSyncSelectionSummary();
  }

  function updatePcSyncSelectionSummary() {
    const el = $("pcSyncSelectionSummary");
    if (!el) return;
    let cnt = 0, mb = 0;
    for (const b of pcSyncManifestBooks) {
      if (pcSyncSelectedIds.has(b.book_id)) { cnt += 1; mb += Number(b.size_mb || 0); }
    }
    el.textContent = `已选 ${cnt} / ${pcSyncManifestBooks.length} 本（共 ${(mb / 1024).toFixed(2)} GB）`;
  }

  async function probePcSyncManifest() {
    let url = ($("pcSyncUrlInput")?.value || "").trim().replace(/\/+$/, "");
    if (!url) return showToast("请输入电脑局域网地址");
    if (!/^https?:\/\//i.test(url)) url = "http://" + url;
    $("pcSyncUrlInput").value = url;
    localStorage.setItem("ao_pc_sync_url", url);
    if ($("pcSyncProbeStatus")) $("pcSyncProbeStatus").textContent = `正在连接 ${url} 获取已向量化书单...`;
    try {
      const data = await apiJson(`/api/local-sync/probe?pc_url=${encodeURIComponent(url)}`);
      if (!data.ok) throw new Error(data.error || "连接失败");
      pcSyncManifestBooks = data.books || [];
      const localIds = new Set((state.books || []).map((b) => b.book_id));
      pcSyncSelectedIds = new Set(pcSyncManifestBooks.filter((b) => !localIds.has(b.book_id)).map((b) => b.book_id));
      if (!pcSyncSelectedIds.size && pcSyncManifestBooks.length) {
        pcSyncSelectedIds = new Set(pcSyncManifestBooks.map((b) => b.book_id));
      }
      if ($("pcSyncProbeStatus")) {
        $("pcSyncProbeStatus").textContent = `✅ 已连接电脑知识库 v${data.version || ""}：共 ${pcSyncManifestBooks.length} 本已向量化教材（总计 ${data.total_gb || 0} GB）`;
      }
      $("pcSyncListWrap")?.classList.remove("hidden");
      renderPcSyncBookRows();
    } catch (err) {
      if ($("pcSyncProbeStatus")) $("pcSyncProbeStatus").textContent = `❌ 连接失败：${err.message}（请确认电脑已启动知识库且与 iPad 在同一 Wi-Fi）`;
    }
  }

  async function startPcWifiSync() {
    const url = ($("pcSyncUrlInput")?.value || "").trim().replace(/\/+$/, "");
    const ids = Array.from(pcSyncSelectedIds);
    const includeStudy = Boolean($("pcSyncIncludeStudyChk")?.checked);
    if (!url) return showToast("请先输入电脑地址");
    if (!ids.length && !includeStudy) return showToast("请至少勾选一本书籍");
    try {
      await apiJson("/api/local-sync/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pc_url: url, book_ids: ids, include_study: includeStudy }),
      });
      $("pcSyncProgressBox")?.classList.remove("hidden");
      pollPcSyncStatus(false);
    } catch (err) {
      showToast(`启动同步失败：${err.message}`, 3200);
    }
  }

  async function pollPcSyncStatus(silentInit = false) {
    clearTimeout(pcSyncPollTimer);
    try {
      const st = await apiJson("/api/local-sync/status");
      const running = Boolean(st.running);
      const hasMsg = Boolean(st.message);
      if (running || (!silentInit && hasMsg)) {
        $("pcSyncProgressBox")?.classList.remove("hidden");
        if ($("pcSyncProgressTitle")) $("pcSyncProgressTitle").textContent = st.message || "同步中...";
        if ($("pcSyncProgressPct")) $("pcSyncProgressPct").textContent = `${st.progress || 0}%`;
        if ($("pcSyncProgressBar")) $("pcSyncProgressBar").style.width = `${st.progress || 0}%`;
        if ($("pcSyncProgressDetail")) $("pcSyncProgressDetail").textContent = st.detail || "";
      }
      $("pcSyncCancelBtn")?.classList.toggle("hidden", !running);
      if ($("pcSyncStartBtn")) $("pcSyncStartBtn").disabled = running;
      if (running) {
        pcSyncPollTimer = setTimeout(() => pollPcSyncStatus(false), 900);
      } else if (st.completed_books > 0 && !silentInit) {
        await loadBooksList(true);
        if (pcSyncManifestBooks.length) renderPcSyncBookRows();
        showToast(st.message || "✅ 书库同步已完成，现已可 100% 离线使用！", 3500);
      }
    } catch (_) {}
  }

  async function triggerUsbPackScan() {
    try {
      const res = await apiJson("/api/local-sync/scan-usb", { method: "POST" });
      if (res.found_count > 0) {
        $("pcSyncProgressBox")?.classList.remove("hidden");
        showToast(`发现 ${res.found_count} 个离线书包，正在极速挂载...`);
        pollPcSyncStatus(false);
      } else {
        showToast("未在文稿目录发现新的 .aopack 书包或 PDF（请先通过 USB 文件共享拖入）", 3200);
      }
    } catch (err) {
      showToast(`扫描失败：${err.message}`);
    }
  }

  async function pcExportUsbPacks() {
    closePopovers();
    showToast("正在流式打包全部已向量化教材为 .aopack 离线书包，请稍候...", 5000);
    try {
      const res = await apiJson("/api/sync/export-usb-packs", { method: "POST" });
      showToast(`✅ 已导出 ${res.count} 本教材（${(res.total_bytes / 1073741824).toFixed(2)} GB，耗时 ${res.elapsed_s}s）并打开文件夹！`, 5000);
    } catch (err) {
      showToast(`导出失败：${err.message}`, 3600);
    }
  }

  function postNativeMessage(payload) {
    try {
      const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.aoNative;
      if (h && typeof h.postMessage === "function") {
        h.postMessage(payload);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function downloadDataUrlOrWeb(filename, dataUrl) {
    if (postNativeMessage({ action: "saveDataUrl", filename, dataUrl })) return true;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.click();
    return false;
  }

  function textToBase64DataUrl(text, mime = "text/markdown;charset=utf-8") {
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return `data:${mime};base64,${btoa(bin)}`;
  }

  function openExportUrl(url) {
    const absUrl = new URL(url, window.location.origin).href;
    if (postNativeMessage({ action: "downloadUrl", url: absUrl })) return;
    window.open(url, "_blank");
  }

  window.aoNativePencilEvent = function (ev) {
    if (!ev || typeof ev !== "object") return;
    const evType = String(ev.type || "");
    const phase = String(ev.phase || "");
    reportPenSignal(`原生 Apple Pencil 信号: ${evType}${phase ? ` (${phase})` : ""}`);
    if (!state.penBtnEraserEnabled) return;
    if (state.mode === "reader" && !state.pencilBarOpen) {
      togglePencilBar(true);
    }
    const targetLbl = INK_TOOL_LABELS[state.penBtnTarget] || "橡皮擦";
    const baseLbl = INK_TOOL_LABELS[state.baseInkTool] || "钢笔";

    if (evType === "double_tap") {
      state.nativeLatchActive = !state.nativeLatchActive;
      state.nativeSqueezeHeld = false;
      applyEffectiveInkTool(true);
      flashPenIndicator(null, null, state.nativeLatchActive ? `双击笔杆 → ${targetLbl}` : `双击笔杆 → 恢复${baseLbl}`);
      return;
    }

    if (evType === "squeeze") {
      const mode = state.applePencilNativeMode || "auto";
      if (mode === "toggle") {
        if (phase === "ended") {
          state.nativeLatchActive = !state.nativeLatchActive;
          state.nativeSqueezeHeld = false;
          applyEffectiveInkTool(true);
          flashPenIndicator(null, null, state.nativeLatchActive ? `轻捏笔杆 → ${targetLbl}` : `轻捏笔杆 → 恢复${baseLbl}`);
        }
        return;
      }
      if (mode === "hold") {
        if (phase === "began") {
          state.nativeLatchActive = false;
          setHoldFlag("nativeSqueezeHeld", true);
        } else if (phase === "ended" || phase === "cancelled") {
          setHoldFlag("nativeSqueezeHeld", false);
        }
        return;
      }
      // auto 智能自适应：短捏切换，长捏/边捏边擦松手即回画笔
      if (phase === "began") {
        state._squeezeBeganTs = performance.now();
        state._drewDuringSqueeze = false;
        state._wasLatchedBeforeSqueeze = state.nativeLatchActive;
        if (!state._wasLatchedBeforeSqueeze) {
          state.nativeSqueezeHeld = true;
          applyEffectiveInkTool(true);
          flashPenIndicator(null, null, `轻捏笔杆 → ${targetLbl}`);
        }
      } else if (phase === "ended" || phase === "cancelled") {
        const dur = performance.now() - (state._squeezeBeganTs || 0);
        state.nativeSqueezeHeld = false;
        if (dur < 260 && !state._drewDuringSqueeze) {
          state.nativeLatchActive = !state._wasLatchedBeforeSqueeze;
          applyEffectiveInkTool(true);
          flashPenIndicator(null, null, state.nativeLatchActive ? `轻捏切换 → ${targetLbl}` : `轻捏恢复 → ${baseLbl}`);
        } else {
          state.nativeLatchActive = false;
          applyEffectiveInkTool(true);
          flashPenIndicator(null, null, `松开笔杆 → 恢复${baseLbl}`);
        }
      }
    }
  };

  function reportPenSignal(msg) {
    const el = $("penBtnSignalText");
    if (el && !$("pencilSettingsPopover")?.classList.contains("hidden")) {
      el.textContent = msg;
    }
  }

  function hideTextHlActionBar() {
    $("textHlActionBar")?.classList.add("hidden");
  }

  function showTextHlActionBar(text, anchorNormY) {
    const bar = $("textHlActionBar");
    if (!bar || !text) return;
    state.lastTextHlSnippet = text;
    $("textHlPreview").textContent = text.length > 36 ? text.slice(0, 36) + "…" : text;
    const topPct = Math.max(4, Math.min(86, anchorNormY * 100 - 7));
    bar.style.top = `${topPct}%`;
    bar.classList.remove("hidden");
  }

  function clearPageInk() {
    if (!state.pageStrokes.length && !state.marginStrokes.length && !state.marginNote.trim()) return;
    if (!confirm("确定清空本页全部手写笔画与留白笔记？")) return;
    pushInkUndoSnapshot();
    state.pageStrokes = []; state.marginStrokes = []; state.marginNote = "";
    if ($("marginNoteInput")) $("marginNoteInput").value = "";
    hideTextHlActionBar();
    invalidateCommittedLayer("page"); invalidateCommittedLayer("margin");
    redrawCanvas("page"); redrawCanvas("margin"); scheduleInkSave(true);
    showToast("已清空本页手写与留白笔记");
  }

  function clearMarginNoteOnly() {
    if (!state.marginStrokes.length && !state.marginNote.trim()) return showToast("本页留白纸已为空");
    if (!confirm("确定清空本页留白手写与文字笔记？")) return;
    pushInkUndoSnapshot();
    state.marginStrokes = []; state.marginNote = "";
    if ($("marginNoteInput")) $("marginNoteInput").value = "";
    invalidateCommittedLayer("margin");
    redrawCanvas("margin"); scheduleInkSave(true);
    showToast("已清空本页留白笔记");
  }

  function scheduleInkSave(immediate = false, useBeacon = false) {
    state.inkDirty = true;
    updateInkSaveBadge("保存中...");
    const doSave = () => {
      if (!immediate && !useBeacon && state._penDownActive) {
        inkSaveTimer = setTimeout(doSave, 900);
        return;
      }
      if (!state.inkDirty && !immediate) return;
      state.inkDirty = false;
      const jsonStr = JSON.stringify({
        book_id: state.bookId,
        pdf_page: state.pdfPage,
        book_page: state.bookPage,
        section_title: state.currentSectionTitle,
        strokes: state.pageStrokes,
        margin_strokes: state.marginStrokes,
        margin_note: state.marginNote,
        margin_open: state.marginOpen,
      });
      if (useBeacon && navigator.sendBeacon) {
        navigator.sendBeacon("/api/ink", new Blob([jsonStr], { type: "text/plain;charset=UTF-8" }));
        return;
      }
      fetch("/api/ink", { method: "POST", headers: { "Content-Type": "application/json" }, body: jsonStr, keepalive: Boolean(useBeacon) })
        .then((r) => { if (r.ok) updateInkSaveBadge("已本地保存"); })
        .catch(() => updateInkSaveBadge("重试中"));
    };
    clearTimeout(inkSaveTimer);
    if (immediate) doSave();
    else inkSaveTimer = setTimeout(doSave, 1100);
  }

  async function loadPageInk(pdfPage) {
    state.inkUndoStack = []; state.inkRedoStack = []; state.inkDirty = false;
    try {
      const data = await apiJson(`/api/ink?book_id=${encodeURIComponent(state.bookId)}&pdf_page=${pdfPage}`);
      state.pageStrokes = Array.isArray(data.strokes) ? data.strokes : [];
      state.marginStrokes = Array.isArray(data.margin_strokes) ? data.margin_strokes : [];
      state.marginNote = data.margin_note || "";
      $("marginNoteInput").value = state.marginNote;
      const cnt = state.pageStrokes.length + state.marginStrokes.length;
      updateInkSaveBadge(cnt > 0 ? `${cnt} 笔批注` : "Pencil就绪");
    } catch (_) {
      state.pageStrokes = []; state.marginStrokes = []; state.marginNote = "";
      $("marginNoteInput").value = "";
    }
    invalidateCommittedLayer("page"); invalidateCommittedLayer("margin");
    resizeAndRedrawCanvas("page");
    if (state.marginOpen) resizeAndRedrawCanvas("margin");
  }

  function resizeAndRedrawCanvas(kind) {
    const cv = kind === "page" ? $("inkCanvas") : $("marginInkCanvas");
    const hoverCv = kind === "page" ? $("penHoverCanvas") : $("marginHoverCanvas");
    const host = kind === "page" ? $("pageFrameWrap") : $("marginCanvasWrap");
    if (!cv || !host) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (w < 10 || h < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    // 正在落笔书写期间，绝不因 1~2px 布局抖动清空画布导致断笔！
    if (state._penDownActive && cv.width > 0 && Math.abs(cv.width - pw) <= 4 && Math.abs(cv.height - ph) <= 4) {
      return;
    }
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw; cv.height = ph;
      invalidateCommittedLayer(kind);
    }
    if (hoverCv && (hoverCv.width !== pw || hoverCv.height !== ph)) {
      hoverCv.width = pw; hoverCv.height = ph;
    }
    redrawCanvas(kind);
  }

  // ==================== 真实纸纹石墨图案 + 单次闭合丝带渲染（彻底消灭铅笔点状串珠） ====================
  const PENCIL_GRADES = {
    "2H": { widthMul: 0.68, alphaMul: 0.44, density: 0.56, tiltMul: 0.65 },
    "HB": { widthMul: 0.92, alphaMul: 0.66, density: 0.72, tiltMul: 0.85 },
    "2B": { widthMul: 1.14, alphaMul: 0.82, density: 0.84, tiltMul: 1.05 },
    "4B": { widthMul: 1.46, alphaMul: 0.94, density: 0.93, tiltMul: 1.35 },
  };
  const _graphitePatternCache = new Map();

  function parseHexRgb(hex) {
    const clean = String(hex || "#334155").replace("#", "").trim();
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0");
    const n = parseInt(full.slice(0, 6), 16);
    if (Number.isNaN(n)) return [51, 65, 85];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function getGraphitePattern(ctx, hexColor, grade) {
    const g = PENCIL_GRADES[grade] ? grade : "HB";
    const key = `${(hexColor || "#334155").toLowerCase()}_${g}`;
    if (_graphitePatternCache.has(key)) return _graphitePatternCache.get(key);
    const tile = document.createElement("canvas");
    const sz = 48;
    tile.width = sz; tile.height = sz;
    const tctx = tile.getContext("2d");
    const img = tctx.createImageData(sz, sz);
    const [r, gr, b] = parseHexRgb(hexColor);
    const cfg = PENCIL_GRADES[g];
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        // 确定性纸张纤维噪点：无闪烁、呈现真实素描纸牙纹理
        const h1 = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        const h2 = Math.abs(Math.sin((x * 0.5) * 39.346 + (y * 0.5) * 11.135) * 19283.17) % 1;
        const grain = 0.58 * h1 + 0.42 * h2;
        const idx = (y * sz + x) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = gr;
        img.data[idx + 2] = b;
        if (grain > 1.0 - cfg.density) {
          const strength = (grain - (1.0 - cfg.density)) / cfg.density;
          img.data[idx + 3] = Math.round(95 + strength * 160);
        } else {
          img.data[idx + 3] = Math.round(grain * 62);
        }
      }
    }
    tctx.putImageData(img, 0, 0);
    const pat = ctx.createPattern(tile, "repeat") || hexColor;
    if (_graphitePatternCache.size > 48) _graphitePatternCache.clear();
    _graphitePatternCache.set(key, pat);
    return pat;
  }

  function extractPenPose(ev) {
    let altitudeDeg = 90;
    let azimuthRad = state._lastStableAzimuthRad !== null ? state._lastStableAzimuthRad : Math.PI * 0.75;
    let tiltMag = 0;
    let hasTilt = false;

    // 1. 捕获真实倾角与方位角（同时兼容 altitudeAngle/azimuthAngle 与 tiltX/tiltY，接近垂直时亦保留有效 azimuthAngle）
    const hasRealAlt =
      typeof ev.altitudeAngle === "number" &&
      !Number.isNaN(ev.altitudeAngle) &&
      ev.altitudeAngle > 0 &&
      ev.altitudeAngle < Math.PI * 0.5 - 0.002;
    const hasRealAz =
      typeof ev.azimuthAngle === "number" &&
      !Number.isNaN(ev.azimuthAngle) &&
      (ev.azimuthAngle !== 0 || hasRealAlt);

    if (hasRealAlt) {
      altitudeDeg = Math.max(5, Math.min(90, (ev.altitudeAngle * 180) / Math.PI));
      tiltMag = Math.min(1, Math.max(0, (90 - altitudeDeg) / 70));
      if (hasRealAz) azimuthRad = ev.azimuthAngle;
      hasTilt = tiltMag > 0.008;
    } else if ((ev.tiltX || 0) !== 0 || (ev.tiltY || 0) !== 0) {
      const txRad = (Math.max(-85, Math.min(85, ev.tiltX || 0)) * Math.PI) / 180;
      const tyRad = (Math.max(-85, Math.min(85, ev.tiltY || 0)) * Math.PI) / 180;
      const tanX = Math.tan(txRad), tanY = Math.tan(tyRad);
      const hyp = Math.hypot(tanX, tanY);
      if (hyp > 1e-4) {
        azimuthRad = Math.atan2(tanY, tanX);
        altitudeDeg = Math.max(5, Math.min(90, (Math.atan(1 / hyp) * 180) / Math.PI));
        tiltMag = Math.min(1, Math.max(0, (90 - altitudeDeg) / 70));
        hasTilt = tiltMag > 0.008;
      }
    } else if (hasRealAz) {
      azimuthRad = ev.azimuthAngle;
      hasTilt = true;
    }

    if (hasTilt) state._lastStableAzimuthRad = azimuthRad;

    // 2. 读取 Apple Pencil Pro 陀螺仪笔杆自转 twist（0~359°）
    const twistDeg = typeof ev.twist === "number" && !Number.isNaN(ev.twist) ? ev.twist : 0;
    const twistRad = (twistDeg * Math.PI) / 180;

    // 3. 笔尖旋转角（悬停预览与扁尖钢笔实时同步旋转）
    const baseRad = ((state.penChiselDeg || 0) * Math.PI) / 180;
    const azOffset = state._lastStableAzimuthRad !== null ? (state._lastStableAzimuthRad - Math.PI * 0.75) : 0;
    const nibRad = state.penRotateFollow ? (baseRad + twistRad + azOffset) : baseRad;
    const penDirRad = (state._lastStableAzimuthRad !== null ? state._lastStableAzimuthRad : Math.PI * 0.75) + twistRad;
    const normNibDeg = (((nibRad * 180) / Math.PI) % 180 + 180) % 180;
    return { altitudeDeg, azimuthRad, tiltMag, twistDeg, nibRad, penDirRad, nibDeg: normNibDeg };
  }

  function clearHoverNibPreview(hoverCv) {
    if (!hoverCv) return;
    const ctx = hoverCv.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, hoverCv.width, hoverCv.height);
  }

  function drawHoverNibPreview(hoverCv, ev) {
    if (!hoverCv || !state.penHoverEnabled) return;
    const rect = hoverCv.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(rect.width * dpr), ph = Math.round(rect.height * dpr);
    if (hoverCv.width !== pw || hoverCv.height !== ph) {
      hoverCv.width = pw; hoverCv.height = ph;
    }
    const ctx = hoverCv.getContext("2d");
    ctx.clearRect(0, 0, pw, ph);
    const nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (ev.clientY - rect.top) / Math.max(1, rect.height);
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
    const x = nx * pw, y = ny * ph;
    const tool = state.inkTool;
    const isHl = tool === "hl_free" || tool === "hl_text";
    const inkCol = isHl ? (state.hlHexColor || "#eab308") : (state.inkColor || "#0f172a");

    ctx.save();
    if (tool === "eraser") {
      const rPx = Math.max(6 * dpr, getEffectiveEraserRadius() * pw);
      ctx.beginPath();
      ctx.arc(x, y, rPx, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(15, 118, 110, 0.10)";
      ctx.fill();
      ctx.setLineDash([4 * dpr, 3 * dpr]);
      ctx.lineWidth = 1.6 * dpr;
      ctx.strokeStyle = "#0f766e";
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // 统一所有画笔（钢笔 / 铅笔 / 荧光笔 / 力线）采用力线同款清爽圆点+描边环预览
      const baseW = Math.max(2 * dpr, state.inkWidth * (pw / 760));
      const rPx = isHl ? Math.max(4.5 * dpr, baseW * 1.15) : Math.max(2.5 * dpr, baseW * 0.62);
      ctx.beginPath();
      ctx.arc(x, y, rPx, 0, Math.PI * 2);
      ctx.fillStyle = inkCol;
      ctx.globalAlpha = isHl ? 0.36 : 0.48;
      ctx.fill();
      ctx.globalAlpha = 0.88;
      ctx.lineWidth = 1.2 * dpr;
      ctx.strokeStyle = inkCol;
      ctx.stroke();
    }
    ctx.restore();
  }

  function fillSmoothRibbon(ctx, rawPts, w, h, radiusAt) {
    if (!rawPts || rawPts.length < 2) return;
    // 1. 过滤极近重复采样点并做中点平滑插值，避免尖角扭曲
    const pts = [];
    for (let i = 0; i < rawPts.length; i++) {
      const x = rawPts[i][0] * w, y = rawPts[i][1] * h;
      const p = rawPts[i][2] !== undefined ? rawPts[i][2] : 0.5;
      const t = rawPts[i][3] || 0;
      const az = rawPts[i][4] !== undefined ? rawPts[i][4] : Math.PI * 0.25;
      if (!pts.length || Math.hypot(x - pts[pts.length - 1].x, y - pts[pts.length - 1].y) >= 0.35) {
        pts.push({ x, y, p, t, az });
      }
    }
    if (pts.length < 2) {
      const only = pts[0] || { x: rawPts[0][0] * w, y: rawPts[0][1] * h, p: 0.5, t: 0, az: Math.PI * 0.25 };
      const r0 = Math.max(0.7, radiusAt(only, 0, 1, 0));
      ctx.beginPath(); ctx.arc(only.x, only.y, r0, 0, Math.PI * 2); ctx.fill();
      return;
    }

    const left = [], right = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(n - 1, i + 1)];
      let dx = next.x - prev.x, dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const segAng = Math.atan2(dy, dx);
      dx /= len; dy /= len;
      const nx = -dy, ny = dx;
      const rad = Math.max(0.55, radiusAt(pts[i], i, n, segAng));
      left.push({ x: pts[i].x + nx * rad, y: pts[i].y + ny * rad });
      right.push({ x: pts[i].x - nx * rad, y: pts[i].y - ny * rad });
    }

    // 2. 单次闭合多边形路径填充：整条笔画像素仅光栅化一次，绝对 0 顶点重叠黑点！
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < n - 1; i++) {
      ctx.quadraticCurveTo(left[i].x, left[i].y, (left[i].x + left[i + 1].x) * 0.5, (left[i].y + left[i + 1].y) * 0.5);
    }
    ctx.lineTo(left[n - 1].x, left[n - 1].y);

    // 末端圆头衔接（传入末端切线角 segAngEnd，避免角度扁尖笔帽跳变）
    const segAngEnd = Math.atan2(pts[n - 1].y - pts[n - 2].y, pts[n - 1].x - pts[n - 2].x);
    const endR = Math.max(0.55, radiusAt(pts[n - 1], n - 1, n, segAngEnd));
    const endAng = Math.atan2(left[n - 1].y - pts[n - 1].y, left[n - 1].x - pts[n - 1].x);
    ctx.arc(pts[n - 1].x, pts[n - 1].y, endR, endAng, endAng + Math.PI, true);

    for (let i = n - 2; i > 0; i--) {
      ctx.quadraticCurveTo(right[i].x, right[i].y, (right[i].x + right[i - 1].x) * 0.5, (right[i].y + right[i - 1].y) * 0.5);
    }
    ctx.lineTo(right[0].x, right[0].y);

    // 起点圆头衔接
    const segAng0 = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    const startR = Math.max(0.55, radiusAt(pts[0], 0, n, segAng0));
    const startAng = Math.atan2(right[0].y - pts[0].y, right[0].x - pts[0].x);
    ctx.arc(pts[0].x, pts[0].y, startR, startAng, startAng + Math.PI, true);

    ctx.closePath();
    ctx.fill();
  }

  function drawStrokeOnCtx(ctx, stroke, w, h) {
    // 精准框选文字高亮块渲染
    if (stroke.tool === "hl_text") {
      const rects = stroke.rects || [];
      if (!rects.length) return;
      ctx.save();
      ctx.fillStyle = stroke.color || "#eab308";
      ctx.globalAlpha = 0.34;
      for (const r of rects) {
        const rx = r[0] * w, ry = r[1] * h, rw = Math.max(4, (r[2] - r[0]) * w), rh = Math.max(6, (r[3] - r[1]) * h);
        const rad = Math.min(4, rh * 0.22);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(rx, ry, rw, rh, rad);
        else ctx.rect(rx, ry, rw, rh);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const pts = stroke.pts || [];
    if (!pts.length) return;
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = stroke.color || "#0f172a";
    const isHl = stroke.tool === "highlighter" || stroke.tool === "hl_free";
    const baseW = Math.max(1.2, (stroke.width || 3.2) * (w / 760));
    if (isHl) {
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = Math.max(10, baseW * 5.0);
    } else {
      ctx.globalAlpha = 1.0;
      ctx.lineWidth = baseW;
    }
    if (stroke.tool === "arrow" && pts.length >= 2) {
      const p0 = pts[0], p1 = pts[pts.length - 1];
      const x0 = p0[0] * w, y0 = p0[1] * h, x1 = p1[0] * w, y1 = p1[1] * h;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      const ang = Math.atan2(y1 - y0, x1 - x0), headLen = Math.max(10, ctx.lineWidth * 4);
      ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(x1 - headLen * Math.cos(ang - Math.PI / 6), y1 - headLen * Math.sin(ang - Math.PI / 6));
      ctx.moveTo(x1, y1); ctx.lineTo(x1 - headLen * Math.cos(ang + Math.PI / 6), y1 - headLen * Math.sin(ang + Math.PI / 6));
      ctx.stroke(); ctx.restore(); return;
    }
    if (pts.length === 1) {
      ctx.beginPath();
      if (stroke.tool === "pencil") {
        const g = PENCIL_GRADES[stroke.subType] ? stroke.subType : "HB";
        const cfg = PENCIL_GRADES[g];
        ctx.globalAlpha = cfg.alphaMul * 0.78;
        ctx.fillStyle = getGraphitePattern(ctx, stroke.color || "#334155", g);
        ctx.arc(pts[0][0] * w, pts[0][1] * h, Math.max(0.9, baseW * cfg.widthMul * 0.48), 0, Math.PI * 2);
      } else {
        ctx.fillStyle = stroke.color || "#0f172a";
        ctx.arc(pts[0][0] * w, pts[0][1] * h, ctx.lineWidth / 2, 0, Math.PI * 2);
      }
      ctx.fill(); ctx.restore(); return;
    }

    // 钢笔：区分「带笔锋压感钢笔 (fountain)」「角度扁尖钢笔 (angle_chisel)」「无笔锋等宽中性笔 (fineliner)」
    if (stroke.tool === "pen") {
      if (stroke.subType === "fineliner") {
        ctx.globalAlpha = 1.0;
        ctx.lineWidth = baseW;
        ctx.beginPath(); ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, ((pts[i][0] + pts[i + 1][0]) / 2) * w, ((pts[i][1] + pts[i + 1][1]) / 2) * h);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last[0] * w, last[1] * h); ctx.stroke(); ctx.restore(); return;
      }
      ctx.fillStyle = stroke.color || "#0f172a";
      ctx.globalAlpha = 1.0;
      if (stroke.subType === "angle_chisel") {
        fillSmoothRibbon(ctx, pts, w, h, (pt, idx, total, segAng) => {
          const az = pt.az !== undefined ? pt.az : Math.PI * 0.25;
          const chisel = 0.30 + 0.70 * Math.abs(Math.sin((segAng || 0) - az));
          const tiltBoost = 1.0 + (pt.t || 0) * 0.48;
          const tailTaper = total >= 6 && idx >= total - 3 ? Math.max(0.45, (total - idx) / 3.4) : 1.0;
          return 0.58 * baseW * chisel * tiltBoost * (0.68 + pt.p * 0.52) * tailTaper;
        });
        ctx.restore();
        return;
      }
      fillSmoothRibbon(ctx, pts, w, h, (pt, idx, total) => {
        const tailTaper = total >= 6 && idx >= total - 4 ? Math.max(0.32, (total - idx) / 4.2) : 1.0;
        const headTaper = total >= 5 && idx === 0 ? 0.76 : 1.0;
        return 0.5 * baseW * (0.40 + pt.p * 1.04) * tailTaper * headTaper;
      });
      ctx.restore();
      return;
    }

    // 真实纸纹石墨铅笔（2H / HB / 2B / 4B）：单次闭合丝带 + 纸纹图案填充，彻底杜绝点状串珠！
    if (stroke.tool === "pencil") {
      const g = PENCIL_GRADES[stroke.subType] ? stroke.subType : "HB";
      const cfg = PENCIL_GRADES[g];
      let pSum = 0;
      for (let i = 0; i < pts.length; i++) pSum += (pts[i][2] !== undefined ? pts[i][2] : 0.5);
      const avgP = pSum / pts.length;
      ctx.fillStyle = getGraphitePattern(ctx, stroke.color || "#334155", g);
      ctx.globalAlpha = Math.min(0.96, Math.max(0.24, cfg.alphaMul * (0.58 + avgP * 0.56)));
      fillSmoothRibbon(ctx, pts, w, h, (pt) => {
        return 0.5 * baseW * cfg.widthMul * (0.64 + pt.p * 0.52 + pt.t * cfg.tiltMul);
      });
      ctx.restore();
      return;
    }

    ctx.beginPath(); ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (let i = 1; i < pts.length - 1; i++) {
      ctx.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, ((pts[i][0] + pts[i + 1][0]) / 2) * w, ((pts[i][1] + pts[i + 1][1]) / 2) * h);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0] * w, last[1] * h); ctx.stroke(); ctx.restore();
  }

  function computeTextHighlightMatch(startPt, curPt, ocrLines) {
    const bx0 = Math.min(startPt[0], curPt[0]), by0 = Math.min(startPt[1], curPt[1]);
    const bx1 = Math.max(startPt[0], curPt[0]), by1 = Math.max(startPt[1], curPt[1]);
    const bw = bx1 - bx0, bh = by1 - by0;
    if (bw < 0.008 && bh < 0.008) return { rects: [], text: "", guideBox: [bx0, by0, bx1, by1] };

    const lines = Array.isArray(ocrLines) ? ocrLines : [];
    const padY = bh < 0.016 ? 0.004 : 0.0015;
    const sameLeftCol = startPt[0] < 0.505 && curPt[0] < 0.505;
    const sameRightCol = startPt[0] > 0.495 && curPt[0] > 0.495;

    const matched = [];
    for (const ln of lines) {
      const bb = ln.bbox;
      if (!bb || bb.length !== 4 || !(ln.text || "").trim()) continue;
      if (sameLeftCol && bb[0] > 0.50) continue;
      if (sameRightCol && bb[2] < 0.50) continue;
      const ovY = Math.min(by1 + padY, bb[3]) - Math.max(by0 - padY, bb[1]);
      const ovX = Math.min(bx1, bb[2]) - Math.max(bx0, bb[0]);
      const lh = Math.max(0.004, bb[3] - bb[1]);
      if (ovY > lh * 0.28 && ovX > 0.006) {
        matched.push(ln);
      }
    }

    if (matched.length === 1) {
      const ln = matched[0], bb = ln.bbox, fullTxt = (ln.text || "").trim();
      const lw = Math.max(0.01, bb[2] - bb[0]);
      const hx0 = Math.max(bb[0], bx0), hx1 = Math.min(bb[2], bx1);
      if (hx1 - hx0 > 0.014 && hx1 - hx0 < lw * 0.88) {
        const i0 = Math.max(0, Math.floor(((hx0 - bb[0]) / lw) * fullTxt.length));
        const i1 = Math.min(fullTxt.length, Math.ceil(((hx1 - bb[0]) / lw) * fullTxt.length));
        return { rects: [[round4(hx0), bb[1], round4(hx1), bb[3]]], text: fullTxt.slice(i0, Math.max(i0 + 1, i1)), guideBox: [bx0, by0, bx1, by1] };
      }
      return { rects: [bb], text: fullTxt, guideBox: [bx0, by0, bx1, by1] };
    }

    if (matched.length > 1) {
      return {
        rects: matched.map((m) => m.bbox),
        text: matched.map((m) => (m.text || "").trim()).join(""),
        guideBox: [bx0, by0, bx1, by1],
      };
    }

    // 纯插图页或尚未对齐文字行时，仅用柔和无边框荧光带预览（绝不画绿色虚线框）
    if (bw > 0.012 || bh > 0.008) {
      const bandY1 = Math.max(by1, by0 + 0.014);
      return {
        rects: [[round4(bx0), round4(by0), round4(Math.max(bx1, bx0 + 0.012)), round4(bandY1)]],
        text: "",
        isPreviewOnly: bw <= 0.018 && bh <= 0.012,
      };
    }
    return { rects: [], text: "", isPreviewOnly: true };
  }

  // ==================== O(1) 离屏缓存双层笔迹渲染（无论写多少字，每帧仅重绘当前 1 笔，零掉帧！） ====================
  const _committedLayerCache = new Map(); // key -> { canvas, w, h, dirty }

  function invalidateCommittedLayer(key) {
    const k = String(key);
    const ent = _committedLayerCache.get(k);
    if (ent) ent.dirty = true;
  }

  function ensureCommittedLayer(key, strokes, w, h) {
    const k = String(key);
    let ent = _committedLayerCache.get(k);
    if (!ent) {
      if (_committedLayerCache.size > 10) {
        const oldest = _committedLayerCache.keys().next().value;
        if (oldest && oldest !== "page" && oldest !== "margin") _committedLayerCache.delete(oldest);
      }
      ent = { canvas: document.createElement("canvas"), w: 0, h: 0, dirty: true };
      _committedLayerCache.set(k, ent);
    }
    if (ent.w !== w || ent.h !== h) {
      ent.canvas.width = w;
      ent.canvas.height = h;
      ent.w = w;
      ent.h = h;
      ent.dirty = true;
    }
    if (ent.dirty) {
      const cctx = ent.canvas.getContext("2d");
      cctx.clearRect(0, 0, w, h);
      for (const s of (strokes || [])) drawStrokeOnCtx(cctx, s, w, h);
      ent.dirty = false;
    }
    return ent.canvas;
  }

  function appendStrokeToCommittedLayer(key, stroke, w, h) {
    const ent = _committedLayerCache.get(String(key));
    if (!ent || ent.dirty || ent.w !== w || ent.h !== h) {
      invalidateCommittedLayer(key);
      return;
    }
    const cctx = ent.canvas.getContext("2d");
    drawStrokeOnCtx(cctx, stroke, w, h);
  }

  function redrawCanvas(kind, liveStroke = null, predictedPts = null) {
    const cv = kind === "page" ? $("inkCanvas") : $("marginInkCanvas");
    if (!cv || cv.width < 2 || cv.height < 2) return;
    const ctx = cv.getContext("2d");
    const strokes = kind === "page" ? state.pageStrokes : state.marginStrokes;
    const baseLayer = ensureCommittedLayer(kind, strokes, cv.width, cv.height);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(baseLayer, 0, 0);
    if (liveStroke) {
      if (predictedPts && predictedPts.length && liveStroke.pts && liveStroke.tool !== "arrow" && liveStroke.tool !== "hl_text") {
        drawStrokeOnCtx(ctx, { ...liveStroke, pts: liveStroke.pts.concat(predictedPts) }, cv.width, cv.height);
      } else {
        drawStrokeOnCtx(ctx, liveStroke, cv.width, cv.height);
      }
    }
  }

  function distPtToSeg(px, py, ax, ay, bx, by) {
    const abx = bx - ax, aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq < 1e-10) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
  }

  function eraseOnStrokeArray(strokes, nx, ny, radius = getEffectiveEraserRadius()) {
    const mode = state.eraserMode || "partial";
    let changed = false;
    const nextList = [];

    for (const s of (strokes || [])) {
      if (s.tool === "hl_text" && Array.isArray(s.rects)) {
        if (mode === "whole") {
          const hit = s.rects.some((r) => nx >= r[0] - radius && nx <= r[2] + radius && ny >= r[1] - radius && ny <= r[3] + radius);
          if (hit) { changed = true; continue; }
          nextList.push(s);
          continue;
        }
        // 局部精准擦：对命中的荧光矩形水平裁切掉橡皮覆盖段
        const newRects = [];
        let rectChanged = false;
        for (const r of s.rects) {
          if (ny >= r[1] - radius && ny <= r[3] + radius && nx >= r[0] - radius && nx <= r[2] + radius) {
            rectChanged = true;
            const cutL = nx - radius, cutR = nx + radius;
            if (cutL - r[0] > 0.008) newRects.push([r[0], r[1], round4(Math.min(r[2], cutL)), r[3]]);
            if (r[2] - cutR > 0.008) newRects.push([round4(Math.max(r[0], cutR)), r[1], r[2], r[3]]);
          } else {
            newRects.push(r);
          }
        }
        if (rectChanged) {
          changed = true;
          if (newRects.length) nextList.push({ ...s, rects: newRects });
        } else {
          nextList.push(s);
        }
        continue;
      }

      const pts = s.pts || [];
      if (!pts.length) continue;

      if (s.tool === "arrow" && pts.length >= 2) {
        const d = distPtToSeg(nx, ny, pts[0][0], pts[0][1], pts[pts.length - 1][0], pts[pts.length - 1][1]);
        if (d <= radius) { changed = true; continue; }
        nextList.push(s);
        continue;
      }

      // 判断整条笔画是否与橡皮相交
      let hitsStroke = false;
      if (pts.length === 1) {
        hitsStroke = Math.hypot(pts[0][0] - nx, pts[0][1] - ny) <= radius;
      } else {
        for (let i = 0; i < pts.length - 1; i++) {
          if (distPtToSeg(nx, ny, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <= radius) {
            hitsStroke = true;
            break;
          }
        }
      }
      if (!hitsStroke) {
        nextList.push(s);
        continue;
      }

      changed = true;
      if (mode === "whole" || pts.length === 1) {
        continue;
      }

      // 局部精准擦：对长线段做插值加密，精确切掉橡皮圆内的点，将剩余部分拆成独立连续笔段
      const step = Math.max(0.004, radius * 0.42);
      const dense = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (segLen > step) {
          const steps = Math.min(40, Math.ceil(segLen / step));
          for (let k = 1; k < steps; k++) {
            const f = k / steps;
            dense.push([
              round4(a[0] + (b[0] - a[0]) * f),
              round4(a[1] + (b[1] - a[1]) * f),
              round4((a[2] ?? 0.5) + ((b[2] ?? 0.5) - (a[2] ?? 0.5)) * f),
              round4((a[3] ?? 0) + ((b[3] ?? 0) - (a[3] ?? 0)) * f),
              round4((a[4] ?? Math.PI * 0.25) + ((b[4] ?? Math.PI * 0.25) - (a[4] ?? Math.PI * 0.25)) * f),
            ]);
          }
        }
        dense.push(b);
      }

      let curSeg = [];
      for (const p of dense) {
        if (Math.hypot(p[0] - nx, p[1] - ny) <= radius) {
          if (curSeg.length >= 2) nextList.push({ ...s, pts: curSeg });
          curSeg = [];
        } else {
          curSeg.push(p);
        }
      }
      if (curSeg.length >= 2) nextList.push({ ...s, pts: curSeg });
    }

    return { changed, strokes: nextList };
  }

  function eraseAtPoint(kind, nx, ny, pushUndoNow = true) {
    const list = kind === "page" ? state.pageStrokes : state.marginStrokes;
    const res = eraseOnStrokeArray(list, nx, ny, getEffectiveEraserRadius());
    if (res.changed) {
      if (pushUndoNow) pushInkUndoSnapshot();
      if (kind === "page") state.pageStrokes = res.strokes; else state.marginStrokes = res.strokes;
      invalidateCommittedLayer(kind);
      redrawCanvas(kind); scheduleInkSave();
      return true;
    }
    return false;
  }

  function bindInkCanvasEvents(kind) {
    const cv = kind === "page" ? $("inkCanvas") : $("marginInkCanvas");
    const hoverCv = kind === "page" ? $("penHoverCanvas") : $("marginHoverCanvas");
    if (!cv) return;
    let activeId = null, curStroke = null, holdTimer = null;
    let startNorm = null, latchedWithoutBitmask = false, erasedInDrag = false;
    let cachedRect = null, lastSmoothedPressure = 0.5;
    let lastCanceledStroke = null; // { stroke, ts, x, y } 用于 pointercancel 后 140ms 内无痕续接，彻底消灭断笔！

    // 禁用画布右键菜单，防止手写笔侧键 (button=2) 弹出浏览器菜单
    cv.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    // iPadOS WebKit 防写字晃页与掌侧防误触核心
    const guardStylusOrLockTouch = (e) => {
      const touches = Array.from(e.touches || []).concat(Array.from(e.changedTouches || []));
      const hasStylus = touches.some((t) => t && t.touchType === "stylus");
      if (hasStylus) {
        state._lastStylusTs = Date.now();
        state._lastPenHoverTs = Date.now();
        state._abortActiveTouchGesture = true;
        activatePenProximityShield();
        if (!state.pencilBarOpen && kind === "page") togglePencilBar(true, { skipLayout: true });
        e.preventDefault();
        return;
      }
      if ((e.touches || []).length === 1 && (isPenProximityShieldActive() || Array.from(e.touches || []).some((t) => palmRejectedTouchIds.has(t.identifier) || isPalmContactTouch(t)))) {
        e.preventDefault();
      }
    };
    cv.addEventListener("touchstart", guardStylusOrLockTouch, { passive: false });
    cv.addEventListener("touchmove", guardStylusOrLockTouch, { passive: false });

    const shouldAccept = (e) => {
      if (state.cropMode) return false;
      if (e.pointerType === "pen") return true;
      if (e.pointerType === "mouse") return (e.button === 0 || e.button === 2 || e.button === 5) && (state.pencilBarOpen || state.allowTouchDraw);
      if (e.pointerType === "touch") return !isTouchDevice() && state.allowTouchDraw && state.pencilBarOpen;
      return false;
    };
    const getNorm = (ev, useCachedRect = false) => {
      const r = (useCachedRect && cachedRect && cachedRect.width > 10) ? cachedRect : cv.getBoundingClientRect();
      const pose = extractPenPose(ev);
      const rawP = ev.pressure && ev.pressure > 0 ? ev.pressure : 0.5;
      lastSmoothedPressure = useCachedRect ? (0.38 * lastSmoothedPressure + 0.62 * rawP) : rawP;
      return [
        round5(Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)))),
        round5(Math.max(0, Math.min(1, (ev.clientY - r.top) / Math.max(1, r.height)))),
        round4(lastSmoothedPressure),
        round4(pose.tiltMag),
        round4(pose.nibRad),
      ];
    };

    // W3C 手写笔侧键/橡皮键实时检测：bit 2 = 侧键(Barrel), bit 32 = 橡皮键(Eraser), bit 4 = 笔身第二侧键
    const detectBarrelMaskHeld = (ev) => {
      if (!state.penBtnEraserEnabled) return false;
      if (ev.pointerType === "pen") return (ev.buttons & 38) !== 0; // 2 | 4 | 32
      if (ev.pointerType === "mouse" && state.pencilBarOpen) return (ev.buttons & 34) !== 0; // 2 | 32
      return false;
    };
    const detectBarrelDownEvent = (ev) => {
      if (!state.penBtnEraserEnabled) return false;
      if (ev.pointerType === "pen") return detectBarrelMaskHeld(ev) || ev.button === 2 || ev.button === 5 || ev.button === 1;
      if (ev.pointerType === "mouse" && state.pencilBarOpen) return detectBarrelMaskHeld(ev) || ev.button === 2 || ev.button === 5;
      return false;
    };

    const startNewStrokeAt = (pt) => {
      if (state.inkTool === "hl_text" && kind === "page") {
        curStroke = { tool: "hl_text", color: state.hlHexColor || "#eab308", rects: [], text: "" };
        startNorm = pt;
        return;
      }
      const effTool = state.inkTool === "hl_text" ? "hl_free" : state.inkTool;
      const subType = effTool === "pen" ? state.penStyle : (effTool === "pencil" ? state.pencilGrade : undefined);
      // 若 140ms 内刚被系统 pointercancel 意外截断且落点紧邻，自动无痕续接原笔画！
      if (
        lastCanceledStroke &&
        (performance.now() - lastCanceledStroke.ts) <= 140 &&
        lastCanceledStroke.stroke.tool === effTool &&
        Math.hypot(pt[0] - lastCanceledStroke.x, pt[1] - lastCanceledStroke.y) <= 0.045
      ) {
        const list = kind === "page" ? state.pageStrokes : state.marginStrokes;
        const idx = list.lastIndexOf(lastCanceledStroke.stroke);
        if (idx !== -1) {
          list.splice(idx, 1);
          invalidateCommittedLayer(kind);
        }
        curStroke = lastCanceledStroke.stroke;
        curStroke.pts.push(pt);
        lastCanceledStroke = null;
        redrawCanvas(kind, curStroke);
        return;
      }
      lastCanceledStroke = null;
      curStroke = { tool: effTool, subType, color: state.inkColor, width: getEffectiveInkWidth(), pts: [pt] };
      redrawCanvas(kind, curStroke);
    };

    const beginPointerStroke = (e) => {
      clearHoverNibPreview(hoverCv);
      hideTextHlActionBar();
      if (e.pointerType === "pen") {
        activatePenProximityShield();
        if (!state.pencilBarOpen && kind === "page") togglePencilBar(true, { skipLayout: true });
      }
      activeId = e.pointerId;
      erasedInDrag = false;
      cachedRect = cv.getBoundingClientRect();
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}

      const btnDown = detectBarrelDownEvent(e);
      latchedWithoutBitmask = btnDown && !detectBarrelMaskHeld(e);
      setHoldFlag("barrelBtnHeld", btnDown, e.clientX, e.clientY);
      if (e.pointerType === "pen" || btnDown) {
        reportPenSignal(`pointerdown: type=${e.pointerType} button=${e.button} buttons=${e.buttons} → ${btnDown ? "橡皮擦(按住)" : getActiveToolDisplayName(state.inkTool)}`);
      }

      const pt = getNorm(e, false);
      startNorm = pt;
      if (state.nativeSqueezeHeld) state._drewDuringSqueeze = true;
      if (state.inkTool === "eraser") {
        if (eraseAtPoint(kind, pt[0], pt[1], !erasedInDrag)) erasedInDrag = true;
        return;
      }
      startNewStrokeAt(pt);
    };

    cv.addEventListener("pointerdown", (e) => {
      clearHoverNibPreview(hoverCv);
      // 仅当真正打开了调色板/笔尖等 popover 浮层时，点旁边关闭浮层（Mini小目录与高亮条绝不阻挡 Apple Pencil 落笔！）
      if (hasBlockingPopover() || (e.pointerType !== "pen" && Date.now() - (state._uiDismissedAt || 0) < 220)) {
        e.preventDefault();
        e.stopPropagation();
        if (hasBlockingPopover()) {
          closePopovers();
          state._uiDismissedAt = Date.now();
        }
        activeId = null;
        curStroke = null;
        return;
      }
      if (!shouldAccept(e)) return;
      e.preventDefault(); e.stopPropagation();
      beginPointerStroke(e);
    });

    cv.addEventListener("pointermove", (e) => {
      // 悬停状态检测 + WebKit 吞掉 pointerdown/意外 pointercancel 后的压屏自动续笔恢复！
      if (activeId !== e.pointerId) {
        if (e.pointerType === "pen") {
          activatePenProximityShield();
          const isPressedPen = activeId === null && (((e.buttons & 1) !== 0) || (typeof e.pressure === "number" && e.pressure > 0.035));
          if (isPressedPen && !hasBlockingPopover() && shouldAccept(e)) {
            e.preventDefault();
            e.stopPropagation();
            beginPointerStroke(e);
            return;
          }
          const hoverBtn = detectBarrelMaskHeld(e);
          setHoldFlag("barrelBtnHeld", hoverBtn, e.clientX, e.clientY);
          if (hoverBtn || state.barrelBtnHeld) {
            reportPenSignal(`hover: type=pen buttons=${e.buttons} → ${hoverBtn ? "按住笔键(橡皮)" : "松手回笔"}`);
          }
          if (activeId === null) drawHoverNibPreview(hoverCv, e);
        } else if (e.pointerType === "mouse" && state.pencilBarOpen && e.buttons === 0 && activeId === null) {
          drawHoverNibPreview(hoverCv, e);
        }
        return;
      }

      e.preventDefault();
      const events = getCoalescedPointerSamples(e);
      const liveBtnHeld = latchedWithoutBitmask || detectBarrelMaskHeld(e);
      setHoldFlag("barrelBtnHeld", liveBtnHeld, e.clientX, e.clientY);

      if (state.inkTool === "eraser") {
        if (curStroke) {
          clearTimeout(holdTimer);
          if (curStroke.pts && curStroke.pts.length >= 3) {
            pushInkUndoSnapshot();
            if (kind === "page") state.pageStrokes.push(curStroke); else state.marginStrokes.push(curStroke);
            appendStrokeToCommittedLayer(kind, curStroke, cv.width, cv.height);
            scheduleInkSave();
          }
          curStroke = null;
          redrawCanvas(kind);
        }
        for (const ev of events) {
          const pt = getNorm(ev, true);
          if (eraseAtPoint(kind, pt[0], pt[1], !erasedInDrag)) erasedInDrag = true;
        }
        drawHoverNibPreview(hoverCv, e);
        return;
      }

      if (!curStroke) {
        const pt = getNorm(e, true);
        startNewStrokeAt(pt);
        if (!curStroke) return;
      }

      if (state.inkTool === "hl_text" && kind === "page") {
        if (!startNorm) startNorm = getNorm(e, true);
        const pt = getNorm(e, true);
        const match = computeTextHighlightMatch(startNorm, pt, state.currentPageOcrLines);
        curStroke.rects = match.rects;
        curStroke.text = match.text;
        curStroke.isPreviewOnly = Boolean(match.isPreviewOnly);
        redrawCanvas(kind, curStroke);
        return;
      }

      for (const ev of events) {
        const pt = getNorm(ev, true);
        if (curStroke.tool === "arrow") curStroke.pts = [curStroke.pts[0], pt];
        else {
          const prev = curStroke.pts[curStroke.pts.length - 1];
          // 亚像素级精细采样（0.00032 ≈ 0.55px），完整保留小楷汉字的撇捺点钩，不再吞点！
          if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) >= 0.00032) curStroke.pts.push(pt);
        }
      }
      const predPts = e.pointerType === "pen" ? getPredictedPointerPoints(e, (pe) => getNorm(pe, true)) : null;
      redrawCanvas(kind, curStroke, predPts);
      if ((curStroke.tool === "hl_free" || curStroke.tool === "highlighter") && curStroke.pts.length >= 4) {
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          if (!curStroke || curStroke.pts.length < 4) return;
          const f = curStroke.pts[0], l = curStroke.pts[curStroke.pts.length - 1];
          if (Math.hypot(l[0] - f[0], l[1] - f[1]) > 0.04) {
            curStroke.pts = [f, l]; redrawCanvas(kind, curStroke);
            showToast("已自动拉直荧光标线", 1100);
          }
        }, 420);
      }
    });

    const finish = (e) => {
      if (activeId !== e.pointerId) return;
      clearTimeout(holdTimer); activeId = null;
      latchedWithoutBitmask = false;
      erasedInDrag = false;
      clearHoverNibPreview(hoverCv);
      try { cv.releasePointerCapture(e.pointerId); } catch (_) {}
      setHoldFlag("barrelBtnHeld", detectBarrelMaskHeld(e), e.clientX, e.clientY);
      if (e.pointerType === "pen") {
        reportPenSignal(`${e.type}: type=pen button=${e.button} buttons=${e.buttons} → ${getActiveToolDisplayName(state.inkTool)}`);
      }
      if (!curStroke) { cachedRect = null; return; }

      // 关键修复：pointerup 时补录最后一帧抬笔坐标，彻底杜绝快笔顿点/撇尾缺失！
      if (e.type === "pointerup" && curStroke.tool !== "hl_text" && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        const endPt = getNorm(e, true);
        if (curStroke.tool === "arrow") {
          curStroke.pts = [curStroke.pts[0], endPt];
        } else {
          const prev = curStroke.pts[curStroke.pts.length - 1];
          if (!prev || Math.hypot(endPt[0] - prev[0], endPt[1] - prev[1]) >= 0.00012) {
            curStroke.pts.push(endPt);
          }
        }
      }
      cachedRect = null;

      if (curStroke.tool === "hl_text") {
        const committed = curStroke;
        curStroke = null;
        if (committed.rects && committed.rects.length && !committed.isPreviewOnly) {
          delete committed.isPreviewOnly;
          pushInkUndoSnapshot();
          state.pageStrokes.push(committed);
          appendStrokeToCommittedLayer(kind, committed, cv.width, cv.height);
          redrawCanvas(kind);
          scheduleInkSave();
          if (committed.text) {
            const topY = Math.min(...committed.rects.map((r) => r[1]));
            showTextHlActionBar(committed.text, topY);
          }
        } else {
          redrawCanvas(kind);
        }
        return;
      }
      if (curStroke.pts && curStroke.pts.length <= 2 && Date.now() - (state._lastToolbarTouchAt || 0) < 140) {
        curStroke = null; redrawCanvas(kind); return;
      }
      const committed = curStroke;
      curStroke = null;
      pushInkUndoSnapshot();
      if (kind === "page") state.pageStrokes.push(committed); else state.marginStrokes.push(committed);
      appendStrokeToCommittedLayer(kind, committed, cv.width, cv.height);
      if (e.type === "pointercancel" && e.pointerType === "pen" && committed.pts && committed.pts.length) {
        const lp = committed.pts[committed.pts.length - 1];
        lastCanceledStroke = { stroke: committed, ts: performance.now(), x: lp[0], y: lp[1] };
      } else {
        lastCanceledStroke = null;
      }
      redrawCanvas(kind); scheduleInkSave();
    };
    cv.addEventListener("pointerup", finish);
    cv.addEventListener("pointercancel", finish);
    cv.addEventListener("pointerleave", (e) => {
      clearHoverNibPreview(hoverCv);
      if (activeId === null && e.pointerType === "pen" && !detectBarrelMaskHeld(e)) {
        setHoldFlag("barrelBtnHeld", false);
      }
    });
  }

  function exportAnnotatedPng() {
    const img = $("pageImg");
    if (!img || !img.naturalWidth) return showToast("页面尚未加载完成");
    const out = document.createElement("canvas");
    out.width = img.naturalWidth; out.height = img.naturalHeight;
    const ctx = out.getContext("2d");
    ctx.drawImage(img, 0, 0, out.width, out.height);
    for (const s of state.pageStrokes) drawStrokeOnCtx(ctx, s, out.width, out.height);
    downloadDataUrlOrWeb(`AO_P${state.bookPage || state.pdfPage}_手写批注.png`, out.toDataURL("image/png"));
    showToast("已导出带手写批注的高清 PNG");
  }

  // ==================== 导航足迹 & 页面加载（原书页码优先） ====================
  function pushNavHistory() {
    const top = state.navHistory[state.navHistory.length - 1];
    if (top && top.pdfPage === state.pdfPage && top.bookId === state.bookId) return;
    state.navHistory.push({ bookId: state.bookId, pdfPage: state.pdfPage, bookPage: state.bookPage, label: state.bookPage ? `P.${state.bookPage}` : `PDF ${state.pdfPage}` });
    if (state.navHistory.length > 25) state.navHistory.shift();
    updateNavBackBtn();
  }

  function updateNavBackBtn() {
    const btn = $("navBackBtn");
    if (!state.navHistory.length) return btn.classList.add("hidden");
    $("navBackLabel").textContent = `返回 ${state.navHistory[state.navHistory.length - 1].label}`;
    btn.classList.remove("hidden");
  }

  function navBack() {
    if (!state.navHistory.length) return;
    const prev = state.navHistory.pop();
    updateNavBackBtn();
    switchMode("reader");
    if (prev.bookId !== state.bookId) selectBook(prev.bookId, prev.pdfPage);
    else loadPage(prev.pdfPage, [], false);
  }

  function syncBottomPageInputs(pdfPage, bookPage) {
    $("pageSlider").value = String(pdfPage);
    const maxBook = state.totalPages - state.pageOffset;
    if (state.pageOffset > 0 && bookPage && bookPage >= 1) {
      $("pagePrefixLabel").textContent = "原书 P.";
      $("pageJumpInput").value = String(bookPage);
      $("pageTotalLabel").textContent = `/ ${maxBook}`;
    } else if (state.pageOffset > 0) {
      $("pagePrefixLabel").textContent = "扉页 PDF ";
      $("pageJumpInput").value = String(pdfPage);
      $("pageTotalLabel").textContent = `/ ${state.totalPages}`;
    } else {
      $("pagePrefixLabel").textContent = "第 ";
      $("pageJumpInput").value = String(pdfPage);
      $("pageTotalLabel").textContent = `/ ${state.totalPages} 页`;
    }
    if ($("immersivePageBadge")) $("immersivePageBadge").textContent = formatPageLabel(pdfPage, bookPage);
  }

  let pageAnimTimer = null;
  function playPageTurnAnim(dir, leafImgSrc = null) {
    if (!state.pageTurnAnim || state.viewMode === "text" || (dir !== "next" && dir !== "prev")) return;
    const ghost = $("bookTurnGhost");
    const ghostImg = $("bookTurnGhostImg");
    const shadow = $("bookTurnUnderShadow");
    if (!ghost || !ghostImg || !shadow || !leafImgSrc) return;
    clearTimeout(pageAnimTimer);
    ghost.classList.remove("anim-next", "anim-prev", "hidden");
    shadow.classList.remove("anim-next", "anim-prev", "hidden");
    ghostImg.src = leafImgSrc;
    void ghost.offsetWidth;
    const cls = dir === "prev" ? "anim-prev" : "anim-next";
    ghost.classList.add(cls);
    shadow.classList.add(cls);
    pageAnimTimer = setTimeout(() => {
      ghost.classList.remove("anim-next", "anim-prev");
      ghost.classList.add("hidden");
      shadow.classList.remove("anim-next", "anim-prev");
      shadow.classList.add("hidden");
    }, 440);
  }

  function turnPage(delta) {
    const target = state.pdfPage + delta;
    if (target < 1 || target > state.totalPages) return;
    return loadPage(target, [], false, null, delta > 0 ? "next" : "prev");
  }

  // ==================== v6.6.0 / v6.7.0 无缝上下滚动 vs 单页锁死查看模式 ====================
  function getSeamlessPageWidthPx() {
    const scroll = $("readerScroll");
    if (!scroll) return 760;
    const padX = state.immersive ? 12 : 16;
    const availW = Math.max(260, scroll.clientWidth - padX);
    const baseW = Math.min(1100, availW);
    return isZoomLocked100() ? Math.round(baseW) : Math.max(200, Math.round(baseW * state.zoom));
  }

  function updateSeamlessPageWidths() {
    const col = $("seamlessPagesCol");
    if (!col || state.pageFlowMode !== "seamless") return;
    const wPx = getSeamlessPageWidthPx();
    const estH = Math.round(wPx / 0.725);
    col.querySelectorAll(".seamless-page-slot").forEach((slot) => {
      slot.style.width = `${wPx}px`;
      if (!slot.dataset.loaded) slot.style.minHeight = `${estH}px`;
      const p = parseInt(slot.dataset.pdfPage || "0", 10);
      if (p && slot.dataset.loaded) {
        requestAnimationFrame(() => resizeSeamlessSlotCanvas(slot, p));
      }
    });
  }

  function resizeSeamlessSlotCanvas(slot, pdfPage) {
    const cv = slot.querySelector(".ink-canvas");
    const hoverCv = slot.querySelector(".pen-hover-canvas");
    if (!cv) return;
    const w = slot.clientWidth, h = slot.clientHeight;
    if (w < 10 || h < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (state._penDownActive && cv.width > 0 && Math.abs(cv.width - pw) <= 4 && Math.abs(cv.height - ph) <= 4) {
      return;
    }
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw; cv.height = ph;
      invalidateCommittedLayer(`s_${pdfPage}`);
    }
    if (hoverCv && (hoverCv.width !== pw || hoverCv.height !== ph)) { hoverCv.width = pw; hoverCv.height = ph; }
    redrawSeamlessSlot(pdfPage);
  }

  function redrawSeamlessSlot(pdfPage, liveStroke = null, predictedPts = null) {
    const slot = document.querySelector(`.seamless-page-slot[data-pdf-page="${pdfPage}"]`);
    if (!slot) return;
    const cv = slot.querySelector(".ink-canvas");
    if (!cv || cv.width < 2 || cv.height < 2) return;
    const ctx = cv.getContext("2d");
    const entry = state.seamlessInkCache.get(pdfPage);
    const list = entry && Array.isArray(entry.strokes) ? entry.strokes : [];
    const baseLayer = ensureCommittedLayer(`s_${pdfPage}`, list, cv.width, cv.height);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(baseLayer, 0, 0);
    if (liveStroke) {
      if (predictedPts && predictedPts.length && liveStroke.pts && liveStroke.tool !== "arrow" && liveStroke.tool !== "hl_text") {
        drawStrokeOnCtx(ctx, { ...liveStroke, pts: liveStroke.pts.concat(predictedPts) }, cv.width, cv.height);
      } else {
        drawStrokeOnCtx(ctx, liveStroke, cv.width, cv.height);
      }
    }
  }

  const _seamlessSaveTimers = new Map();
  function scheduleSeamlessInkSave(pdfPage, immediate = false) {
    const entry = state.seamlessInkCache.get(pdfPage);
    if (!entry) return;
    entry.dirty = true;
    updateInkSaveBadge("保存中...");
    const doSave = () => {
      if (!immediate && state._penDownActive) {
        _seamlessSaveTimers.set(pdfPage, setTimeout(doSave, 900));
        return;
      }
      if (!entry.dirty && !immediate) return;
      entry.dirty = false;
      const estBook = state.pageOffset > 0 && pdfPage > state.pageOffset ? pdfPage - state.pageOffset : null;
      const jsonStr = JSON.stringify({
        book_id: state.bookId,
        pdf_page: pdfPage,
        book_page: estBook,
        section_title: state.currentSectionTitle,
        strokes: entry.strokes || [],
        margin_strokes: entry.margin_strokes || [],
        margin_note: entry.margin_note || "",
        margin_open: state.marginOpen,
      });
      fetch("/api/ink", { method: "POST", headers: { "Content-Type": "application/json" }, body: jsonStr })
        .then((r) => { if (r.ok) updateInkSaveBadge("已本地保存"); })
        .catch(() => updateInkSaveBadge("重试中"));
    };
    clearTimeout(_seamlessSaveTimers.get(pdfPage));
    if (immediate) doSave();
    else _seamlessSaveTimers.set(pdfPage, setTimeout(doSave, 1100));
  }

  function bindSeamlessSlotInk(slot, pdfPage, cv, hoverCv) {
    let activeId = null, curStroke = null, holdTimer = null, latchedWithoutBitmask = false;
    let cachedRect = null, lastSmoothedPressure = 0.5, lastCanceledStroke = null;
    const layerKey = `s_${pdfPage}`;

    cv.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); });
    const guardStylus = (e) => {
      const touches = Array.from(e.touches || []).concat(Array.from(e.changedTouches || []));
      if (touches.some((t) => t && t.touchType === "stylus")) {
        state._lastStylusTs = Date.now();
        state._lastPenHoverTs = Date.now();
        state._abortActiveTouchGesture = true;
        activatePenProximityShield();
        if (!state.pencilBarOpen) togglePencilBar(true, { skipLayout: true });
        e.preventDefault();
        return;
      }
      if ((e.touches || []).length === 1 && (isPenProximityShieldActive() || Array.from(e.touches || []).some((t) => palmRejectedTouchIds.has(t.identifier) || isPalmContactTouch(t)))) {
        e.preventDefault();
      }
    };
    cv.addEventListener("touchstart", guardStylus, { passive: false });
    cv.addEventListener("touchmove", guardStylus, { passive: false });

    const shouldAccept = (e) => {
      if (e.pointerType === "pen") return true;
      if (e.pointerType === "mouse") return (e.button === 0 || e.button === 2 || e.button === 5) && state.pencilBarOpen;
      return false;
    };
    const getNorm = (ev, useCachedRect = false) => {
      const r = (useCachedRect && cachedRect && cachedRect.width > 10) ? cachedRect : cv.getBoundingClientRect();
      const pose = extractPenPose(ev);
      const rawP = ev.pressure && ev.pressure > 0 ? ev.pressure : 0.5;
      lastSmoothedPressure = useCachedRect ? (0.38 * lastSmoothedPressure + 0.62 * rawP) : rawP;
      return [
        round5(Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)))),
        round5(Math.max(0, Math.min(1, (ev.clientY - r.top) / Math.max(1, r.height)))),
        round4(lastSmoothedPressure),
        round4(pose.tiltMag),
        round4(pose.nibRad),
      ];
    };
    const detectBarrelMaskHeld = (ev) => state.penBtnEraserEnabled && (ev.pointerType === "pen" ? (ev.buttons & 38) !== 0 : (ev.pointerType === "mouse" && state.pencilBarOpen && (ev.buttons & 34) !== 0));
    const detectBarrelDown = (ev) => state.penBtnEraserEnabled && (detectBarrelMaskHeld(ev) || ev.button === 2 || ev.button === 5);

    const ensureEntry = () => {
      if (!state.seamlessInkCache.has(pdfPage)) state.seamlessInkCache.set(pdfPage, { strokes: [], margin_strokes: [], margin_note: "", loaded: true, dirty: false });
      return state.seamlessInkCache.get(pdfPage);
    };

    const beginSeamlessStroke = (e) => {
      clearHoverNibPreview(hoverCv);
      if (e.pointerType === "pen") {
        activatePenProximityShield();
        if (!state.pencilBarOpen) togglePencilBar(true, { skipLayout: true });
      }
      activeId = e.pointerId;
      cachedRect = cv.getBoundingClientRect();
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      const btnDown = detectBarrelDown(e);
      latchedWithoutBitmask = btnDown && !detectBarrelMaskHeld(e);
      setHoldFlag("barrelBtnHeld", btnDown, e.clientX, e.clientY);
      const pt = getNorm(e, false);
      const entry = ensureEntry();
      if (state.inkTool === "eraser") {
        const res = eraseOnStrokeArray(entry.strokes, pt[0], pt[1], getEffectiveEraserRadius());
        if (res.changed) { entry.strokes = res.strokes; invalidateCommittedLayer(layerKey); redrawSeamlessSlot(pdfPage); scheduleSeamlessInkSave(pdfPage); }
        return;
      }
      const effTool = state.inkTool === "hl_text" ? "hl_free" : state.inkTool;
      const subType = effTool === "pen" ? state.penStyle : (effTool === "pencil" ? state.pencilGrade : undefined);
      if (
        lastCanceledStroke &&
        (performance.now() - lastCanceledStroke.ts) <= 140 &&
        lastCanceledStroke.stroke.tool === effTool &&
        Math.hypot(pt[0] - lastCanceledStroke.x, pt[1] - lastCanceledStroke.y) <= 0.045
      ) {
        const idx = entry.strokes.lastIndexOf(lastCanceledStroke.stroke);
        if (idx !== -1) { entry.strokes.splice(idx, 1); invalidateCommittedLayer(layerKey); }
        curStroke = lastCanceledStroke.stroke;
        curStroke.pts.push(pt);
        lastCanceledStroke = null;
      } else {
        lastCanceledStroke = null;
        curStroke = { tool: effTool, subType, color: state.inkColor, width: getEffectiveInkWidth(), pts: [pt] };
      }
      redrawSeamlessSlot(pdfPage, curStroke);
    };

    cv.addEventListener("pointerdown", (e) => {
      clearHoverNibPreview(hoverCv);
      if (hasBlockingPopover() || (e.pointerType !== "pen" && Date.now() - (state._uiDismissedAt || 0) < 220)) {
        e.preventDefault(); e.stopPropagation();
        if (hasBlockingPopover()) { closePopovers(); state._uiDismissedAt = Date.now(); }
        return;
      }
      if (!shouldAccept(e)) return;
      e.preventDefault(); e.stopPropagation();
      beginSeamlessStroke(e);
    });

    cv.addEventListener("pointermove", (e) => {
      if (activeId !== e.pointerId) {
        if (e.pointerType === "pen") {
          activatePenProximityShield();
          const isPressedPen = activeId === null && (((e.buttons & 1) !== 0) || (typeof e.pressure === "number" && e.pressure > 0.035));
          if (isPressedPen && !hasBlockingPopover() && shouldAccept(e)) {
            e.preventDefault(); e.stopPropagation();
            beginSeamlessStroke(e);
            return;
          }
          if (activeId === null) drawHoverNibPreview(hoverCv, e);
        } else if (e.pointerType === "mouse" && state.pencilBarOpen && e.buttons === 0 && activeId === null) {
          drawHoverNibPreview(hoverCv, e);
        }
        return;
      }
      e.preventDefault();
      const events = getCoalescedPointerSamples(e);
      setHoldFlag("barrelBtnHeld", latchedWithoutBitmask || detectBarrelMaskHeld(e), e.clientX, e.clientY);
      const entry = ensureEntry();
      if (state.inkTool === "eraser") {
        curStroke = null;
        let anyChanged = false;
        for (const ev of events) {
          const pt = getNorm(ev, true);
          const res = eraseOnStrokeArray(entry.strokes, pt[0], pt[1], getEffectiveEraserRadius());
          if (res.changed) { entry.strokes = res.strokes; anyChanged = true; }
        }
        if (anyChanged) { invalidateCommittedLayer(layerKey); redrawSeamlessSlot(pdfPage); scheduleSeamlessInkSave(pdfPage); }
        drawHoverNibPreview(hoverCv, e);
        return;
      }
      if (!curStroke) {
        const pt = getNorm(e, true);
        const effTool = state.inkTool === "hl_text" ? "hl_free" : state.inkTool;
        const subType = effTool === "pen" ? state.penStyle : (effTool === "pencil" ? state.pencilGrade : undefined);
        curStroke = { tool: effTool, subType, color: state.inkColor, width: getEffectiveInkWidth(), pts: [pt] };
      }
      for (const ev of events) {
        const pt = getNorm(ev, true);
        if (curStroke.tool === "arrow") curStroke.pts = [curStroke.pts[0], pt];
        else {
          const prev = curStroke.pts[curStroke.pts.length - 1];
          if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) >= 0.00032) curStroke.pts.push(pt);
        }
      }
      const predPts = e.pointerType === "pen" ? getPredictedPointerPoints(e, (pe) => getNorm(pe, true)) : null;
      redrawSeamlessSlot(pdfPage, curStroke, predPts);
      if ((curStroke.tool === "hl_free" || curStroke.tool === "highlighter") && curStroke.pts.length >= 4) {
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          if (!curStroke || curStroke.pts.length < 4) return;
          const f = curStroke.pts[0], l = curStroke.pts[curStroke.pts.length - 1];
          if (Math.hypot(l[0] - f[0], l[1] - f[1]) > 0.04) { curStroke.pts = [f, l]; redrawSeamlessSlot(pdfPage, curStroke); }
        }, 420);
      }
    });

    const finish = (e) => {
      if (activeId !== e.pointerId) return;
      clearTimeout(holdTimer); activeId = null; latchedWithoutBitmask = false;
      clearHoverNibPreview(hoverCv);
      try { cv.releasePointerCapture(e.pointerId); } catch (_) {}
      setHoldFlag("barrelBtnHeld", detectBarrelMaskHeld(e), e.clientX, e.clientY);
      if (!curStroke) { cachedRect = null; return; }
      if (e.type === "pointerup" && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        const endPt = getNorm(e, true);
        if (curStroke.tool === "arrow") curStroke.pts = [curStroke.pts[0], endPt];
        else {
          const prev = curStroke.pts[curStroke.pts.length - 1];
          if (!prev || Math.hypot(endPt[0] - prev[0], endPt[1] - prev[1]) >= 0.00012) curStroke.pts.push(endPt);
        }
      }
      cachedRect = null;
      const entry = ensureEntry();
      const committed = curStroke;
      curStroke = null;
      entry.strokes.push(committed);
      appendStrokeToCommittedLayer(layerKey, committed, cv.width, cv.height);
      if (e.type === "pointercancel" && e.pointerType === "pen" && committed.pts && committed.pts.length) {
        const lp = committed.pts[committed.pts.length - 1];
        lastCanceledStroke = { stroke: committed, ts: performance.now(), x: lp[0], y: lp[1] };
      } else {
        lastCanceledStroke = null;
      }
      redrawSeamlessSlot(pdfPage);
      scheduleSeamlessInkSave(pdfPage);
    };
    cv.addEventListener("pointerup", finish);
    cv.addEventListener("pointercancel", finish);
    cv.addEventListener("pointerleave", () => clearHoverNibPreview(hoverCv));
  }

  function hydrateSeamlessSlot(slot, pdfPage) {
    if (slot.dataset.loaded === "1") return;
    slot.dataset.loaded = "1";
    const img = document.createElement("img");
    img.alt = `第 ${pdfPage} 页`;
    img.draggable = false;
    img.src = pageImageUrl(state.bookId, pdfPage, quantizedDpi());

    const inkCv = document.createElement("canvas");
    inkCv.className = "ink-canvas";
    const hoverCv = document.createElement("canvas");
    hoverCv.className = "pen-hover-canvas";

    const tag = document.createElement("span");
    tag.className = "seamless-page-num-tag";
    tag.textContent = formatPageLabel(pdfPage);

    slot.innerHTML = "";
    slot.appendChild(img);
    slot.appendChild(inkCv);
    slot.appendChild(hoverCv);
    slot.appendChild(tag);

    img.onload = () => {
      slot.style.minHeight = "";
      resizeSeamlessSlotCanvas(slot, pdfPage);
    };

    bindSeamlessSlotInk(slot, pdfPage, inkCv, hoverCv);
    updateTouchDrawUI();

    apiJson(`/api/ink?book_id=${encodeURIComponent(state.bookId)}&pdf_page=${pdfPage}`)
      .then((data) => {
        state.seamlessInkCache.set(pdfPage, {
          strokes: Array.isArray(data.strokes) ? data.strokes : [],
          margin_strokes: Array.isArray(data.margin_strokes) ? data.margin_strokes : [],
          margin_note: data.margin_note || "",
          loaded: true,
          dirty: false,
        });
        invalidateCommittedLayer(`s_${pdfPage}`);
        resizeSeamlessSlotCanvas(slot, pdfPage);
      })
      .catch(() => {});
  }

  function buildSeamlessPages(forceRebuild = false) {
    const col = $("seamlessPagesCol");
    const scroll = $("readerScroll");
    if (!col || !scroll) return;
    if (!forceRebuild && state.seamlessBookId === state.bookId && col.children.length === state.totalPages) {
      updateSeamlessPageWidths();
      return;
    }
    if (state.seamlessObserver) {
      state.seamlessObserver.disconnect();
      state.seamlessObserver = null;
    }
    state.seamlessInkCache.clear();
    state.seamlessBookId = state.bookId;
    col.innerHTML = "";

    const wPx = getSeamlessPageWidthPx();
    const estH = Math.round(wPx / 0.725);
    const frag = document.createDocumentFragment();
    for (let p = 1; p <= state.totalPages; p++) {
      const slot = document.createElement("div");
      slot.className = "seamless-page-slot";
      slot.dataset.pdfPage = String(p);
      slot.style.width = `${wPx}px`;
      slot.style.minHeight = `${estH}px`;
      slot.innerHTML = `<span class="seamless-page-num-tag">${escHtml(formatPageLabel(p))}</span>`;
      frag.appendChild(slot);
    }
    col.appendChild(frag);

    state.seamlessObserver = new IntersectionObserver((entries) => {
      for (const ent of entries) {
        if (ent.isIntersecting) {
          const p = parseInt(ent.target.dataset.pdfPage || "0", 10);
          if (p) hydrateSeamlessSlot(ent.target, p);
        }
      }
    }, { root: scroll, rootMargin: "900px 0px" });

    col.querySelectorAll(".seamless-page-slot").forEach((s) => state.seamlessObserver.observe(s));
  }

  function scrollToSeamlessPage(pdfPage, smooth = false) {
    const slot = document.querySelector(`.seamless-page-slot[data-pdf-page="${pdfPage}"]`);
    if (!slot) return;
    hydrateSeamlessSlot(slot, pdfPage);
    slot.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }

  let seamlessSyncTimer = null;
  function syncSeamlessActivePageFromScroll() {
    if (state.pageFlowMode !== "seamless" || state._pinchActive) return;
    clearTimeout(seamlessSyncTimer);
    seamlessSyncTimer = setTimeout(() => {
      const scroll = $("readerScroll");
      const col = $("seamlessPagesCol");
      if (!scroll || !col) return;
      const midY = scroll.getBoundingClientRect().top + scroll.clientHeight * 0.35;
      let bestPage = state.pdfPage, bestDist = Infinity;
      col.querySelectorAll(".seamless-page-slot").forEach((slot) => {
        const r = slot.getBoundingClientRect();
        if (r.bottom < -300 || r.top > window.innerHeight + 300) return;
        const dist = Math.abs(r.top + r.height * 0.35 - midY);
        if (dist < bestDist) {
          bestDist = dist;
          bestPage = parseInt(slot.dataset.pdfPage || String(state.pdfPage), 10);
        }
      });
      if (bestPage !== state.pdfPage) {
        state.pdfPage = bestPage;
        state.bookPage = state.pageOffset > 0 && bestPage > state.pageOffset ? bestPage - state.pageOffset : null;
        syncBottomPageInputs(bestPage, state.bookPage);
        const lf = findTocLeafForPage(bestPage);
        state.currentSectionTitle = lf ? lf.title : "";
        state.currentSectionUid = lf ? lf.uid : "";
        $("readerBreadcrumb").textContent = `${state.currentSectionTitle || "精读"} · ${formatPageLabel(bestPage, state.bookPage)}`;
        updateBookmarkBtnUI();
        saveReadingState(false);
      }
    }, 90);
  }

  function setPageFlowMode(mode, silent = false) {
    const nextMode = mode === "seamless" ? "seamless" : "single";
    if (nextMode === state.pageFlowMode && !silent) return;
    if (state.pageFlowMode === "seamless" && nextMode === "single") {
      // 离开无缝模式前先刷盘所有脏页
      for (const [p, ent] of state.seamlessInkCache.entries()) {
        if (ent && ent.dirty) scheduleSeamlessInkSave(p, true);
      }
    }
    state.pageFlowMode = nextMode;
    localStorage.setItem("ao_page_flow", nextMode);
    if (nextMode === "seamless" && state.viewMode !== "image") {
      state.viewMode = "image";
      localStorage.setItem("ao_view_mode", "image");
    }
    applyDisplayPrefs();
    if (nextMode === "seamless") {
      buildSeamlessPages(false);
      requestAnimationFrame(() => scrollToSeamlessPage(state.pdfPage, false));
      if (!silent) showToast("已切换：无缝模式（上下连续滚动阅读）");
    } else {
      loadPage(state.pdfPage, state.currentBboxes, false);
      if (!silent) showToast("已切换：单页模式（锁死单面，放大缩小也只在单页）");
    }
  }

  async function loadPage(pdfPage, highlightBboxes = [], recordHistory = false, restoreScrollRatio = null, turnDir = null) {
    const target = Math.max(1, Math.min(state.totalPages, parseInt(pdfPage, 10) || 1));
    if (state.pageFlowMode === "seamless") {
      state.pdfPage = target;
      state.bookPage = state.pageOffset > 0 && target > state.pageOffset ? target - state.pageOffset : null;
      syncBottomPageInputs(target, state.bookPage);
      localStorage.setItem(`ao_last_page_${state.bookId}`, String(target));
      buildSeamlessPages(false);
      requestAnimationFrame(() => scrollToSeamlessPage(target, false));
      const lf = findTocLeafForPage(target);
      state.currentSectionTitle = lf ? lf.title : "";
      $("readerBreadcrumb").textContent = `${state.currentSectionTitle || "精读"} · ${formatPageLabel(target, state.bookPage)}`;
      updateBookmarkBtnUI();
      saveReadingState(false);
      return;
    }
    if (target !== state.pdfPage) {
      if (state.inkDirty) scheduleInkSave(true);
      saveReadingState(true);
      if (recordHistory) pushNavHistory();
    }
    state.pdfPage = target;
    state.pageEnteredAt = Date.now();
    state.currentBboxes = Array.isArray(highlightBboxes) ? highlightBboxes : [];
    const seq = ++state.pageRenderSeq;
    const estBookPage = state.pageOffset > 0 && target > state.pageOffset ? target - state.pageOffset : null;
    syncBottomPageInputs(target, estBookPage);
    localStorage.setItem(`ao_last_page_${state.bookId}`, String(target));

    const prevImgSrc = ($("pageImg") && $("pageImg").src) ? $("pageImg").src : "";
    const dpi = quantizedDpi();
    const imgUrl = pageImageUrl(state.bookId, target, dpi);
    const loader = new Image();
    loader.src = imgUrl;
    loader.decode().catch(() => {}).finally(() => {
      if (seq !== state.pageRenderSeq) return;
      const imgEl = $("pageImg");
      imgEl.onload = () => {
        applyPageZoomWidth();
        resizeAndRedrawCanvas("page");
        if (state.marginOpen) resizeAndRedrawCanvas("margin");
        if (turnDir === "next" && prevImgSrc) playPageTurnAnim("next", prevImgSrc);
        else if (turnDir === "prev") playPageTurnAnim("prev", imgUrl);
        if (!isFixedSinglePageView() && restoreScrollRatio !== null && restoreScrollRatio > 0.01) {
          const sc = $("readerScroll");
          sc.scrollTop = Math.round(restoreScrollRatio * Math.max(0, sc.scrollHeight - sc.clientHeight));
        } else {
          $("readerScroll").scrollTop = 0;
        }
      };
      imgEl.src = imgUrl;
      renderBboxOverlay($("bboxOverlay"), state.currentBboxes);
    });

    if (target + 1 <= state.totalPages) new Image().src = pageImageUrl(state.bookId, target + 1, dpi);
    if (target - 1 >= 1) new Image().src = pageImageUrl(state.bookId, target - 1, dpi);

    loadPageInk(target);
    try {
      const [ocrData, hlData] = await Promise.all([
        apiJson(`/api/books/${encodeURIComponent(state.bookId)}/page/${target}/ocr`),
        apiJson(`/api/highlights?book_id=${encodeURIComponent(state.bookId)}&pdf_page=${target}`),
      ]);
      if (seq !== state.pageRenderSeq) return;

      state.bookPage = ocrData.book_page;
      state.currentPageOcrLines = Array.isArray(ocrData.lines) ? ocrData.lines : [];
      hideTextHlActionBar();
      syncBottomPageInputs(target, ocrData.book_page);
      state.currentSectionTitle = ocrData.section_title || ocrData.chapter_title || "";
      const tocMatch = findTocLeafForPage(target);
      state.currentSectionUid = tocMatch ? tocMatch.uid : "";
      const pgLbl = formatPageLabel(target, ocrData.book_page);
      state.currentBreadcrumb = `${ocrData.section_title || ocrData.breadcrumb || "精读"} · ${pgLbl}`;
      $("readerBreadcrumb").textContent = state.currentBreadcrumb;

      state.pageHighlights = new Map();
      (hlData.highlights || []).forEach((h) => state.pageHighlights.set(h.line_idx, h.color));
      renderReflowBlocks(ocrData.blocks || [], ocrData.lines || []);
      updateBookmarkBtnUI();
      updateStudyStepBarTitle();
      if (!$("filmstripBar").classList.contains("hidden")) renderFilmstrip();
      if (state.miniTocOpen) renderMiniToc();
      saveReadingState(false);
    } catch (_) {
      if (seq === state.pageRenderSeq) $("readerBreadcrumb").textContent = formatPageLabel(target);
    }
  }

  function renderBboxOverlay(ovEl, bboxes) {
    if (!ovEl) return;
    ovEl.innerHTML = "";
    (bboxes || []).forEach((bb) => {
      if (!Array.isArray(bb) || bb.length !== 4) return;
      const div = document.createElement("div");
      div.className = "bbox-hl";
      div.style.left = `${bb[0] * 100}%`;
      div.style.top = `${bb[1] * 100}%`;
      div.style.width = `${Math.max(1, (bb[2] - bb[0]) * 100)}%`;
      div.style.height = `${Math.max(1, (bb[3] - bb[1]) * 100)}%`;
      ovEl.appendChild(div);
    });
  }

  function linkifyCrossRefs(rawText) {
    return escHtml(rawText).replace(/([图表]\s*\d+[-－—]\d+(?:[-－—]\d+)?)/g, (m) => {
      const clean = m.replace(/\s+/g, "");
      return `<span class="xref-pill" data-xref="${escHtml(clean)}" title="点击跳转到 ${escHtml(clean)}">${escHtml(clean)}</span>`;
    });
  }

  // Apple Books 书刊级排版渲染器（语义自然段 + 分级标题 + 临床警示框 + 内嵌裁剪图谱）
  function renderReflowBlocks(blocks, fallbackLines) {
    const box = $("ocrLinesContainer");
    if (blocks && blocks.length) {
      box.innerHTML = blocks
        .map((blk) => {
          const hl = state.pageHighlights.get(blk.line_idx);
          const hlCls = hl ? ` hl-${hl}` : "";
          const snip = escHtml((blk.text || "").slice(0, 120));
          if (blk.type === "heading") {
            const cls = blk.level === 2 ? "reflow-h2" : blk.level === 3 ? "reflow-h3" : "reflow-h4";
            return `<div class="${cls}${hlCls}" data-line-idx="${blk.line_idx}" data-snippet="${snip}">${linkifyCrossRefs(blk.text)}</div>`;
          }
          if (blk.type === "figure") {
            const imgHtml = blk.fig_id
              ? `<img loading="lazy" src="${figureThumbUrl(state.bookId, blk.fig_id, 130)}" alt="${escHtml(blk.fig_label || "")}" />`
              : "";
            const act = blk.fig_id
              ? `data-action="open-lightbox" data-fig-id="${blk.fig_id}" data-page="${state.pdfPage}" data-cap="${escHtml(blk.text)}"`
              : "";
            return `<div class="reflow-fig-card" ${act}>${imgHtml}<div class="reflow-fig-text">${linkifyCrossRefs(blk.text)}</div></div>`;
          }
          if (blk.type === "callout") {
            return `<div class="reflow-callout ocr-line${hlCls}" data-line-idx="${blk.line_idx}" data-snippet="${snip}">${linkifyCrossRefs(blk.text)}</div>`;
          }
          return `<div class="reflow-p ocr-line${hlCls}" data-line-idx="${blk.line_idx}" data-snippet="${snip}">${linkifyCrossRefs(blk.text)}</div>`;
        })
        .join("");
      return;
    }
    if (!fallbackLines || !fallbackLines.length) {
      box.innerHTML = `<div style="color:var(--text-3);padding:24px 0;">本页为封面或纯插图页，建议切换「原版高清」查看。</div>`;
      return;
    }
    box.innerHTML = fallbackLines
      .map((ln, idx) => {
        const txt = (ln.text || "").trim();
        if (!txt) return "";
        const hl = state.pageHighlights.get(idx);
        return `<div class="reflow-p ocr-line${hl ? ` hl-${hl}` : ""}" data-line-idx="${idx}" data-snippet="${escHtml(txt.slice(0, 120))}">${linkifyCrossRefs(txt)}</div>`;
      })
      .join("");
  }

  async function handleCrossRefClick(label) {
    const res = await apiJson(`/api/figures/lookup?book_id=${encodeURIComponent(state.bookId)}&label=${encodeURIComponent(label)}`);
    if (res.found) {
      switchMode("reader");
      loadPage(res.pdf_page, res.bboxes || [], true);
      showToast(`已定位至 ${res.label}（${formatPageLabel(res.pdf_page, res.book_page)}）`);
    } else {
      runSearch(label);
    }
  }

  async function handleLineHighlightClick(lineEl) {
    const lineIdx = parseInt(lineEl.dataset.lineIdx, 10);
    const cur = state.pageHighlights.get(lineIdx);
    const nextColor = state.hlColor === "none" || cur === state.hlColor ? "none" : state.hlColor;
    await apiJson("/api/highlights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ book_id: state.bookId, pdf_page: state.pdfPage, line_idx: lineIdx, color: nextColor, snippet: lineEl.dataset.snippet || "" }),
    });
    lineEl.classList.remove("hl-yellow", "hl-green", "hl-red");
    if (nextColor === "none") state.pageHighlights.delete(lineIdx);
    else { state.pageHighlights.set(lineIdx, nextColor); lineEl.classList.add(`hl-${nextColor}`); }
  }

  // ==================== UpToDate 级临床百科双栏检索 (#viewWiki) ====================
  function getEffectiveWikiBookIds() {
    const allIds = (state.books || []).map((b) => b.book_id);
    if (state.wikiBookMode === "all" && allIds.length) return allIds;
    if (state.wikiBookMode === "custom") {
      const valid = Array.from(state.wikiSelectedBookIds || []).filter((id) => allIds.includes(id));
      if (valid.length) return valid;
    }
    return state.bookId ? [state.bookId] : allIds.slice(0, 1);
  }

  function shortBookTitle(bookId, fallbackTitle = "") {
    const b = getBookInfoById(bookId);
    const t = (b && b.title) || fallbackTitle || bookId || "";
    return t.length > 14 ? t.slice(0, 14) + "…" : t;
  }

  function renderWikiBookScopeUI() {
    const books = state.books || [];
    const effIds = getEffectiveWikiBookIds();
    const curBtn = $("wikiScopeCurBtn");
    const allBtn = $("wikiScopeAllBtn");
    const pickBtn = $("wikiScopePickBtn");
    const sumEl = $("wikiBookScopeSummary");
    const panel = $("wikiBookPickerPanel");
    if (curBtn) curBtn.classList.toggle("active", state.wikiBookMode === "current");
    if (allBtn) {
      allBtn.classList.toggle("active", state.wikiBookMode === "all");
      allBtn.textContent = `全选书架 (${books.length}本)`;
    }
    if (pickBtn) {
      pickBtn.classList.toggle("active", state.wikiBookMode === "custom" || state.wikiBookPickerOpen);
      pickBtn.textContent = state.wikiBookMode === "custom" ? `已自选 ${effIds.length} 本 ▾` : "自选多本 ▾";
    }
    if (sumEl) {
      if (state.wikiBookMode === "all") sumEl.textContent = `正在跨全部 ${books.length} 本教材联合检索`;
      else if (effIds.length === 1) sumEl.textContent = `当前仅检索《${shortBookTitle(effIds[0])}》`;
      else sumEl.textContent = `已选 ${effIds.length} 本：${effIds.slice(0, 2).map((id) => shortBookTitle(id)).join("、")}${effIds.length > 2 ? " 等" : ""}`;
    }
    if (panel) {
      panel.classList.toggle("hidden", !state.wikiBookPickerOpen);
      if (state.wikiBookPickerOpen) {
        const checkedSet = new Set(effIds);
        panel.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:12.5px;">从书架勾选要查阅的教材（支持多选对比）</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" class="mini-link-btn" data-action="wiki-picker-select-all">全选 (${books.length})</button>
              <button type="button" class="mini-link-btn" data-action="wiki-picker-select-current">仅当前书</button>
              <button type="button" class="btn-primary" style="padding:3px 10px;font-size:12px;" data-action="wiki-picker-apply">确定并检索</button>
            </div>
          </div>
          <div class="wiki-book-picker-grid">
            ${books
              .map((b) => {
                const isChk = checkedSet.has(b.book_id);
                return `
                  <label class="wiki-book-check-item${isChk ? " checked" : ""}">
                    <input type="checkbox" data-wiki-book-chk="${escHtml(b.book_id)}" ${isChk ? "checked" : ""} />
                    <span class="badge">${escHtml(b.category || "未分类")}</span>
                    <span class="wiki-book-check-title" title="${escHtml(b.title)}">${escHtml(b.title)}</span>
                  </label>`;
              })
              .join("")}
          </div>`;
        panel.querySelectorAll("input[data-wiki-book-chk]").forEach((inp) => {
          inp.addEventListener("change", () => {
            const bid = inp.getAttribute("data-wiki-book-chk");
            if (state.wikiBookMode !== "custom") {
              state.wikiSelectedBookIds = new Set(getEffectiveWikiBookIds());
              state.wikiBookMode = "custom";
            }
            if (inp.checked) state.wikiSelectedBookIds.add(bid);
            else state.wikiSelectedBookIds.delete(bid);
            if (!state.wikiSelectedBookIds.size && state.bookId) state.wikiSelectedBookIds.add(state.bookId);
            if (state.wikiSelectedBookIds.size === books.length && books.length > 1) state.wikiBookMode = "all";
            renderWikiBookScopeUI();
          });
        });
      }
    }
  }

  async function loadWikiFiguresOnlyBrowse() {
    const bids = getEffectiveWikiBookIds();
    $("searchStats").textContent = "正在加载所选教材图谱...";
    try {
      const qs = new URLSearchParams({ limit: "28", book_ids: bids.join(",") });
      const res = await apiJson(`/api/figures?${qs.toString()}`);
      const fakeData = {
        query: "",
        structured_categories: [],
        sub_scopes: [],
        hits: [],
        related_figures: res.items || [],
        elapsed_ms: 0,
      };
      state.lastSearchData = fakeData;
      state.activeScopeId = "all";
      state.activeDimId = "figures";
      renderWikiResults(fakeData);
      const firstFig = (res.items || [])[0];
      if (firstFig && window.innerWidth > 780) {
        loadWikiPreview(firstFig.pdf_page, firstFig.bbox ? [firstFig.bbox] : [], `${firstFig.label || ""} ${firstFig.caption || ""}`.trim(), `fig:${firstFig.book_id || state.bookId}:${firstFig.fig_id}`, false, firstFig.book_id || state.bookId);
      }
    } catch (err) {
      $("searchStats").textContent = `加载图谱失败: ${err.message}`;
    }
  }

  async function runSearch(query) {
    const q = (query ?? $("wikiSearchInput").value ?? $("searchInput").value).trim();
    if (!q) {
      if (state.chunkTypeFilter === "figure") return loadWikiFiguresOnlyBrowse();
      return;
    }
    state.lastQuery = q;
    $("searchInput").value = q;
    $("wikiSearchInput").value = q;
    $("searchClearBtn").classList.toggle("visible", q.length > 0);
    switchMode("wiki");
    renderWikiBookScopeUI();
    const effBookIds = getEffectiveWikiBookIds();
    $("searchStats").textContent = effBookIds.length > 1 ? `正在跨 ${effBookIds.length} 本教材结构化精搜...` : "正在结构化精搜...";
    $("saveQueryDoubtBtn").classList.remove("hidden");

    try {
      const data = await apiJson("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          book_id: effBookIds.length === 1 ? effBookIds[0] : null,
          book_ids: effBookIds,
          part_filter: state.partFilter,
          region_filter: state.regionFilter,
          chunk_type: state.chunkTypeFilter,
          top_k: effBookIds.length > 1 ? 20 : 14,
        }),
      });
      state.lastSearchData = data;
      state.activeScopeId = data.default_scope_id || "all";
      state.expandedCardIds = new Set();
      const cats = data.structured_categories || [];
      // 默认展示全部维度，由语素覆盖率最高的维度与最佳匹配卡片自动排在最前面
      state.activeDimId = state.chunkTypeFilter === "figure" ? "figures" : "all";
      state.wikiScrollTop = 0;
      renderWikiResults(data);

      // 桌面与横屏自动在右侧同步预览当前命中语素最多的首条图谱或原书页
      if (state.chunkTypeFilter === "figure" && (data.related_figures || []).length && window.innerWidth > 780) {
        const fg0 = data.related_figures[0];
        loadWikiPreview(fg0.pdf_page, fg0.bbox ? [fg0.bbox] : [], `${fg0.label || ""} ${fg0.caption || ""}`.trim(), `fig:${fg0.book_id || state.bookId}:${fg0.fig_id}`, false, fg0.book_id || state.bookId);
        return;
      }
      const scopePick = state.activeScopeId;
      const firstFromCat = (cat) =>
        cat && (cat.items || []).find((it) => scopePick === "all" || it.scope_id === scopePick);
      const firstItem =
        cats.map(firstFromCat).find(Boolean) ||
        (data.hits && data.hits[0]);
      if (firstItem && window.innerWidth > 780) {
        const firstBid = firstItem.book_id || state.bookId;
        loadWikiPreview(firstItem.pdf_page, firstItem.bboxes || [], firstItem.subheading || firstItem.section_title, `${firstBid}:${firstItem.chunk_id}`, false, firstBid);
      }
    } catch (err) {
      $("searchStats").textContent = `检索失败: ${err.message}`;
    }
  }

  function loadWikiPreview(pdfPage, bboxes = [], label = "", chunkId = null, openMobileSheet = true, bookId = null) {
    const bid = bookId || state.bookId;
    const bInfo = getBookInfoById(bid);
    const maxPages = (bInfo && bInfo.total_pages) || state.totalPages || 9999;
    const target = Math.max(1, Math.min(maxPages, parseInt(pdfPage, 10) || 1));
    state.wikiPreviewBookId = bid;
    state.wikiPreviewPage = target;
    state.wikiPreviewBboxes = Array.isArray(bboxes) ? bboxes : [];
    state.wikiSelectedChunkId = chunkId;

    const bookPrefix = getEffectiveWikiBookIds().length > 1 || bid !== state.bookId ? `《${shortBookTitle(bid)}》 · ` : "";
    $("wikiPreviewTitle").textContent = `${bookPrefix}${formatPageLabel(target, null, getBookOffsetById(bid))}${label ? " · " + label : ""}`;
    $("wikiPreviewEmpty").classList.add("hidden");
    $("wikiPreviewFrame").classList.remove("hidden");
    const loadingEl = $("wikiPreviewLoading");
    if (loadingEl) {
      loadingEl.textContent = "正在加载原书高清页...";
      loadingEl.classList.remove("hidden");
    }

    const img = $("wikiPreviewImg");
    const url = pageImageUrl(bid, target, 175);
    const onLoaded = () => {
      if (state.wikiPreviewPage !== target || state.wikiPreviewBookId !== bid) return;
      if (loadingEl) loadingEl.classList.add("hidden");
      renderBboxOverlay($("wikiPreviewBbox"), state.wikiPreviewBboxes);
      const scrollEl = $("wikiPreviewScroll");
      const frameEl = $("wikiPreviewFrame");
      if (scrollEl && frameEl && state.wikiPreviewBboxes.length) {
        const minY = Math.min(...state.wikiPreviewBboxes.map((b) => (Array.isArray(b) ? b[1] : 0)));
        scrollEl.scrollTop = Math.max(0, Math.round(minY * frameEl.offsetHeight - scrollEl.clientHeight * 0.25));
      } else if (scrollEl) {
        scrollEl.scrollTop = 0;
      }
    };
    img.onload = onLoaded;
    img.onerror = () => {
      if (loadingEl) {
        loadingEl.textContent = "原书页面加载失败，请重试点击左侧卡片";
        loadingEl.classList.remove("hidden");
      }
    };
    if (img.getAttribute("src") === url && img.complete && img.naturalWidth > 0) {
      onLoaded();
    } else {
      img.src = url;
    }

    document.querySelectorAll(".wiki-card.selected-preview").forEach((el) => el.classList.remove("selected-preview"));
    if (chunkId) {
      const card = document.querySelector(`.wiki-card[data-chunk-id="${chunkId}"]`);
      if (card) card.classList.add("selected-preview");
    }
    if (openMobileSheet && window.innerWidth <= 780) {
      $("wikiPreviewPane").classList.add("mobile-open");
    }
  }

  const ORTHO_MORPHEMES_JS = [
    "后外侧", "前外侧", "后内侧", "前内侧", "转子间", "粗隆间", "转子下", "粗隆下",
    "干骺端", "股骨颈", "肩胛骨", "腕关节", "肘关节", "肩关节", "髋关节", "膝关节",
    "踝关节", "内固定", "外固定", "髓内钉", "克氏针", "张力带", "空心钉", "并发症",
    "适应证", "适应症", "禁忌证", "禁忌症", "骨不连", "不愈合", "综合征", "软组织",
    "假关节", "半月板", "手法复位", "闭合复位", "切开复位", "经皮穿针",
    "桡骨", "尺骨", "肱骨", "股骨", "胫骨", "腓骨", "骨盆", "髋臼", "脊柱",
    "颈椎", "胸椎", "腰椎", "骶骨", "锁骨", "髌骨", "跟骨", "距骨", "舟骨",
    "手舟", "平台", "鹰嘴", "远端", "近端", "骨干", "关节", "掌侧", "背侧",
    "外侧", "内侧", "前方", "后方", "前侧", "后侧", "上方", "下方", "切开",
    "闭合", "微创", "经皮", "手术", "入路", "切口", "显露", "暴露", "体位",
    "骨折", "脱位", "损伤", "分型", "分类", "指征", "时机", "原则", "复位",
    "固定", "钢板", "螺钉", "置钉", "植骨", "支撑", "加压", "锁定", "桥接",
    "中和", "减压", "清创", "感染", "畸形", "坏死", "塌陷", "劈裂", "粉碎",
    "移位", "神经", "血管", "动脉", "静脉", "韧带", "肌腱", "骨痂", "愈合",
    "康复", "负重", "随访", "截肢", "置换", "假体", "翻修", "肿瘤", "儿童",
    "区别", "对比",
  ];
  const MORPHEME_STOP_JS = new Set(["的", "了", "吗", "呢", "吧", "啊", "怎么", "如何", "什么", "什么是", "请问", "以及", "或者", "还是", "与", "和", "及", "在", "中", "对", "是"]);

  function decomposeQueryMorphemesJS(rawQuery) {
    const q = String(rawQuery || "").trim();
    if (!q) return [];
    const out = [];
    const seen = new Set();
    const push = (t) => {
      const s = String(t || "").trim();
      const k = s.toLowerCase();
      if (s.length < 2 || MORPHEME_STOP_JS.has(k) || seen.has(k)) return;
      seen.add(k);
      out.push(s);
    };
    const flushZh = (buf) => {
      const c = buf.replace(/^[的了吗呢吧啊与和及在是对]+|[的了吗呢吧啊与和及在是对]+$/g, "");
      if (c.length < 2) return;
      if (c.length <= 3) { push(c); return; }
      if (typeof Intl !== "undefined" && Intl.Segmenter) {
        const seg = new Intl.Segmenter("zh", { granularity: "word" });
        for (const p of seg.segment(c)) {
          if (p.isWordLike && p.segment.length >= 2) push(p.segment);
        }
      } else {
        push(c);
      }
    };
    const rx = /([0-9]{2}-[A-Ca-c][1-3](?:\.[1-3])?)|([A-Za-z][A-Za-z0-9\-]{1,})|([\u4e00-\u9fff]+)/g;
    let m;
    while ((m = rx.exec(q)) !== null) {
      if (m[1]) push(m[1].toUpperCase());
      else if (m[2]) { if (!["vs", "or", "and"].includes(m[2].toLowerCase())) push(m[2]); }
      else if (m[3]) {
        const parts = m[3].replace(/怎么|如何|什么|请问|以及|或者|还是/g, " ").split(/\s+/).filter(Boolean);
        for (const sub of parts) {
          let i = 0, buf = "";
          while (i < sub.length) {
            let hit = "";
            for (const morph of ORTHO_MORPHEMES_JS) {
              if (sub.startsWith(morph, i)) { hit = morph; break; }
            }
            if (hit) { flushZh(buf); buf = ""; push(hit); i += hit.length; }
            else { buf += sub[i]; i += 1; }
          }
          flushZh(buf);
        }
      }
    }
    if (!out.length) push(q);
    return out;
  }

  const ORTHO_SYNONYMS_JS = {
    "手法复位": ["闭合复位", "手法闭合复位", "牵引复位", "整复"],
    "闭合复位": ["手法复位", "手法闭合复位", "牵引复位", "整复"],
    "手法": ["闭合", "手法复位", "闭合复位", "牵引", "整复"],
    "掌侧": ["前侧", "Henry"],
    "背侧": ["背外侧", "Thompson"],
    "粗隆间": ["转子间"],
    "转子间": ["粗隆间"],
    "胫骨平台": ["胫骨近端"],
    "骨不连": ["不愈合"],
    "经皮穿针": ["克氏针"],
  };

  function expandMorphemesForHighlight(morphemes) {
    const out = [];
    const seen = new Set();
    for (const m of (morphemes || [])) {
      const s = String(m || "").trim();
      if (s.length >= 2 && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); out.push(s); }
      for (const syn of (ORTHO_SYNONYMS_JS[s] || [])) {
        if (syn.length >= 2 && !seen.has(syn.toLowerCase())) { seen.add(syn.toLowerCase()); out.push(syn); }
      }
    }
    return out;
  }

  function buildMorphemeRegex(morphemes) {
    const uniq = Array.from(new Set(expandMorphemesForHighlight(morphemes)))
      .sort((a, b) => b.length - a.length)
      .slice(0, 22);
    if (!uniq.length) return null;
    const escaped = uniq.map((x) => escHtml(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return new RegExp(`(${escaped.join("|")})`, "gi");
  }

  function highlightPlainTextMorphemes(text, morphemes) {
    const safe = escHtml(text || "");
    const rx = buildMorphemeRegex(morphemes);
    return rx ? safe.replace(rx, "<mark>$1</mark>") : safe;
  }

  function ensureHtmlMorphemesHighlighted(htmlStr, morphemes) {
    const raw = String(htmlStr || "");
    const rx = buildMorphemeRegex(morphemes);
    if (!rx || !raw) return raw;
    const parts = raw.split(/(<[^>]+>)/g);
    let inMark = 0;
    return parts.map((part) => {
      if (!part) return "";
      if (part.startsWith("<")) {
        if (/^<mark\b/i.test(part)) inMark += 1;
        else if (/^<\/mark\s*>/i.test(part)) inMark = Math.max(0, inMark - 1);
        return part;
      }
      if (inMark > 0) return part;
      return part.replace(rx, "<mark>$1</mark>");
    }).join("");
  }

  // 骨科核心解剖主骨词表：默认自动锁定为「必含语素」，彻底杜绝搜“胫骨平台骨折”混入股骨/肱骨、搜“桡骨远端骨折”混入尺骨/股骨
  const PRIMARY_ANATOMY_BONES_JS = new Set([
    "胫骨", "桡骨", "尺骨", "肱骨", "股骨", "股骨颈", "腓骨", "骨盆", "髋臼", "脊柱",
    "颈椎", "胸椎", "腰椎", "骶骨", "尾骨", "锁骨", "肩胛骨", "髌骨", "跟骨",
    "距骨", "舟骨", "手舟", "腕骨", "掌骨", "指骨", "跖骨", "趾骨", "肋骨",
    "下颌", "鹰嘴", "半月板", "肩袖",
  ]);
  function detectDefaultRequiredMorphemes(morphemes) {
    const req = new Set();
    for (const m of (morphemes || [])) {
      if (PRIMARY_ANATOMY_BONES_JS.has(m)) req.add(m);
    }
    return req;
  }

  function renderWikiResults(data) {
    if (!data) return;
    const cats = data.structured_categories || [];
    const scopes = data.sub_scopes || [];
    const figs = data.related_figures || [];
    const scopeId = state.activeScopeId || "all";
    const dimId = state.activeDimId || "all";
    const morphemes = (Array.isArray(data.query_morphemes) && data.query_morphemes.length)
      ? data.query_morphemes
      : decomposeQueryMorphemesJS(data.query || state.lastQuery || "");

    const qKey = String(data.query || state.lastQuery || "").trim();
    if (state._reqMorphQueryKey !== qKey) {
      state._reqMorphQueryKey = qKey;
      state.requiredMorphemes = Array.isArray(data.required_morphemes) && data.required_morphemes.length
        ? new Set(data.required_morphemes)
        : detectDefaultRequiredMorphemes(morphemes);
    }
    const reqSet = state.requiredMorphemes instanceof Set ? state.requiredMorphemes : new Set();
    const reqList = Array.from(reqSet).filter((m) => morphemes.includes(m));
    const matchesAllRequired = (hayLow) => reqList.every((rm) => hayLow.includes(rm.toLowerCase()));

    const decorateItemMorphemes = (it) => {
      const titleHay = `${it.subheading || ""} ${it.section_title || ""}`.toLowerCase();
      const fullHay = `${titleHay} ${it.clean_full_text || it.clean_summary_text || it.text || ""}`.toLowerCase();
      if (Array.isArray(it.matched_morphemes) && typeof it.matched_morpheme_count === "number") {
        return { ...it, _fullHay: fullHay, _matchedMorphemes: it.matched_morphemes, _morphCnt: it.matched_morpheme_count, _titleMorphCnt: it.title_morpheme_count || 0 };
      }
      const matched = [];
      let titleHits = 0;
      for (const m of morphemes) {
        const ml = m.toLowerCase();
        if (fullHay.includes(ml)) {
          matched.push(m);
          if (titleHay.includes(ml)) titleHits += 1;
        }
      }
      return { ...it, _fullHay: fullHay, _matchedMorphemes: matched, _morphCnt: matched.length, _titleMorphCnt: titleHits };
    };

    let filteredOutCount = 0;
    const scopedCats = cats
      .map((c) => {
        const scopeFiltered = (scopeId === "all" ? c.items : (c.items || []).filter((it) => it.scope_id === scopeId))
          .map(decorateItemMorphemes);
        const kept = reqList.length
          ? scopeFiltered.filter((it) => {
              const ok = matchesAllRequired(it._fullHay);
              if (!ok) filteredOutCount += 1;
              return ok;
            })
          : scopeFiltered;
        kept.sort((a, b) => (b._morphCnt - a._morphCnt) || (b._titleMorphCnt - a._titleMorphCnt) || (((b.raw_score ?? b.score) || 0) - ((a.raw_score ?? a.score) || 0)));
        return { ...c, items: kept };
      })
      .filter((c) => (c.items || []).length > 0)
      .sort((a, b) => {
        const ma = Math.max(0, ...a.items.map((x) => x._morphCnt || 0));
        const mb = Math.max(0, ...b.items.map((x) => x._morphCnt || 0));
        if (ma !== mb) return mb - ma;
        const fa = a.is_focused ? 1 : 0, fb = b.is_focused ? 1 : 0;
        if (fa !== fb) return fb - fa;
        const sa = ((a.items[0]?.raw_score ?? a.items[0]?.score) || 0);
        const sb = ((b.items[0]?.raw_score ?? b.items[0]?.score) || 0);
        return sb - sa;
      });

    const visFigs = (scopeId === "all" ? figs : figs.filter((f) => f.scope_id === scopeId || !f.scope_id))
      .map((f, idx) => {
        const hay = `${f.label || ""} ${f.caption || ""} ${f.section_title || ""} ${f.context_summary || ""} ${f.anatomy_tags || ""} ${f.clinical_tags || ""}`.toLowerCase();
        const cnt = typeof f.matched_morpheme_count === "number"
          ? f.matched_morpheme_count
          : morphemes.reduce((acc, m) => {
              const vs = [m, ...(ORTHO_SYNONYMS_JS[m] || [])];
              return acc + (vs.some((v) => hay.includes(v.toLowerCase())) ? 1 : 0);
            }, 0);
        return { ...f, _hay: hay, _morphCnt: cnt, _origIdx: idx };
      })
      .filter((f) => !reqList.length || matchesAllRequired(f._hay) || f.match_source === "cited")
      .sort((a, b) => {
        // 保留后端「正文引证 📌 -> 毗邻正文按序 📍 -> 归档直搜」顺序，不破坏书页阅读次序
        if (a.match_source || b.match_source) return a._origIdx - b._origIdx;
        return (b._morphCnt - a._morphCnt) || (a._origIdx - b._origIdx);
      });

    const globalBestMorphCnt = Math.max(0, ...scopedCats.flatMap((c) => c.items.map((it) => it._morphCnt || 0)));

    const totalItems = scopedCats.reduce((acc, c) => acc + c.items.length, 0);
    const effBookIds = getEffectiveWikiBookIds();
    const isMultiBook = effBookIds.length > 1;
    const isFiguresTop = state.chunkTypeFilter === "figure" || dimId === "figures";
    const reqNote = reqList.length ? ` · 必含「${reqList.join(" + ")}」` : "";
    $("searchStats").textContent = isFiguresTop
      ? `精选 ${visFigs.length} 幅手术图谱${reqNote} · ${isMultiBook ? `跨 ${effBookIds.length} 本教材` : shortBookTitle(effBookIds[0])}${data.elapsed_ms ? ` · ${data.elapsed_ms} ms` : ""}`
      : `${scopedCats.length} 大临床维度 · ${totalItems} 条依据 · ${visFigs.length} 幅图谱${reqNote}${isMultiBook ? ` · 跨 ${effBookIds.length} 本` : ""} · ${data.elapsed_ms || 0} ms`;

    let html = "";

    // 0. 默认语素拆分与必含锁高亮提示栏（点击任意语素即可锁定/取消必含！）
    if (morphemes.length >= 1 && (data.query || state.lastQuery)) {
      html += `
        <div class="wiki-morpheme-bar">
          <span class="wiki-morpheme-label">🔍 语素 (${morphemes.length})：</span>
          ${morphemes.map((m) => {
            const isReq = reqSet.has(m);
            return `<button type="button" class="morpheme-chip${isReq ? " required" : ""}" data-action="toggle-req-morpheme" data-val="${escHtml(m)}" title="点击${isReq ? "取消必含" : "锁定为必含语素"}">${isReq ? "🔒 " : ""}${escHtml(m)}</button>`;
          }).join("")}
          <span class="wiki-morpheme-hint">${reqList.length ? `已锁定必含（点击切换）` : "点击语素可锁定必含"}${filteredOutCount > 0 ? ` · 已过滤 ${filteredOutCount} 条无关` : ""}</span>
        </div>`;
    }

    // 1. 大号解剖子部位分段卡（默认聚焦首个临床高频部位，告别多部位混排杂乱）
    if (scopes.length >= 2) {
      const totalAll = scopes.reduce((s, x) => s + (x.count || 0), 0);
      html += `
        <div class="wiki-scopes-bar">
          ${scopes
            .map(
              (sc) => `
            <button type="button" class="wiki-scope-card${scopeId === sc.id ? " active" : ""}" data-action="set-wiki-scope" data-val="${escHtml(sc.id)}">
              <span>${escHtml(sc.label)}</span>
              <span style="opacity:.72;font-weight:500;">P.${sc.start_book_page || sc.start_pdf_page}</span>
            </button>`
            )
            .join("")}
          <button type="button" class="wiki-scope-card${scopeId === "all" ? " active" : ""}" data-action="set-wiki-scope" data-val="all">全部汇总 (${totalAll})</button>
        </div>`;
    }

    // 2. 吸顶六大临床维度导航胶囊（点哪看哪，零折叠烦恼！）
    if (scopedCats.length || visFigs.length) {
      html += `
        <div class="wiki-dim-bar">
          ${
            isFiguresTop && visFigs.length
              ? `<button type="button" class="wiki-dim-pill${dimId === "figures" ? " active" : ""}" data-action="set-wiki-dim" data-val="figures">🖼️ 手术图谱 (${visFigs.length})</button>`
              : ""
          }
          ${scopedCats.length ? `<button type="button" class="wiki-dim-pill${dimId === "all" ? " active" : ""}" data-action="set-wiki-dim" data-val="all">全部维度 (${totalItems})</button>` : ""}
          ${scopedCats
            .map(
              (c) => `
            <button type="button" class="wiki-dim-pill${dimId === c.id ? " active" : ""}" data-action="set-wiki-dim" data-val="${escHtml(c.id)}">
              ${escHtml(c.label)} (${c.items.length})
            </button>`
            )
            .join("")}
          ${
            !isFiguresTop && visFigs.length
              ? `<button type="button" class="wiki-dim-pill${dimId === "figures" ? " active" : ""}" data-action="set-wiki-dim" data-val="figures">手术图谱 (${visFigs.length})</button>`
              : ""
          }
        </div>`;
    }

    // 辅助：渲染图谱卡片区（支持正文引证/毗邻正文按序徽章、上下文导读与大图灯箱）
    const renderFiguresBlock = (asTopPrimary) => {
      if (!visFigs.length) return "";
      const list = visFigs.slice(0, asTopPrimary ? 28 : 14);
      return `
        <div class="wiki-sec-heading"><h3><span>${asTopPrimary ? "🖼️ 手术图谱与临床表格（正文引证与毗邻按序）" : "配套手术图谱与正文毗邻配图（按序）"}</span> <span class="badge badge-accent">${visFigs.length}</span></h3></div>
        <div class="${asTopPrimary ? "related-figs-grid" : "related-figs-strip"}">
          ${list
            .map((f) => {
              const fBid = f.book_id || state.bookId;
              const fPg = formatPageLabel(f.pdf_page, f.book_page, getBookOffsetById(fBid));
              const fBbs = escHtml(JSON.stringify(f.bbox ? [f.bbox] : (f.bboxes || [])));
              const fCap = `${f.label || ""} ${f.caption || ""}`.trim();
              const bookBadge = isMultiBook || fBid !== state.bookId
                ? `<span class="badge badge-book-src" style="font-size:10.5px;">📖 ${escHtml(shortBookTitle(fBid, f.book_title))}</span>`
                : "";
              const srcCls = f.match_source === "cited" ? "cited" : (f.match_source === "adjacent" ? "adjacent" : "caption");
              const srcBadge = f.match_badge ? `<span class="fig-source-badge ${srcCls}">${escHtml(f.match_badge)}</span>` : "";
              const ctxText = (f.context_summary || "").trim();
              const showCtx = ctxText && ((f.caption || "").trim().length < 36 || f.match_source === "cited" || f.match_source === "adjacent");
              const ctxHtml = showCtx
                ? `<div class="fig-context-note" title="${escHtml(ctxText)}">📖 ${highlightPlainTextMorphemes(ctxText, morphemes)}</div>`
                : "";
              return `
                <div class="related-fig-card" data-action="wiki-preview-card" data-book-id="${escHtml(fBid)}" data-page="${f.pdf_page}" data-bboxes="${fBbs}" data-label="${escHtml(fCap)}" data-chunk-id="fig:${escHtml(fBid)}:${f.fig_id}">
                  <img loading="lazy" src="${figureThumbUrl(fBid, f.fig_id, 165)}" />
                  ${srcBadge ? `<div style="margin-bottom:3px;">${srcBadge}</div>` : ""}
                  <div class="related-fig-cap"><strong>${escHtml(f.label)}</strong> ${highlightPlainTextMorphemes(f.caption || "", morphemes)}</div>
                  ${ctxHtml}
                  <div class="related-fig-foot">
                    <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">${bookBadge}<span class="badge" style="font-size:10.5px;">${fPg}</span></div>
                    <button type="button" class="mini-link-btn" style="font-size:11px;" data-action="open-lightbox" data-book-id="${escHtml(fBid)}" data-fig-id="${f.fig_id}" data-page="${f.pdf_page}" data-cap="${escHtml(fCap)}" data-ctx="${escHtml(ctxText)}">放大 ↗</button>
                  </div>
                </div>`;
            })
            .join("")}
        </div>`;
    };

    // 仅图谱模式下：图谱网格优先置顶在最上方！
    if (isFiguresTop && visFigs.length) {
      html += renderFiguresBlock(true);
    }

    // 3. 渲染结构化临床知识卡片（整卡可点击同步右栏原书 + 卡片内展开全文 + 多书来源徽章）
    const renderOneWikiCard = (h) => {
      const bid = h.book_id || state.bookId;
      const uid = `${bid}:${h.chunk_id}`;
      const isExp = state.expandedCardIds.has(uid);
      const isSel = state.wikiSelectedChunkId === uid;
      const pg = formatPageLabel(h.pdf_page, h.book_page, getBookOffsetById(bid));
      const bbs = escHtml(JSON.stringify(h.bboxes || []));
      const headTitle = h.subheading || (h.section_title || "").split(" · ").pop() || "临床原文要点";
      const bookSrcBadge = isMultiBook || bid !== state.bookId
        ? `<span class="badge badge-book-src">📖 ${escHtml(shortBookTitle(bid, h.book_title))}</span>`
        : "";
      const scopeBadge = scopes.length >= 2 && scopeId === "all" && h.scope_label
        ? `<span class="badge badge-accent">${escHtml(h.scope_label)}</span>`
        : `<span class="badge">${escHtml((h.section_title || "").split(" · ").pop() || "原文")}</span>`;
      const fallbackBulletsHtml = Array.isArray(h.bullets) && h.bullets.length > 1
        ? `<ul class="wiki-bullets">${h.bullets.map((b) => `<li>${escHtml(b)}</li>`).join("")}</ul>`
        : escHtml(h.clean_summary_text || h.clean_full_text || h.text || "");
      const bodyHtmlRaw = (isExp
        ? (h.clean_full_html || h.highlighted_html || escHtml(h.clean_full_text || h.text || ""))
        : (h.bullets_html || h.clean_summary_html || h.highlighted_html || fallbackBulletsHtml)) || "";
      const bodyHtml = ensureHtmlMorphemesHighlighted(bodyHtmlRaw, morphemes);
      const isTopHit = (morphemes.length >= 2 && h._morphCnt >= 2 && h._morphCnt === globalBestMorphCnt)
        || (morphemes.length === 1 && h._morphCnt === 1 && h === scopedCats[0]?.items?.[0]);
      const morphBadge = isTopHit
        ? `<span class="badge badge-morpheme-top">🔥 最佳匹配 ${h._morphCnt}/${morphemes.length} 语素</span>`
        : (morphemes.length >= 2 && h._morphCnt > 0 ? `<span class="badge badge-morpheme">命中 ${h._morphCnt}/${morphemes.length} 语素</span>` : "");
      return `
        <article class="wiki-card${isSel ? " selected-preview" : ""}${isTopHit ? " top-morpheme-match" : ""}" data-chunk-id="${escHtml(uid)}" data-action="wiki-preview-card" data-book-id="${escHtml(bid)}" data-page="${h.pdf_page}" data-bboxes="${bbs}" data-label="${escHtml(headTitle)}">
          <div class="wiki-card-eyebrow">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${morphBadge}${bookSrcBadge}${scopeBadge}</div>
            <span class="badge">${pg}</span>
          </div>
          <h4 class="wiki-card-title">${highlightPlainTextMorphemes(headTitle, morphemes)}</h4>
          <div class="wiki-card-prose">${bodyHtml}</div>
          <div class="wiki-card-actions">
            <div>
              ${
                h.has_more
                  ? `<button type="button" class="mini-link-btn" data-action="toggle-wiki-expand" data-val="${escHtml(uid)}">${isExp ? "收起原文 ▴" : "展开完整段落 ▾"}</button>`
                  : `<span></span>`
              }
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12px;" data-action="wiki-preview-card" data-book-id="${escHtml(bid)}" data-page="${h.pdf_page}" data-bboxes="${bbs}" data-label="${escHtml(headTitle)}" data-chunk-id="${escHtml(uid)}">同步查看原书页</button>
              <button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-book-id="${escHtml(bid)}" data-page="${h.pdf_page}" data-bboxes="${bbs}">全屏精读 ↗</button>
            </div>
          </div>
        </article>`;
    };

    const fallbackHits = (!scopedCats.length && (data.hits || []).length)
      ? data.hits.map(decorateItemMorphemes).filter((it) => !reqList.length || matchesAllRequired(it._fullHay))
      : [];
    if (!scopedCats.length && !fallbackHits.length && !visFigs.length) {
      const tipTxt = reqList.length
        ? `未找到同时包含「${reqList.join(" + ")}」的原文（可点击上方 🔒 语素芯片放宽条件，或切换「全选书架」）。`
        : "未匹配到强相关原文，请尝试切换「全选书架」或换用简短临床术语。";
      html += `<div class="wiki-card" style="text-align:center;color:var(--text-3);padding:32px;cursor:default;">${escHtml(tipTxt)}</div>`;
    } else if (dimId !== "figures") {
      if (scopedCats.length) {
        const displayCats = dimId === "all" ? scopedCats : scopedCats.filter((c) => c.id === dimId);
        displayCats.forEach((cat) => {
          const focusTag = cat.is_focused ? `<span class="badge badge-accent">提问直达</span>` : "";
          html += `
            <div class="wiki-sec-heading">
              <h3><span>${escHtml(cat.label)}</span> <span class="badge">${cat.items.length}</span> ${focusTag}</h3>
            </div>`;
          cat.items.forEach((h) => { html += renderOneWikiCard(h); });
        });
      } else if (fallbackHits.length) {
        html += `<div class="wiki-sec-heading"><h3><span>高相关原书依据</span> <span class="badge">${fallbackHits.length}</span></h3></div>`;
        fallbackHits.forEach((h) => { html += renderOneWikiCard(h); });
      }
    }

    // 4. 非仅图谱模式下，配套手术图谱放在维度卡片下方
    if (!isFiguresTop && visFigs.length && dimId === "all") {
      html += renderFiguresBlock(false);
    }

    $("wikiResultsContainer").innerHTML = html;
  }

  // ==================== 左钉右读 / 自由框选摘图 / 缩略图条 ====================
  function togglePinPage(targetPdfPage = null) {
    const p = targetPdfPage || state.pdfPage;
    if (state.pinnedPage === p && !targetPdfPage) return unpinPage();
    state.pinnedPage = p;
    $("pinnedPane").classList.remove("hidden");
    $("pinnedImg").src = pageImageUrl(state.bookId, p, 170);
    $("pinnedTitle").textContent = `对照页：${formatPageLabel(p)}`;
    $("pinPageBtn").classList.add("active");
    showToast(`已将 ${formatPageLabel(p)} 钉在左侧对照区`);
  }

  function unpinPage() { state.pinnedPage = null; $("pinnedPane").classList.add("hidden"); $("pinPageBtn").classList.remove("active"); }

  function toggleCropMode(force = null) {
    if (state.viewMode === "text") { state.viewMode = "image"; applyDisplayPrefs(); }
    state.cropMode = force !== null ? force : !state.cropMode;
    $("cropModeBtn").classList.toggle("active", state.cropMode);
    $("pageFrameWrap").classList.toggle("crop-active", state.cropMode);
    $("cropRectBox").classList.add("hidden");
    if (state.cropMode) showToast("框选摘图已开启：请在页面上拖拽框选图谱", 2800);
  }

  function initCropTool() {
    const wrap = $("pageFrameWrap"), box = $("cropRectBox");
    let startPt = null;
    wrap.addEventListener("pointerdown", (e) => {
      if (!state.cropMode) return;
      e.preventDefault();
      const r = wrap.getBoundingClientRect();
      startPt = { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
      box.classList.remove("hidden");
      box.style.left = `${startPt.x * 100}%`; box.style.top = `${startPt.y * 100}%`; box.style.width = "0%"; box.style.height = "0%";
    });
    window.addEventListener("pointermove", (e) => {
      if (!state.cropMode || !startPt) return;
      const r = wrap.getBoundingClientRect();
      const cx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), cy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      box.style.left = `${Math.min(startPt.x, cx) * 100}%`; box.style.top = `${Math.min(startPt.y, cy) * 100}%`;
      box.style.width = `${Math.abs(cx - startPt.x) * 100}%`; box.style.height = `${Math.abs(cy - startPt.y) * 100}%`;
    });
    window.addEventListener("pointerup", (e) => {
      if (!state.cropMode || !startPt) return;
      const r = wrap.getBoundingClientRect();
      const cx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), cy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      const x0 = Math.min(startPt.x, cx), y0 = Math.min(startPt.y, cy), x1 = Math.max(startPt.x, cx), y1 = Math.max(startPt.y, cy);
      startPt = null; box.classList.add("hidden"); toggleCropMode(false);
      if (x1 - x0 < 0.04 || y1 - y0 < 0.04) return showToast("框选区域过小，已取消");
      openCropSaveModal(`/api/books/${encodeURIComponent(state.bookId)}/page/${state.pdfPage}/crop?rect=${x0.toFixed(4)},${y0.toFixed(4)},${x1.toFixed(4)},${y1.toFixed(4)}&dpi=210`);
    });
  }

  function openCropSaveModal(cropUrl) {
    $("editModalTitle").textContent = "摘图预览 — 存为骨科读片图卡";
    $("editModalBody").innerHTML = `
      <div style="text-align:center;background:#fff;border:1px solid var(--border);border-radius:10px;padding:10px;"><img src="${escHtml(cropUrl)}" style="max-width:100%;max-height:240px;object-fit:contain;" /></div>
      <div class="form-field"><label>图卡分类</label><input type="text" class="form-input" id="cropFcCat" value="读片与入路图卡" /></div>
      <div class="form-field"><label>正面提问</label><input type="text" class="form-input" id="cropFcQ" value="${escHtml(state.currentSectionTitle || "请辨认图中解剖结构与固定原则")}" /></div>
      <div class="form-field"><label>背面答案</label><textarea class="form-textarea" id="cropFcA" placeholder="输入分型判读、复位步骤或术中陷阱..."></textarea></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <a href="${escHtml(cropUrl)}" download="ao_crop_p${state.pdfPage}.png" class="btn-secondary" style="text-decoration:none;">下载截图</a>
        <button type="button" class="btn-primary" id="saveCropFcBtn">存为读片抽认卡</button>
      </div>`;
    openModal("editModal");
    $("saveCropFcBtn").onclick = async () => {
      const q = $("cropFcQ").value.trim();
      if (!q) return showToast("请填写正面提问");
      await apiJson("/api/flashcards", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book_id: state.bookId, category: $("cropFcCat").value.trim() || "读片与入路图卡", question: q, answer: $("cropFcA").value.trim() || `详见原书 P.${state.bookPage || state.pdfPage}`, book_page: state.bookPage, pdf_page: state.pdfPage, tags: "读片图卡", image_url: cropUrl }),
      });
      closeModals(); showToast("已存入「学习与题库 → 抽认卡 → 读片图卡」");
    };
  }

  function toggleFilmstrip() { $("filmstripBar").classList.toggle("hidden"); if (!$("filmstripBar").classList.contains("hidden")) renderFilmstrip(); }
  function renderFilmstrip() {
    const start = Math.max(1, state.pdfPage - 6), end = Math.min(state.totalPages, state.pdfPage + 8);
    let html = "";
    for (let p = start; p <= end; p++) {
      html += `<div class="filmstrip-item${p === state.pdfPage ? " active" : ""}" data-action="jump-page" data-page="${p}"><img loading="lazy" src="${pageImageUrl(state.bookId, p, 64)}" /><span>${formatPageLabel(p)}</span></div>`;
    }
    $("filmstripBar").innerHTML = html;
  }

  // ==================== 目录树、6 维速查、书签与笔记 ====================
  async function loadToc() {
    const data = await apiJson(`/api/books/${encodeURIComponent(state.bookId)}/toc`);
    state.toc = data.toc || [];
    state.flatToc = [];
    state.toc.forEach((ch) => {
      (ch.sections || []).forEach((sec) => {
        if (sec.children && sec.children.length) {
          sec.children.forEach((sub) => state.flatToc.push({ uid: sub.uid, title: `${sec.title} · ${sub.title}`, pdf_page: sub.pdf_page, pdf_end_page: sub.pdf_end_page || sub.pdf_page, book_page: sub.book_page }));
        } else {
          state.flatToc.push({ uid: sec.uid, title: sec.title, pdf_page: sec.pdf_page, pdf_end_page: sec.pdf_end_page || sec.pdf_page, book_page: sec.book_page });
        }
      });
    });
    state.flatToc.sort((a, b) => a.pdf_page - b.pdf_page);
    renderTocList("");
    if (state.miniTocOpen) renderMiniToc();
  }

  function toggleMiniToc(force = null) {
    state.miniTocOpen = force !== null ? force : !state.miniTocOpen;
    $("miniTocPanel")?.classList.toggle("hidden", !state.miniTocOpen);
    $("miniTocToggleBtn")?.classList.toggle("active", state.miniTocOpen);
    if (state.miniTocOpen) {
      renderMiniToc(state.miniTocFilter);
      requestAnimationFrame(() => {
        const activeEl = document.querySelector("#miniTocList .mini-toc-item.active");
        if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: "center" });
      });
    }
  }

  function renderMiniToc(filterText = state.miniTocFilter || "") {
    const listEl = $("miniTocList");
    if (!listEl) return;
    if ($("miniTocBookTitle")) $("miniTocBookTitle").textContent = shortBookTitle(state.bookId) || "本书小目录";
    const q = (filterText || "").trim().toLowerCase();
    let html = "";
    const curPage = state.pdfPage || 1;
    let count = 0;

    (state.toc || []).forEach((ch) => {
      let chHtml = "";
      (ch.sections || []).forEach((sec) => {
        const children = sec.children && sec.children.length ? sec.children : [sec];
        children.forEach((item) => {
          const title = item.title || sec.title || "";
          const pgNum = item.pdf_page || 1;
          const endPg = item.pdf_end_page || pgNum;
          const pgLabel = formatPageLabel(pgNum, item.book_page);
          if (q && !title.toLowerCase().includes(q) && !String(pgNum).includes(q) && !pgLabel.toLowerCase().includes(q)) return;
          const isActive = curPage >= pgNum && curPage <= endPg;
          count++;
          chHtml += `
            <button type="button" class="mini-toc-item${isActive ? " active" : ""}" data-action="mini-toc-jump" data-page="${pgNum}">
              <span class="mini-toc-item-title" title="${escHtml(title)}">${escHtml(title)}</span>
              <span class="mini-toc-item-pg">${escHtml(pgLabel)}</span>
            </button>`;
        });
      });
      if (chHtml) {
        html += `<div class="mini-toc-part">${escHtml(ch.title || ch.part_label || "章节")}</div>${chHtml}`;
      }
    });

    if (!count) {
      html = `<div style="padding:18px 10px;text-align:center;color:var(--text-3);font-size:12px;">${q ? "无匹配章节" : "本书暂无结构化目录，可使用下方页码滑块快速定位"}</div>`;
    }
    listEl.innerHTML = html;
  }

  function findTocLeafForPage(pdfPage) {
    for (const it of state.flatToc) if (pdfPage >= it.pdf_page && pdfPage <= it.pdf_end_page) return it;
    let best = null;
    for (const it of state.flatToc) { if (it.pdf_page <= pdfPage) best = it; else break; }
    return best;
  }

  function renderTocList(filterText = "") {
    const q = filterText.trim().toLowerCase();
    const partsOrder = [], partsMap = new Map();
    state.toc.forEach((ch) => {
      const pl = ch.part_label || "全书目录";
      if (!partsMap.has(pl)) { partsMap.set(pl, []); partsOrder.push(pl); }
      partsMap.get(pl).push(ch);
    });
    const secBadge = (uid, p0, p1) => {
      const m = state.sectionMasteryMap[uid], readCnt = state.sectionVisitedCounts[uid] || 0, tot = Math.max(1, (p1 || p0) - p0 + 1);
      if (m && m.status === 2) return `<span class="badge badge-success">已通关</span>`;
      if (readCnt > 0) return `<span class="badge badge-accent">${Math.min(tot, readCnt)}/${tot}页</span>`;
      return "";
    };
    let html = "";
    partsOrder.forEach((pl) => {
      let partHtml = "";
      partsMap.get(pl).forEach((ch) => {
        const chMatch = !q || (ch.title || "").toLowerCase().includes(q);
        let secsHtml = "";
        (ch.sections || []).forEach((sec) => {
          const secMatch = chMatch || (sec.title || "").toLowerCase().includes(q);
          if (sec.children && sec.children.length) {
            const kids = sec.children.filter((k) => secMatch || (k.title || "").toLowerCase().includes(q));
            if (!kids.length) return;
            secsHtml += `<div class="toc-ch-item sub" data-action="jump-page-close-drawer" data-page="${sec.pdf_page}"><strong>${escHtml(sec.title)}</strong><span class="toc-pg">P.${sec.book_page || sec.pdf_page}</span></div>`;
            kids.forEach((k) => {
              secsHtml += `<div class="toc-ch-item leaf" data-action="jump-page-close-drawer" data-page="${k.pdf_page}"><span>${escHtml(k.title)}</span><div style="display:flex;align-items:center;gap:5px;">${secBadge(k.uid, k.pdf_page, k.pdf_end_page)}<span class="toc-pg">P.${k.book_page || k.pdf_page}</span></div></div>`;
            });
          } else if (secMatch) {
            secsHtml += `<div class="toc-ch-item sub" data-action="jump-page-close-drawer" data-page="${sec.pdf_page}"><span>${escHtml(sec.title)}</span><div style="display:flex;align-items:center;gap:5px;">${secBadge(sec.uid, sec.pdf_page, sec.pdf_end_page)}<span class="toc-pg">P.${sec.book_page || sec.pdf_page}</span></div></div>`;
          }
        });
        if (!chMatch && !secsHtml) return;
        partHtml += `<div class="toc-ch-item" data-action="jump-page-close-drawer" data-page="${ch.pdf_page}"><strong>${escHtml(ch.title)}</strong><span class="toc-pg">${ch.book_page ? "P." + ch.book_page : "PDF " + ch.pdf_page}</span></div>${secsHtml}`;
      });
      if (partHtml) html += `<div class="toc-part-title">${escHtml(pl)}</div>${partHtml}`;
    });
    $("tocListBody").innerHTML = html || `<div style="color:var(--text-3);padding:16px;">未匹配到章节</div>`;
  }

  async function openSectionBriefDrawer() {
    openDrawer("sectionBriefDrawer");
    $("sectionBriefBody").innerHTML = `<div style="color:var(--text-3);padding:12px;">正在聚合本节 6 维临床要点...</div>`;
    const data = await apiJson(`/api/books/${encodeURIComponent(state.bookId)}/section-brief?pdf_page=${state.pdfPage}`);
    let html = `<div style="margin-bottom:12px;"><div style="font-size:14.5px;font-weight:700;">${escHtml(data.section_title || "当前页")}</div><div style="font-size:12px;color:var(--text-3);margin-top:2px;">${escHtml(data.chapter_title || "")}</div></div>`;
    (data.dimensions || []).forEach((dim) => {
      if (!dim.items || !dim.items.length) return;
      html += `<div class="brief-dim-card"><div class="brief-dim-title">${escHtml(dim.label)}</div>${dim.items.map((it) => `<div class="brief-item" data-action="jump-page-close-drawer" data-page="${it.pdf_page}"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong style="color:var(--accent);">${escHtml(it.subheading || "临床要点")}</strong><span class="toc-pg">P.${it.book_page || it.pdf_page}</span></div><div style="color:var(--text-2);line-height:1.58;">${escHtml(it.snippet)}</div></div>`).join("")}</div>`;
    });
    if (data.figures && data.figures.length) {
      html += `<div class="brief-dim-card"><div class="brief-dim-title">本节关键图谱速览</div><div class="related-figs-strip" style="margin-top:8px;">${data.figures.map((f) => `<div class="related-fig-card" data-action="open-lightbox" data-fig-id="${f.fig_id}" data-page="${f.pdf_page}" data-cap="${escHtml(f.label + " " + (f.caption || ""))}"><img loading="lazy" src="${figureThumbUrl(state.bookId, f.fig_id, 110)}" /><div class="related-fig-cap"><strong>${escHtml(f.label)}</strong> ${escHtml(f.caption || "")}</div></div>`).join("")}</div></div>`;
    }
    $("sectionBriefBody").innerHTML = html;
  }

  async function renderTocDrawerContent() {
    document.querySelectorAll("#tocDrawerSeg .seg-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.tocDrawerTab)
    );
    $("tocFilterWrap")?.classList.toggle("hidden", state.tocDrawerTab !== "toc");
    if (state.tocDrawerTab === "toc") {
      return renderTocList($("tocFilterInput")?.value || "");
    }
    if (state.tocDrawerTab === "bookmarks") {
      const data = await apiJson(`/api/bookmarks?book_id=${encodeURIComponent(state.bookId)}`);
      const bms = data.bookmarks || [];
      $("tocListBody").innerHTML = bms.length
        ? bms.map((b) => `
          <div class="toc-drawer-item">
            <div style="flex:1;min-width:0;cursor:pointer;" data-action="jump-page-close-drawer" data-page="${b.pdf_page}">
              <strong style="color:var(--accent);">${escHtml(b.label || formatPageLabel(b.pdf_page, b.book_page))}</strong>
              <div style="font-size:12px;color:var(--text-2);margin-top:2px;">${escHtml(b.section_title || "点击跳转该页")}</div>
            </div>
            <button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-bookmark" data-id="${b.id}" data-page="${b.pdf_page}">删除</button>
          </div>`).join("")
        : `<div style="color:var(--text-3);padding:20px;text-align:center;">本书暂无书签，点击阅读页右上角 ☆ 即可收藏。</div>`;
      return;
    }
    if (state.tocDrawerTab === "ink") {
      const data = await apiJson(`/api/ink?book_id=${encodeURIComponent(state.bookId)}`);
      const pages = data.pages || [];
      $("tocListBody").innerHTML = pages.length
        ? pages.map((p) => `
          <div class="toc-drawer-item">
            <div style="flex:1;min-width:0;cursor:pointer;" data-action="jump-page-close-drawer" data-page="${p.pdf_page}">
              <div style="display:flex;align-items:center;gap:6px;">
                <strong style="color:var(--accent);">${formatPageLabel(p.pdf_page, p.book_page)}</strong>
                <span class="badge badge-accent">${p.stroke_count} 笔</span>
              </div>
              <div style="font-size:12px;color:var(--text-2);margin-top:2px;">${escHtml(p.section_title || "")}${p.margin_note ? " · " + escHtml(p.margin_note.slice(0, 48)) : ""}</div>
            </div>
            <button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-ink-page" data-book-id="${escHtml(p.book_id)}" data-page="${p.pdf_page}">删除</button>
          </div>`).join("")
        : `<div style="color:var(--text-3);padding:20px;text-align:center;">本书暂无手写批注页。</div>`;
    }
  }

  async function loadBookmarksSet() {
    try {
      const data = await apiJson(`/api/bookmarks?book_id=${encodeURIComponent(state.bookId)}`);
      state.bookmarksSet = new Set((data.bookmarks || []).map((b) => b.pdf_page));
      updateBookmarkBtnUI();
    } catch (_) {}
  }

  function updateBookmarkBtnUI() {
    const btn = $("bookmarkBtn");
    const isBm = state.bookmarksSet.has(state.pdfPage);
    btn.classList.toggle("bookmarked", isBm);
    btn.textContent = isBm ? "★" : "☆";
  }

  async function toggleBookmark() {
    const res = await apiJson("/api/bookmarks", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ book_id: state.bookId, pdf_page: state.pdfPage, book_page: state.bookPage, section_title: state.currentSectionTitle, label: formatPageLabel(state.pdfPage, state.bookPage) }),
    });
    if (res.bookmarked) { state.bookmarksSet.add(state.pdfPage); showToast("已收藏本页书签"); }
    else { state.bookmarksSet.delete(state.pdfPage); showToast("已取消本页书签"); }
    updateBookmarkBtnUI();
  }

  async function openNotesDrawer() {
    openDrawer("notesDrawer");
    $("noteFormHeader").textContent = `新增笔记 · ${formatPageLabel(state.pdfPage, state.bookPage)} (${state.currentSectionTitle || "当前页"})`;
    await refreshNotesDrawerList();
  }

  async function refreshNotesDrawerList() {
    const data = await apiJson(`/api/notes?book_id=${encodeURIComponent(state.bookId)}`);
    const notes = data.notes || [];
    $("notesListContainer").innerHTML = notes.length
      ? notes.map((n) => `<div class="wiki-card" style="margin-bottom:10px;padding:12px;"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>${escHtml(n.title)}</strong><span class="badge">${n.book_page ? "P." + n.book_page : "PDF " + n.pdf_page}</span></div><div style="font-size:13px;color:var(--text-2);white-space:pre-wrap;margin:6px 0;">${escHtml(n.content)}</div><div style="display:flex;justify-content:flex-end;gap:6px;"><button type="button" class="mini-link-btn" data-action="jump-page-close-drawer" data-page="${n.pdf_page}">跳转</button><button type="button" class="mini-link-btn" data-action="edit-note" data-id="${n.id}" data-title="${escHtml(n.title)}" data-content="${escHtml(n.content)}" data-tags="${escHtml(n.tags || "")}">编辑</button><button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-note" data-id="${n.id}">删除</button></div></div>`).join("")
      : `<div style="color:var(--text-3);font-size:13px;text-align:center;padding:18px;">暂无临床笔记。</div>`;
  }

  async function saveNewNote() {
    const title = $("noteTitleInput").value.trim(), content = $("noteContentInput").value.trim();
    if (!title || !content) return showToast("请填写笔记标题和内容");
    await apiJson("/api/notes", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ book_id: state.bookId, pdf_page: state.pdfPage, book_page: state.bookPage, section_title: state.currentSectionTitle, title, content, tags: $("noteTagsInput").value.trim() }),
    });
    $("noteTitleInput").value = ""; $("noteContentInput").value = ""; $("noteTagsInput").value = "";
    showToast("临床笔记已保存"); refreshNotesDrawerList();
  }

  function openEditNoteModal(id, title, content, tags) {
    $("editModalTitle").textContent = "编辑临床笔记";
    $("editModalBody").innerHTML = `<div class="form-field"><label>标题</label><input type="text" class="form-input" id="edNoteTitle" value="${escHtml(title)}" /></div><div class="form-field"><label>内容</label><textarea class="form-textarea" id="edNoteContent">${escHtml(content)}</textarea></div><div class="form-field"><label>标签</label><input type="text" class="form-input" id="edNoteTags" value="${escHtml(tags)}" /></div><div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" class="btn-secondary" data-action="close-modals">取消</button><button type="button" class="btn-primary" id="edNoteSaveBtn">保存修改</button></div>`;
    openModal("editModal");
    $("edNoteSaveBtn").onclick = async () => {
      await apiJson(`/api/notes/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: $("edNoteTitle").value.trim(), content: $("edNoteContent").value.trim(), tags: $("edNoteTags").value.trim() }) });
      closeModals(); showToast("笔记已更新");
      if (!$("notesDrawer").classList.contains("hidden")) refreshNotesDrawerList();
      if (state.mode === "hub" && state.hubTab === "vault") renderHubVault();
    };
  }

  // ==================== 工作台 3：四步学习系统、题库与图谱 ====================
  function updateStudyStepBarTitle() {
    const bar = $("studyStepBar");
    if (!state.activeStudySection) return bar.classList.add("hidden");
    const s = state.activeStudySection, tot = Math.max(1, s.pdf_end_page - s.pdf_page + 1);
    const cur = Math.max(1, Math.min(tot, state.pdfPage - s.pdf_page + 1));
    $("studyStepTitle").textContent = `精修：${s.title}（第 ${cur}/${tot} 页）`;
    bar.classList.remove("hidden");
  }

  function startSectionStudy(sec) {
    state.activeStudySection = sec;
    switchMode("reader");
    updateStudyStepBarTitle();
    loadPage(sec.pdf_page, [], true);
    showToast(`已进入四步精修：${sec.title}`);
  }

  async function openFiveQuestionsModal() {
    const suid = state.activeStudySection?.section_uid || state.currentSectionUid;
    const title = state.activeStudySection?.title || state.currentSectionTitle || "当前章节";
    if (!suid) return showToast("当前页未归属正文小节");
    const data = await apiJson(`/api/study/section-mastery?book_id=${encodeURIComponent(state.bookId)}&section_uid=${encodeURIComponent(suid)}`);
    const cl = data.checklist || [false, false, false, false, false], qs = data.questions || [];
    $("editModalTitle").textContent = `主刀术前五问自检 · ${title}`;
    $("editModalBody").innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${qs.map((q, i) => `<label style="display:flex;gap:8px;align-items:flex-start;padding:9px 10px;background:var(--bg-surface-2);border-radius:8px;cursor:pointer;"><input type="checkbox" class="fiveq-chk" ${cl[i] ? "checked" : ""} style="margin-top:3px;" /><div><strong>${escHtml(q.title)}</strong><div style="font-size:12px;color:var(--text-2);margin-top:2px;">${escHtml(q.prompt)}</div></div></label>`).join("")}
      </div>
      <div class="form-field"><label>费曼 3 句话手术复述</label><textarea class="form-textarea" id="feynmanNoteInput">${escHtml(data.feynman_note || "")}</textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" class="btn-secondary" id="saveMasteryProgressBtn">暂存学习中</button><button type="button" class="btn-primary" id="markSectionMasteredBtn">标记本节已通关</button></div>`;
    openModal("editModal");
    const submitM = async (status) => {
      const checks = Array.from(document.querySelectorAll(".fiveq-chk")).map((el) => el.checked);
      await apiJson("/api/study/section-mastery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book_id: state.bookId, section_uid: suid, status, checklist: checks, feynman_note: $("feynmanNoteInput").value.trim() }) });
      state.sectionMasteryMap[suid] = { status, checklist: checks };
      closeModals(); renderTocList($("tocFilterInput")?.value || "");
      showToast(status === 2 ? "恭喜！本节已标记为「已通关」" : "已保存学习自检进度");
    };
    $("saveMasteryProgressBtn").onclick = () => submitM(1);
    $("markSectionMasteredBtn").onclick = () => submitM(2);
  }

  async function launchSectionQuiz() {
    const s = state.activeStudySection || findTocLeafForPage(state.pdfPage);
    const p0 = s ? s.pdf_page : Math.max(1, state.pdfPage - 8), p1 = s ? s.pdf_end_page : Math.min(state.totalPages, state.pdfPage + 8);
    const data = await apiJson(`/api/study/section-flashcards?book_id=${encodeURIComponent(state.bookId)}&pdf_start=${p0}&pdf_end=${p1}`);
    state.allFlashcards = data.flashcards || [];
    state.srsQueue = state.allFlashcards.map((c) => ({ ...c }));
    state.srsIndex = 0; state.srsFlipped = false;
    state.hubTab = "flashcards";
    switchMode("hub");
    switchHubTab("flashcards", false);
    renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category))));
  }

  function switchHubTab(tab, autoLoad = true) {
    state.hubTab = tab;
    document.querySelectorAll("#hubTabs .hub-tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    ["plan", "flashcards", "figures", "ao", "glossary", "vault"].forEach((t) => {
      $(`hubTab${t.charAt(0).toUpperCase() + t.slice(1)}`).classList.toggle("hidden", t !== tab);
    });
    if (!autoLoad) return;
    if (tab === "plan") loadHubPlan();
    else if (tab === "flashcards") loadHubFlashcards(true);
    else if (tab === "figures") loadHubFigures();
    else if (tab === "ao") loadHubAoMatrix();
    else if (tab === "glossary") loadHubGlossary();
    else if (tab === "vault") renderHubVault();
  }

  async function loadHubPlan() {
    const [dash, doubtsRes] = await Promise.all([
      apiJson(`/api/study/dashboard?book_id=${encodeURIComponent(state.bookId)}`),
      apiJson(`/api/doubts?book_id=${encodeURIComponent(state.bookId)}`),
    ]);
    const sm = dash.summary || {}, rs = dash.reading_state, doubts = doubtsRes.doubts || [];
    const resumeBtn = rs ? `<button type="button" class="btn-primary" data-action="open-page-in-reader" data-page="${rs.pdf_page}">续读上次位置：${formatPageLabel(rs.pdf_page, rs.book_page)}</button>` : "";
    const tracksHtml = (dash.tracks || []).map((tr) => {
      const pct = Math.round((tr.read_pages / Math.max(1, tr.total_pages)) * 100);
      return `<div class="track-card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;"><div><div style="font-size:15px;font-weight:700;">${escHtml(tr.title)}</div><div style="font-size:12.5px;color:var(--text-2);margin-top:2px;">${escHtml(tr.subtitle)}</div></div><span class="badge badge-accent">已通关 ${tr.mastered_sections}/${tr.total_sections} 节 · 已读 ${pct}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div><div class="track-sec-grid">${(tr.sections || []).map((s) => {
        const stBadge = s.status === 2 ? `<span class="badge badge-success">已通关</span>` : s.read_pages > 0 ? `<span class="badge badge-gold">${s.read_pages}/${s.total_pages}页</span>` : `<span class="badge">未开始</span>`;
        return `<button type="button" class="track-sec-btn" data-action="start-section-study" data-sec="${escHtml(JSON.stringify({ ...s, track_id: tr.track_id }))}"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;"><strong style="font-size:12.5px;">${escHtml(s.title)}</strong>${stBadge}</div><div style="font-size:11.5px;color:var(--text-3);display:flex;justify-content:space-between;"><span>原书 P.${s.book_page || s.pdf_page}–${s.book_end_page || s.pdf_end_page}</span><span>${s.flashcard_count} 张考点卡</span></div></button>`;
      }).join("")}</div></div>`;
    }).join("");
    const doubtsHtml = doubts.length
      ? doubts.map((d) => `<div class="glossary-item"><div style="flex:1;"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span class="badge ${d.status === "resolved" ? "badge-success" : "badge-danger"}">${d.status === "resolved" ? "已攻克" : "待解决"}</span><strong>${escHtml(d.question)}</strong></div>${d.answer_summary ? `<div style="font-size:13px;color:var(--text-2);margin-top:5px;white-space:pre-wrap;">${escHtml(d.answer_summary)}</div>` : ""}</div><div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;"><button type="button" class="mini-link-btn" data-action="search-doubt" data-q="${escHtml(d.question)}">百科精搜</button><button type="button" class="mini-link-btn" data-action="edit-doubt" data-id="${d.id}" data-q="${escHtml(d.question)}" data-ans="${escHtml(d.answer_summary || "")}" data-status="${d.status}">写结论</button>${d.answer_summary && !d.converted_card_id ? `<button type="button" class="mini-link-btn" data-action="doubt-to-card" data-id="${d.id}">转抽认卡</button>` : ""}<button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-doubt" data-id="${d.id}">删除</button></div></div>`).join("")
      : `<div style="color:var(--text-3);font-size:13px;padding:10px 0;">查房或手术中遇到任何骨科疑问，可随时记录并一键转为永久抽认卡。</div>`;
    $("hubTabPlan").innerHTML = `
      <div class="cockpit-stats">
        <div class="stat-card"><div class="stat-num">${sm.visited_pages || 0} / ${sm.total_body_pages || 714}</div><div class="stat-label">全书已精读正文页</div></div>
        <div class="stat-card"><div class="stat-num">${sm.mastered_flashcards || 0} / ${sm.total_flashcards || 60}</div><div class="stat-label">核心考点卡已掌握</div></div>
        <div class="stat-card"><div class="stat-num">${sm.due_flashcards || 0}</div><div class="stat-label">今日待复习抽认卡</div></div>
        <div class="stat-card"><div class="stat-num">${sm.ink_pages || 0}</div><div class="stat-label">Apple Pencil 批注页</div></div>
        <div class="stat-card"><div class="stat-num">${sm.open_doubts || 0}</div><div class="stat-label">待攻克临床疑问</div></div>
      </div>
      <div class="method-banner">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div><strong style="font-size:15.5px;color:var(--accent);">AO 骨科四步临床精修系统</strong><div style="font-size:12.5px;color:var(--text-2);margin-top:2px;">告别盲目翻书：选定任意临床专修小节，按四步闭环 25 分钟攻克一节。</div></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">${resumeBtn}<button type="button" class="btn-secondary" data-action="switch-hub-tab" data-tab="flashcards">立即开练到期闪卡 (${sm.due_flashcards || 0})</button></div>
        </div>
        <div class="method-steps">
          <div class="method-step-card"><strong>① 1 分钟骨架导读</strong><div style="color:var(--text-2);margin-top:3px;">先看本节 6 维术前速查，带着分型、入路与陷阱问题读原书。</div></div>
          <div class="method-step-card"><strong>② Apple Pencil 精读</strong><div style="color:var(--text-2);margin-top:3px;">原书画力线、开页旁点阵纸写口诀，本地自动保存。</div></div>
          <div class="method-step-card"><strong>③ 主刀五问自检</strong><div style="color:var(--text-2);margin-top:3px;">合书复述指征、入路、固定力学、陷阱与康复 5 大核心问题。</div></div>
          <div class="method-step-card"><strong>④ SRS 抽认通关</strong><div style="color:var(--text-2);margin-top:3px;">完成本节考点卡与读片图卡自测，疑问一键转卡终身巩固。</div></div>
        </div>
      </div>
      <div class="track-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;"><strong style="font-size:15px;">临床疑问攻克本</strong><button type="button" class="btn-primary" data-action="new-doubt">＋ 记录新临床疑问</button></div>${doubtsHtml}</div>
      <h3 style="margin:18px 0 10px;font-size:15px;">全书五大临床专修路线图</h3>${tracksHtml}`;
  }

  function openDoubtEditor(doubt = null) {
    const isEdit = Boolean(doubt);
    $("editModalTitle").textContent = isEdit ? "编辑临床疑问与解答" : "记录新骨科临床疑问";
    $("editModalBody").innerHTML = `<div class="form-field"><label>临床疑问</label><input type="text" class="form-input" id="dbtQ" value="${escHtml(doubt?.question || "")}" /></div><div class="form-field"><label>查阅《AO原则》后的解答总结</label><textarea class="form-textarea" id="dbtAns">${escHtml(doubt?.answer_summary || "")}</textarea></div><div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" class="btn-secondary" data-action="close-modals">取消</button><button type="button" class="btn-primary" id="dbtSaveBtn">保存</button></div>`;
    openModal("editModal");
    $("dbtSaveBtn").onclick = async () => {
      const q = $("dbtQ").value.trim(), ans = $("dbtAns").value.trim();
      if (!q) return showToast("请输入临床疑问");
      if (isEdit) await apiJson(`/api/doubts/${doubt.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, answer_summary: ans, status: ans ? "resolved" : "open" }) });
      else await apiJson("/api/doubts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book_id: state.bookId, question: q, answer_summary: ans, linked_pages: [state.pdfPage] }) });
      closeModals(); showToast("已保存至疑问本"); if (state.mode === "hub" && state.hubTab === "plan") loadHubPlan();
    };
  }

  async function loadHubFlashcards(rebuild = true) {
    const data = await apiJson(`/api/flashcards?category=${encodeURIComponent(state.srsCategory)}&mode=${encodeURIComponent(state.srsMode === "custom" ? "all" : state.srsMode)}`);
    let list = data.flashcards || [];
    if (state.srsMode === "custom") list = list.filter((c) => !c.is_builtin);
    state.allFlashcards = list;
    if (rebuild) { state.srsQueue = list.map((c) => ({ ...c })); state.srsIndex = 0; state.srsFlipped = false; }
    renderSrsStage(data.categories || []);
  }

  function renderSrsStage(categories = []) {
    const total = state.srsQueue.length, mastered = state.srsQueue.filter((c) => c.mastery === 2).length, card = state.srsQueue[state.srsIndex];
    const catOpts = ['<option value="ALL">全部专题分类</option>'].concat(categories.map((c) => `<option value="${escHtml(c)}"${c === state.srsCategory ? " selected" : ""}>${escHtml(c)}</option>`)).join("");
    const cardHtml = !card
      ? `<div class="srs-card" style="align-items:center;justify-content:center;text-align:center;"><div style="font-size:17px;font-weight:700;">当前筛选条件下暂无待测卡片</div></div>`
      : `<div class="srs-card" data-action="srs-flip"><div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><span class="badge badge-accent">${escHtml(card.category)}</span><div style="display:flex;gap:6px;align-items:center;"><span class="badge">${state.srsIndex + 1} / ${total}</span><button type="button" class="mini-link-btn" data-action="edit-flashcard" data-id="${card.id}">编辑</button></div></div><div class="srs-question">${escHtml(card.question)}</div>${card.image_url ? `<img class="srs-card-img" src="${escHtml(card.image_url)}" />` : ""}${state.srsFlipped ? `<div class="srs-answer">${escHtml(card.answer)}</div>` : `<div style="color:var(--text-3);font-size:13px;margin-top:20px;">点击卡片或按空格键 (Space) 查看解析与原书依据</div>`}</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:12px;color:var(--text-3);"><span>${escHtml(card.tags || "")}</span>${card.pdf_page ? `<button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-page="${card.pdf_page}">跳转原书 P.${card.book_page || card.pdf_page} →</button>` : ""}</div></div><div class="srs-rate-bar"><button type="button" class="rate-btn rate-0" data-action="srs-rate" data-val="0">生疏 · 重测 (1)</button><button type="button" class="rate-btn rate-1" data-action="srs-rate" data-val="1">模糊 · 明天 (2)</button><button type="button" class="rate-btn rate-2" data-action="srs-rate" data-val="2">已掌握 (3)</button></div>`;
    $("hubTabFlashcards").innerHTML = `<div class="srs-stage"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;"><div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" class="chip${state.srsMode === "weak" ? " active" : ""}" data-action="set-srs-mode" data-val="weak">薄弱错题集</button><button type="button" class="chip${state.srsMode === "all" ? " active" : ""}" data-action="set-srs-mode" data-val="all">全部卡片</button><button type="button" class="chip${state.srsMode === "image" ? " active" : ""}" data-action="set-srs-mode" data-val="image">读片图卡</button><button type="button" class="chip${state.srsMode === "custom" ? " active" : ""}" data-action="set-srs-mode" data-val="custom">自定义</button></div><div style="display:flex;gap:8px;align-items:center;"><select class="compact-select" id="srsCategorySelect">${catOpts}</select><button type="button" class="btn-primary" data-action="new-flashcard">＋ 新建卡片</button></div></div><div style="font-size:12px;color:var(--text-2);display:flex;justify-content:space-between;"><span>已掌握 ${mastered} / ${total}</span><span>Space 翻面 · 1/2/3 评分 · ←/→ 切卡</span></div>${cardHtml}<div style="display:flex;justify-content:center;gap:12px;"><button type="button" class="btn-secondary" data-action="srs-prev">← 上一张</button><button type="button" class="btn-secondary" data-action="srs-next">下一张 →</button></div></div>`;
    if ($("srsCategorySelect")) $("srsCategorySelect").onchange = () => { state.srsCategory = $("srsCategorySelect").value; loadHubFlashcards(true); };
  }

  async function rateCurrentFlashcard(mastery) {
    const card = state.srsQueue[state.srsIndex];
    if (!card) return;
    await apiJson(`/api/flashcards/${card.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mastery }) });
    card.mastery = mastery;
    state.srsIndex = state.srsIndex + 1 < state.srsQueue.length ? state.srsIndex + 1 : 0;
    state.srsFlipped = false;
    renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category))));
  }

  function openFlashcardEditor(card = null) {
    const isEdit = Boolean(card);
    $("editModalTitle").textContent = isEdit ? "编辑抽认卡" : "新建抽认卡";
    $("editModalBody").innerHTML = `<div class="form-field"><label>专题分类</label><input type="text" class="form-input" id="fcEdCat" value="${escHtml(card?.category || "临床自建")}" /></div><div class="form-field"><label>正面问题</label><textarea class="form-textarea" id="fcEdQ">${escHtml(card?.question || "")}</textarea></div><div class="form-field"><label>背面答案</label><textarea class="form-textarea" id="fcEdA">${escHtml(card?.answer || "")}</textarea></div><div class="form-field"><label>标签</label><input type="text" class="form-input" id="fcEdTags" value="${escHtml(card?.tags || "")}" /></div><div style="display:flex;justify-content:space-between;gap:8px;">${isEdit ? `<button type="button" class="btn-danger" id="fcEdDelBtn">删除</button>` : `<span></span>`}<div style="display:flex;gap:8px;"><button type="button" class="btn-secondary" data-action="close-modals">取消</button><button type="button" class="btn-primary" id="fcEdSaveBtn">保存</button></div></div>`;
    openModal("editModal");
    $("fcEdSaveBtn").onclick = async () => {
      const payload = { category: $("fcEdCat").value.trim() || "临床自建", question: $("fcEdQ").value.trim(), answer: $("fcEdA").value.trim(), tags: $("fcEdTags").value.trim() };
      if (!payload.question || !payload.answer) return showToast("问题和答案不能为空");
      if (isEdit) await apiJson(`/api/flashcards/${card.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      else await apiJson("/api/flashcards", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, book_id: state.bookId, pdf_page: state.pdfPage, book_page: state.bookPage }) });
      closeModals(); loadHubFlashcards(true);
    };
    if (isEdit && $("fcEdDelBtn")) $("fcEdDelBtn").onclick = async () => { await apiJson(`/api/flashcards/${card.id}`, { method: "DELETE" }); closeModals(); loadHubFlashcards(true); };
  }

  async function loadHubFigures() {
    const q = ($("hubFigSearchInput")?.value || "").trim();
    const ft = $("hubFigTypeSelect")?.value || "all";
    const anat = $("hubFigAnatomySelect")?.value || "all";
    const topic = $("hubFigTopicSelect")?.value || "all";
    const isAllBooks = state.hubFigScope === "all" && (state.books || []).length > 1;
    document.querySelectorAll("#hubFigScopeBar .chip").forEach((b) =>
      b.classList.toggle("active", b.dataset.val === (isAllBooks ? "all" : "current"))
    );
    const scopeParam = isAllBooks
      ? `book_ids=${encodeURIComponent((state.books || []).map((b) => b.book_id).join(","))}`
      : `book_id=${encodeURIComponent(state.bookId)}`;
    const data = await apiJson(
      `/api/figures?${scopeParam}&q=${encodeURIComponent(q)}&fig_type=${encodeURIComponent(ft)}&anatomy=${encodeURIComponent(anat)}&topic=${encodeURIComponent(topic)}&limit=60`
    );
    const scopeTag = isAllBooks ? `全书架 ${state.books.length} 本` : shortBookTitle(state.bookId);
    $("hubFigCount").textContent = q
      ? `${scopeTag} · 智能匹配 ${data.total} 张（正文引证与毗邻按序）`
      : `${scopeTag} · 归档图集 ${data.total} 张`;
    const morphemes = q ? decomposeQueryMorphemesJS(q) : [];
    $("hubFigResults").innerHTML = (data.items || []).map((f) => {
      const fBid = f.book_id || state.bookId;
      const srcCls = f.match_source === "cited" ? "cited" : (f.match_source === "adjacent" ? "adjacent" : "caption");
      const srcBadge = f.match_badge ? `<span class="fig-source-badge ${srcCls}">${escHtml(f.match_badge)}</span>` : "";
      const bookBadge = isAllBooks ? `<span class="badge badge-book-src" style="font-size:10px;">📖 ${escHtml(shortBookTitle(fBid, f.book_title))}</span>` : "";
      const ctxText = (f.context_summary || "").trim();
      const ctxHtml = ctxText
        ? `<div class="fig-context-note" title="${escHtml(ctxText)}">📖 ${f.highlighted_context || highlightPlainTextMorphemes(ctxText, morphemes)}</div>`
        : "";
      const tags = []
        .concat((f.anatomy_tags || "").split(",").filter(Boolean).slice(0, 2))
        .concat((f.clinical_tags || "").split(",").filter(Boolean).slice(0, 2));
      const tagsHtml = tags.length
        ? `<div class="fig-tags-row">${tags.map((t) => `<span class="fig-tag-pill">${escHtml(t)}</span>`).join("")}</div>`
        : "";
      const fullCap = `${f.label || ""} ${f.caption || ""}`.trim();
      return `<div class="fig-card"><img class="fig-card-thumb" loading="lazy" src="${figureThumbUrl(fBid, f.fig_id, 140)}" data-action="open-lightbox" data-book-id="${escHtml(fBid)}" data-fig-id="${f.fig_id}" data-page="${f.pdf_page}" data-cap="${escHtml(fullCap)}" data-ctx="${escHtml(ctxText)}" /><div class="fig-card-body"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;"><strong style="color:var(--accent);font-size:13px;">${escHtml(f.label)}</strong><div style="display:flex;gap:4px;align-items:center;">${srcBadge}<span class="badge">P.${f.book_page || f.pdf_page}</span></div></div><div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;">${bookBadge}<span style="font-size:11px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml((f.section_title || "").split(" · ").pop())}</span></div><div class="fig-card-cap">${f.highlighted_caption || highlightPlainTextMorphemes(f.caption || f.section_title || "", morphemes)}</div>${ctxHtml}${tagsHtml}<div style="display:flex;justify-content:space-between;margin-top:auto;padding-top:6px;"><button type="button" class="mini-link-btn" data-action="hub-pin-page" data-book-id="${escHtml(fBid)}" data-page="${f.pdf_page}">钉住对照</button><button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-book-id="${escHtml(fBid)}" data-page="${f.pdf_page}">跳转原书 →</button></div></div></div>`;
    }).join("") || `<div style="color:var(--text-3);padding:24px;text-align:center;grid-column:1/-1;">未匹配到相关图表，请尝试切换「全书架图集」或放宽解剖/主题筛选。</div>`;
  }

  async function loadHubAoMatrix() {
    if (!state.aoClassification) { const d = await apiJson(`/api/glossary?book_id=${encodeURIComponent(state.bookId)}&limit=1`); state.aoClassification = d.classification; }
    const cls = state.aoClassification || {}, bones = cls.bones || [], tArt = cls.types_articular || [], tDia = cls.types_diaphysis || [], four = cls.ao_four_principles || [], tibMap = cls.tibial_plateau_map || [];
    const hierarchy = cls.hierarchy || [];

    $("hubTabAo").innerHTML = `
      <div class="ao-picker-box" style="flex-direction:column;align-items:stretch;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <strong>严谨级联 AO/OTA 分型生成器：</strong>
          <select class="form-select" id="aoPickBone" style="width:175px;"></select>
          <select class="form-select" id="aoPickSeg" style="width:215px;"></select>
          <select class="form-select" id="aoPickType" style="width:215px;"></select>
          <select class="form-select" id="aoPickSub" style="width:210px;"></select>
          <span class="ao-code-preview" id="aoCodePreview">41-C3</span>
        </div>
        <div class="ao-live-detail" id="aoLiveDetail"></div>
      </div>
      <div class="ao-grid">
        <div class="ao-card"><h4>1. 长骨与解剖部位编号</h4>${bones.map((b) => `<div class="ao-row"><strong>${escHtml(b.code)} · ${escHtml(b.name)}</strong><button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-page="${b.pdf_page}">P.${b.book_page}</button></div>`).join("")}</div>
        <div class="ao-card"><h4>2. 关节内骨折类型 (A / B / C)</h4>${tArt.map((t) => `<div class="ao-row"><strong>${escHtml(t.code)}</strong><span>${escHtml(t.name)}：${escHtml(t.desc)}</span></div>`).join("")}</div>
        <div class="ao-card"><h4>3. 骨干骨折类型与固定原则</h4>${tDia.map((t) => `<div class="ao-row"><strong>${escHtml(t.code)}</strong><span>${escHtml(t.name)} · ${escHtml(t.stability)}</span></div>`).join("")}</div>
        <div class="ao-card"><h4>4. 胫骨平台 Schatzker ↔ AO 对照</h4>${tibMap.map((m) => `<div class="ao-row"><strong>${escHtml(m.schatzker)} (${escHtml(m.ao)})</strong><span>${escHtml(m.feature)}</span></div>`).join("")}</div>
        <div class="ao-card" style="grid-column:1 / -1;"><h4>5. AO 骨折治疗现代四大核心原则</h4>${four.map((p) => `<div class="ao-row"><strong>原则 ${p.num} · ${escHtml(p.title)}</strong><span>${escHtml(p.detail)} <button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-page="${p.pdf_page}">P.${p.book_page}</button></span></div>`).join("")}</div>
      </div>`;

    if (!hierarchy.length) return;
    const bSel = $("aoPickBone"), sSel = $("aoPickSeg"), tSel = $("aoPickType"), subSel = $("aoPickSub");
    bSel.innerHTML = hierarchy.map((b, i) => `<option value="${i}">${escHtml(b.code)} · ${escHtml(b.name)}</option>`).join("");

    const renderDetail = () => {
      const bone = hierarchy[parseInt(bSel.value, 10)] || hierarchy[0];
      const seg = (bone.segments || [])[parseInt(sSel.value, 10)] || bone.segments[0];
      const typ = (seg.types || [])[parseInt(tSel.value, 10)] || seg.types[0];
      const sub = (typ.subgroups || [])[parseInt(subSel.value, 10)] || typ.subgroups[0];
      const fullCode = `${seg.full_code}-${typ.code}${sub ? sub.code : ""}`;
      $("aoCodePreview").textContent = fullCode;
      $("aoLiveDetail").innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div style="flex:1;min-width:240px;">
            <div><strong>${escHtml(fullCode)} · ${escHtml(seg.name)} — ${escHtml(typ.name)}</strong>${sub ? `（亚组 ${escHtml(typ.code + sub.code)}：${escHtml(sub.name)}）` : ""}</div>
            <div style="color:var(--text-2);margin-top:4px;"><strong>固定与治疗原则：</strong>${escHtml(typ.stability || "")}</div>
          </div>
          <div style="display:flex;gap:8px;flex-shrink:0;">
            <button type="button" class="btn-secondary" data-action="open-page-in-reader" data-page="${seg.pdf_page}">直达原书 P.${seg.book_page}</button>
            <button type="button" class="btn-primary" id="aoPickSearchBtn">百科精搜 ${escHtml(fullCode)} →</button>
          </div>
        </div>`;
      $("aoPickSearchBtn").onclick = () => runSearch(fullCode);
    };

    const syncSub = () => {
      const bone = hierarchy[parseInt(bSel.value, 10)] || hierarchy[0];
      const seg = (bone.segments || [])[parseInt(sSel.value, 10)] || bone.segments[0];
      const typ = (seg.types || [])[parseInt(tSel.value, 10)] || seg.types[0];
      subSel.innerHTML = (typ.subgroups || []).map((sg, i) => `<option value="${i}">${escHtml(typ.code + sg.code)} · ${escHtml(sg.name)}</option>`).join("");
      renderDetail();
    };

    const syncType = () => {
      const bone = hierarchy[parseInt(bSel.value, 10)] || hierarchy[0];
      const seg = (bone.segments || [])[parseInt(sSel.value, 10)] || bone.segments[0];
      tSel.innerHTML = (seg.types || []).map((t, i) => `<option value="${i}">${escHtml(t.code)} · ${escHtml(t.name)}</option>`).join("");
      syncSub();
    };

    const syncSeg = () => {
      const bone = hierarchy[parseInt(bSel.value, 10)] || hierarchy[0];
      sSel.innerHTML = (bone.segments || []).map((s, i) => `<option value="${i}">${escHtml(s.name)}</option>`).join("");
      syncType();
    };

    bSel.onchange = syncSeg;
    sSel.onchange = syncType;
    tSel.onchange = syncSub;
    subSel.onchange = renderDetail;

    // 默认演示经典 41-C3（胫骨平台完全关节内粉碎骨折）
    bSel.value = "3";
    syncSeg();
    sSel.value = "0";
    syncType();
    tSel.value = "2";
    syncSub();
    subSel.value = "2";
    renderDetail();
  }

  function initGlossaryAlphaBar() {
    $("hubGlossaryAlpha").innerHTML = ["ALL"].concat("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")).map((l) => `<button type="button" class="alpha-btn${l === state.glossaryLetter ? " active" : ""}" data-action="set-glossary-letter" data-val="${l}">${l}</button>`).join("");
  }

  async function loadHubGlossary() {
    initGlossaryAlphaBar();
    const q = ($("hubGlossaryInput")?.value || "").trim();
    const data = await apiJson(`/api/glossary?book_id=${encodeURIComponent(state.bookId)}&q=${encodeURIComponent(q)}&letter=${encodeURIComponent(state.glossaryLetter)}&limit=180`);
    state.aoClassification = data.classification;
    $("hubGlossaryCount").textContent = `共显示 ${data.total} 条专业术语`;
    $("hubGlossaryResults").innerHTML = (data.items || []).map((g) => {
      const en = g.en_term || g.en || "";
      const zh = g.zh_term || g.zh || "";
      const def = g.definition || g.desc || "";
      const pgNum = parseInt(g.pdf_page, 10);
      const targetBid = g.book_id || state.bookId;
      const canJump = Number.isFinite(pgNum) && pgNum > 0 && state.books.some((b) => b.book_id === targetBid);
      const jumpBtn = canJump
        ? `<button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-book-id="${escHtml(targetBid)}" data-page="${pgNum}">P.${g.book_page || pgNum} →</button>`
        : `<span></span>`;
      return `<div class="glossary-item"><div><div style="font-weight:700;">${g.abbr ? `<span class="badge badge-accent" style="margin-right:6px;">${escHtml(g.abbr)}</span>` : ""}${escHtml(en)}</div><div style="color:var(--accent);font-weight:600;margin-top:2px;">${escHtml(zh)}</div>${def ? `<div style="font-size:12.5px;color:var(--text-2);margin-top:3px;">${escHtml(def)}</div>` : ""}</div>${jumpBtn}</div>`;
    }).join("") || `<div style="color:var(--text-3);padding:20px;text-align:center;">未匹配到术语</div>`;
  }

  async function renderHubVault() {
    const scopeParam = state.vaultScopeBook === "all" ? "all" : state.bookId;
    const [inkRes, notesRes, bmRes, hlRes] = await Promise.all([
      apiJson(`/api/ink?book_id=${encodeURIComponent(state.bookId)}`),
      apiJson(`/api/notes?book_id=${encodeURIComponent(scopeParam)}`),
      apiJson(`/api/bookmarks?book_id=${encodeURIComponent(scopeParam)}`),
      apiJson(`/api/highlights?book_id=${encodeURIComponent(state.bookId)}`),
    ]);
    const inkPages = inkRes.pages || [], notes = notesRes.notes || [], bms = bmRes.bookmarks || [], hls = hlRes.highlights || [];
    let bodyHtml = "";
    if (state.vaultSubTab === "ink") {
      const clearAllBar = inkPages.length
        ? `<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button type="button" class="btn-danger" style="padding:5px 11px;font-size:12px;" data-action="clear-all-book-ink">清空本书全部手写批注 (${inkPages.length} 页)</button></div>`
        : "";
      bodyHtml = clearAllBar + (inkPages.length
        ? inkPages.map((p) => `<div class="glossary-item"><div style="flex:1;"><strong>${formatPageLabel(p.pdf_page, p.book_page)}</strong> <span class="badge badge-accent">${p.stroke_count} 笔手写</span><div style="font-size:12.5px;color:var(--text-2);margin-top:3px;">${escHtml(p.section_title || "")}${p.margin_note ? " · 留白笔记：" + escHtml(p.margin_note.slice(0, 80)) : ""}</div></div><div style="display:flex;gap:6px;flex-shrink:0;"><button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-page="${p.pdf_page}">前往查看 →</button><button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-ink-page" data-book-id="${escHtml(p.book_id)}" data-page="${p.pdf_page}">删除</button></div></div>`).join("")
        : `<div style="color:var(--text-3);padding:20px;text-align:center;">本书暂无手写批注页。</div>`);
    } else if (state.vaultSubTab === "notes") {
      bodyHtml = notes.length
        ? notes.map((n) => `<div class="glossary-item"><div style="flex:1;"><strong>${escHtml(n.title)}</strong> <span class="badge">${n.book_page ? "P." + n.book_page : "PDF " + n.pdf_page}</span><div style="color:var(--text-2);margin-top:4px;white-space:pre-wrap;">${escHtml(n.content)}</div></div><div style="display:flex;gap:6px;flex-shrink:0;"><button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-page="${n.pdf_page}">跳转</button><button type="button" class="mini-link-btn" data-action="edit-note" data-id="${n.id}" data-title="${escHtml(n.title)}" data-content="${escHtml(n.content)}" data-tags="${escHtml(n.tags || "")}">编辑</button><button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-note" data-id="${n.id}">删除</button></div></div>`).join("")
        : `<div style="color:var(--text-3);padding:20px;text-align:center;">暂无文字笔记。</div>`;
    } else if (state.vaultSubTab === "bookmarks") {
      bodyHtml = bms.length
        ? bms.map((b) => `<div class="glossary-item"><div style="flex:1;"><strong>${escHtml(b.label || formatPageLabel(b.pdf_page, b.book_page))}</strong> <span style="color:var(--text-2);margin-left:6px;">${escHtml(b.section_title || "")}</span></div><div style="display:flex;gap:6px;flex-shrink:0;"><button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-page="${b.pdf_page}">前往 →</button><button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-bookmark" data-id="${b.id}" data-page="${b.pdf_page}">删除</button></div></div>`).join("")
        : `<div style="color:var(--text-3);padding:20px;text-align:center;">暂无书签。</div>`;
    } else {
      bodyHtml = hls.length
        ? hls.map((h) => `<div class="glossary-item"><div style="flex:1;"><span class="badge">${formatPageLabel(h.pdf_page)}</span><div style="margin-top:4px;">${escHtml(h.snippet)}</div></div><div style="display:flex;gap:6px;flex-shrink:0;"><button type="button" class="mini-link-btn" data-action="open-page-in-reader" data-page="${h.pdf_page}">前往 →</button><button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-highlight" data-id="${h.id}" data-page="${h.pdf_page}" data-line-idx="${h.line_idx}">删除</button></div></div>`).join("")
        : `<div style="color:var(--text-3);padding:20px;text-align:center;">暂无荧光高亮。</div>`;
    }
    $("hubTabVault").innerHTML = `<div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;align-items:center;justify-content:space-between;"><div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" class="chip${state.vaultSubTab === "ink" ? " active" : ""}" data-action="set-vault-tab" data-val="ink">手写批注页 (${inkPages.length})</button><button type="button" class="chip${state.vaultSubTab === "notes" ? " active" : ""}" data-action="set-vault-tab" data-val="notes">文字笔记 (${notes.length})</button><button type="button" class="chip${state.vaultSubTab === "bookmarks" ? " active" : ""}" data-action="set-vault-tab" data-val="bookmarks">书签 (${bms.length})</button><button type="button" class="chip${state.vaultSubTab === "highlights" ? " active" : ""}" data-action="set-vault-tab" data-val="highlights">荧光高亮 (${hls.length})</button></div><div style="display:flex;gap:6px;"><button type="button" class="mini-link-btn" data-action="toggle-vault-scope">${state.vaultScopeBook === "current" ? "仅看当前书籍 ▾" : "查看全部书籍 ▾"}</button></div></div>${bodyHtml}`;
  }

  // ==================== iPad / 多云端 AI 与快速交接记录 / PDF 导入 ====================
  async function openIpadModal() {
    openModal("ipadModal");
    const data = await apiJson("/api/ipad-connect");
    const ct = data.cloud_tunnel || {};
    const cloudHtml = ct.running && ct.public_url
      ? `
        <div class="qr-box" style="margin-top:6px;">
          ${ct.qr_svg || ""}
          <div style="font-family:var(--font-mono);font-weight:700;color:#0f766e;word-break:break-all;">${escHtml(ct.public_url)}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn-primary" id="copyCloudUrlBtn" style="padding:6px 12px;font-size:12.5px;">复制外网云端地址</button>
          <button type="button" class="btn-secondary" id="stopCloudTunnelBtn" style="padding:6px 12px;font-size:12.5px;">关闭外网隧道</button>
        </div>`
      : `
        <div style="font-size:12.5px;color:var(--text-2);line-height:1.55;">
          开启后自动生成一条 <b>https://*.trycloudflare.com</b> 公网加密地址，无需上传 6GB 书库，出门在医院/图书馆用 5G 也能在 iPad「AO骨科精读」直接查看全部教材！
        </div>
        ${ct.error ? `<div style="font-size:12px;color:var(--danger);">${escHtml(ct.error)}</div>` : ""}
        <div>
          <button type="button" class="btn-primary" id="startCloudTunnelBtn" style="padding:7px 14px;font-size:13px;">🚀 一键生成外网 HTTPS 云端地址</button>
        </div>`;
    const tsHtml = (data.tailscale_urls || []).length
      ? `<div style="margin-top:6px;font-size:12px;color:var(--text-2);">异地 Tailscale 直连：<span class="ipad-code-path">${escHtml(data.tailscale_urls[0])}</span></div>`
      : "";
    const ipaStatusHtml = data.ipa_ready
      ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--success-soft);border-radius:8px;font-size:12.5px;color:var(--success);"><span>✅ 已生成 <b>AOOrthoStudy-iPad.ipa</b> (${data.ipa_size_mb} MB)，可直接拖入 Sideloadly 安装</span><a class="btn-primary" style="padding:4px 10px;font-size:12px;text-decoration:none;" href="${data.ipa_download_url}">下载 .ipa</a></div>`
      : `<div style="padding:8px 10px;background:var(--bg-surface);border-radius:8px;border:1px dashed var(--border-strong);font-size:12px;color:var(--text-2);line-height:1.55;">尚未在本地生成 <b>.ipa</b>：请在电脑上双击运行<br/><span class="ipad-code-path">${escHtml(data.builder_bat_path || "ipad_app_ipa\\双击一键云端编译IPA.bat")}</span></div>`;
    $("ipadModalBody").innerHTML = `
      <div class="ipad-method-card accent">
        <div class="ipad-method-title">
          <span>☁️ 外网云端公网地址（出门 / 医院 5G / 异地 Wi-Fi 随时看）</span>
          <span class="badge badge-accent">${ct.running ? "公网在线" : "一键开启"}</span>
        </div>
        ${cloudHtml}
      </div>
      <div class="ipad-method-card">
        <div class="ipad-method-title"><span>家里同 Wi-Fi 局域网直连二维码（最高速零延迟）</span></div>
        <div class="qr-box">${data.qr_svg || ""}<div style="font-family:var(--font-mono);font-weight:700;color:#0f766e;">${escHtml(data.primary_url)}</div>${tsHtml}</div>
        <label style="display:flex;align-items:center;gap:8px;padding:10px;background:var(--bg-surface);border-radius:8px;cursor:pointer;font-size:13px;"><input type="checkbox" id="keepLanCheck" ${data.keep_lan_on_close ? "checked" : ""} /><span>关闭电脑端窗口后保持后台服务运行（外出看书必开）</span></label>
        ${ipaStatusHtml}
      </div>`;
    $("keepLanCheck").onchange = async (e) => {
      await apiJson("/api/settings/runtime", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keep_lan_on_close: e.target.checked }) });
      showToast(e.target.checked ? "已开启关窗后后台服务常驻" : "已切换为关窗自动退出后台");
    };
    const startBtn = $("startCloudTunnelBtn");
    if (startBtn) {
      startBtn.onclick = async () => {
        startBtn.disabled = true;
        startBtn.textContent = "正在建立 Cloudflare 加密云端通道（约 3~6 秒）...";
        try {
          await apiJson("/api/cloud-tunnel/start", { method: "POST" });
          await openIpadModal();
          showToast("外网云端地址已就绪，iPad 扫码即可随时访问");
        } catch (err) {
          showToast(`开启失败: ${err.message}`, 3500);
          startBtn.disabled = false;
          startBtn.textContent = "🚀 一键生成外网 HTTPS 云端地址";
        }
      };
    }
    const copyBtn = $("copyCloudUrlBtn");
    if (copyBtn && ct.public_url) {
      copyBtn.onclick = () => {
        if (navigator.clipboard) navigator.clipboard.writeText(ct.public_url).then(() => showToast("已复制外网云端地址")).catch(() => showToast(ct.public_url));
      };
    }
    const stopBtn = $("stopCloudTunnelBtn");
    if (stopBtn) {
      stopBtn.onclick = async () => {
        await apiJson("/api/cloud-tunnel/stop", { method: "POST" });
        await openIpadModal();
        showToast("已关闭外网云端隧道");
      };
    }
  }

  function svgToDataUrl(svgStr) {
    if (!svgStr) return "";
    try {
      const bytes = new TextEncoder().encode(svgStr);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return `data:image/svg+xml;base64,${btoa(bin)}`;
    } catch (_) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
    }
  }

  function getBookInfoById(bookId) {
    return (state.books || []).find((x) => x.book_id === bookId) || state.bookMeta || null;
  }

  function getBookOffsetById(bookId) {
    const b = getBookInfoById(bookId);
    if (!b) return state.pageOffset || 0;
    if (b.page_offset !== undefined && b.page_offset !== null) return parseInt(b.page_offset, 10) || 0;
    return b.book_id === "ao_principles_2ed" ? 28 : 0;
  }

  function resolvePrintedToPdfPage(bookId, num) {
    const b = getBookInfoById(bookId);
    const off = getBookOffsetById(bookId);
    const tot = (b && b.total_pages) || state.totalPages || 750;
    if (off > 0 && num <= Math.max(1, tot - off)) return num + off;
    return Math.max(1, Math.min(tot, num));
  }

  function saveCurrentBookAiSession() {
    if (!state.bookId) return;
    state.aiSessionsByBook[state.bookId] = {
      question: $("llmQuestionInput")?.value || "",
      rawAnswer: state.aiCurrentRawAnswer || "",
      matchedFigures: state.aiCurrentFigures || [],
      diagramSvg: state.aiCurrentDiagramSvg || "",
      pageBboxes: state.aiCurrentPageBboxes || {},
      evidences: state.aiCurrentEvidences || [],
      activeHandoffId: state.aiCurrentHandoffId || null,
      relayHandoff: state.aiRelayHandoff || null,
      lastUsageHtml: $("aiLastUsageBar")?.innerHTML || "",
    };
  }

  function restoreBookAiSession(bookId) {
    const b = getBookInfoById(bookId);
    const bTitle = (b && b.title) || bookId || "当前教材";
    if ($("aiCurrentBookBadge")) $("aiCurrentBookBadge").textContent = `当前教材：《${bTitle}》`;
    const sess = state.aiSessionsByBook[bookId];
    if (sess) {
      if ($("llmQuestionInput")) $("llmQuestionInput").value = sess.question || "";
      state.aiCurrentRawAnswer = sess.rawAnswer || "";
      state.aiCurrentFigures = sess.matchedFigures || [];
      state.aiCurrentDiagramSvg = sess.diagramSvg || "";
      state.aiCurrentPageBboxes = sess.pageBboxes || {};
      state.aiCurrentEvidences = sess.evidences || [];
      state.aiCurrentHandoffId = sess.activeHandoffId || null;
      state.aiRelayHandoff = sess.relayHandoff || null;
      if ($("llmAnswerBox")) {
        $("llmAnswerBox").innerHTML = state.aiCurrentRawAnswer
          ? renderRichAiHtml(state.aiCurrentRawAnswer, bookId, { evidences: state.aiCurrentEvidences, pageBboxes: state.aiCurrentPageBboxes })
          : `当前已切换至《${escHtml(bTitle)}》专属 AI 工作台。回答中的<strong>页码</strong>与<strong>图号</strong>均可点击跳转或高清放大查看。`;
      }
      if ($("aiLastUsageBar")) $("aiLastUsageBar").innerHTML = sess.lastUsageHtml || "";
      renderAiFiguresStrip(state.aiCurrentFigures, bookId);
      renderAiDiagramBox(state.aiCurrentDiagramSvg, sess.question || bTitle, bookId);
    } else {
      if ($("llmQuestionInput")) $("llmQuestionInput").value = "";
      state.aiCurrentRawAnswer = "";
      state.aiCurrentFigures = [];
      state.aiCurrentDiagramSvg = "";
      state.aiCurrentPageBboxes = {};
      state.aiCurrentEvidences = [];
      state.aiCurrentHandoffId = null;
      state.aiRelayHandoff = null;
      if ($("llmAnswerBox")) {
        $("llmAnswerBox").innerHTML = `当前已进入 <strong>《${escHtml(bTitle)}》</strong> 专属 AI 临床助教（不同教材专题档案完全独立）。回答中的<strong>页码</strong>与<strong>图号</strong>均可点击直达原书或查看高清插图。`;
      }
      if ($("aiLastUsageBar")) $("aiLastUsageBar").innerHTML = "";
      renderAiFiguresStrip([], bookId);
      renderAiDiagramBox("", "", bookId);
    }
    $("aiContextPreviewBox")?.classList.add("hidden");
    renderAiAttachBar();
  }

  async function openAiModal(prefillQuote = "", prefillQuestion = "") {
    openModal("llmModal");
    restoreBookAiSession(state.bookId);
    if (prefillQuote) state.aiSelectedQuote = prefillQuote;
    if (prefillQuestion && $("llmQuestionInput")) $("llmQuestionInput").value = prefillQuestion;
    renderAiAttachBar();
    await Promise.all([loadAiConfig(), loadAiHandoffs()]);
  }

  async function openAiSettingsModal() {
    openModal("aiSettingsModal");
    await loadAiConfig();
  }

  async function loadAiConfig() {
    try {
      const cfg = await apiJson("/api/ai/config");
      state.aiConfig = cfg;
      state.aiActiveProvider = cfg.active_provider || "local";
      state.aiBudgetMode = cfg.budget_mode || "compact";
      syncAiProviderUI();
    } catch (_) {}
  }

  function syncAiProviderUI() {
    const cfg = state.aiConfig;
    if (!cfg) return;
    const pid = state.aiActiveProvider || "local";
    const preset = (cfg.presets || {})[pid] || {};
    const pcfg = (cfg.providers || {})[pid] || {};
    const shortNames = { local: "本机离线", deepseek: "DeepSeek", gemini: "Gemini", chatgpt: "ChatGPT", custom: "自定义" };
    const provShort = shortNames[pid] || preset.label || pid;
    const modelName = pcfg.model || (preset.models && preset.models[0]) || "";
    if ($("moreAiProviderBadge")) $("moreAiProviderBadge").textContent = provShort;
    if ($("aiActiveModelPill")) $("aiActiveModelPill").textContent = `⚙ ${provShort}${pid !== "local" && modelName ? " · " + modelName.slice(0, 14) : ""}`;
    document.querySelectorAll("#aiProviderTabs .chip").forEach((c) => c.classList.toggle("active", c.dataset.val === pid));
    document.querySelectorAll("#aiBudgetGroup .chip").forEach((c) => c.classList.toggle("active", c.dataset.val === state.aiBudgetMode));
    if ($("aiProviderHint")) $("aiProviderHint").textContent = preset.hint || "";
    if ($("llmBaseUrlInput")) $("llmBaseUrlInput").value = pcfg.base_url || preset.base_url || "";
    if ($("aiModelInput")) $("aiModelInput").value = modelName;
    if ($("aiApiKeyInput")) $("aiApiKeyInput").value = "";
    $("aiApiKeyField")?.classList.toggle("hidden", !preset.requires_key);
    if ($("aiKeyMaskBadge")) $("aiKeyMaskBadge").textContent = pcfg.has_key ? `已保存: ${pcfg.masked_key}` : "未配置";
    if ($("aiModelChips")) {
      $("aiModelChips").innerHTML = (preset.models || []).map((m) => `<button type="button" class="chip${m === modelName ? " active" : ""}" data-action="pick-ai-model" data-val="${escHtml(m)}">${escHtml(m)}</button>`).join("");
    }
    if (pid === "local") checkLocalLlm();
    else {
      $("startLmsBtn")?.classList.add("hidden");
      if ($("llmStatusBar")) $("llmStatusBar").textContent = pcfg.has_key ? `已选择 ${preset.label} · 模型 ${modelName || "默认"}（已配置本机密钥）` : `请填写 ${preset.label} API Key 并保存`;
    }
  }

  async function saveAiConfigFromUI(silent = false) {
    const pid = state.aiActiveProvider || "local";
    const res = await apiJson("/api/ai/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        active_provider: pid,
        budget_mode: state.aiBudgetMode,
        provider: pid,
        base_url: $("llmBaseUrlInput").value.trim(),
        model: $("aiModelInput").value.trim(),
        api_key: $("aiApiKeyInput").value.trim(),
      }),
    });
    state.aiConfig = res;
    syncAiProviderUI();
    if (!silent) showToast("AI 接入配置已保存在本机");
  }

  async function testAiConnection() {
    $("llmStatusBar").textContent = "正在测试连接...";
    await saveAiConfigFromUI(true);
    const pid = state.aiActiveProvider || "local";
    const res = await apiJson("/api/ai/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: pid,
        base_url: $("llmBaseUrlInput").value.trim(),
        model: $("aiModelInput").value.trim(),
        api_key: $("aiApiKeyInput").value.trim(),
      }),
    });
    $("llmStatusBar").textContent = res.ok ? `✅ ${res.message}` : `❌ ${res.message}`;
    showToast(res.ok ? res.message : "连接测试未通过");
  }

  function renderAiAttachBar() {
    const bar = $("aiAttachBar");
    if (!bar) return;
    const pills = [];
    if (state.aiSelectedQuote) {
      pills.push(`<span class="badge badge-accent">📎 附带框选原文：${escHtml(state.aiSelectedQuote.slice(0, 26))}… <button type="button" class="mini-link-btn" style="padding:0 3px;" data-action="clear-ai-quote">✕</button></span>`);
    }
    if (state.aiRelayHandoff) {
      pills.push(`<span class="badge badge-success">🔁 接力交接单 #${state.aiRelayHandoff.id}（~100 tok 摘要，免全量历史）<button type="button" class="mini-link-btn" style="padding:0 3px;" data-action="clear-ai-relay">✕</button></span>`);
    }
    bar.innerHTML = pills.join("");
    bar.classList.toggle("hidden", !pills.length);
  }

  async function previewAiContext() {
    const q = ($("llmQuestionInput")?.value || "").trim() || state.aiSelectedQuote.slice(0, 60);
    if (!q) return showToast("请先输入临床问题再预览发送上下文");
    const box = $("aiContextPreviewBox");
    box.classList.remove("hidden");
    box.innerHTML = `<div style="color:var(--text-3);">正在本机 BGE 提纯压缩（0 云端 Token）...</div>`;
    try {
      const pack = await apiJson("/api/ai/preview-context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          book_id: state.bookId,
          pdf_page: state.aiSelectedQuote ? state.pdfPage : null,
          budget_mode: state.aiBudgetMode,
          selected_quote: state.aiSelectedQuote,
          handoff_id: state.aiRelayHandoff ? state.aiRelayHandoff.id : null,
          excluded_chunk_ids: Array.from(state.aiExcludedChunkIds),
        }),
      });
      if (pack.matched_figures && pack.matched_figures.length) {
        state.aiCurrentFigures = pack.matched_figures;
        renderAiFiguresStrip(pack.matched_figures, state.bookId);
      }
      const itemsHtml = (pack.evidence_items || []).map((it) => `
        <div style="padding:5px 7px;background:var(--bg-surface);border-radius:6px;border:1px solid var(--border);">
          <div style="display:flex;justify-content:space-between;font-weight:600;">
            <span>${escHtml(it.section_title)} · ${escHtml(it.page_label)}</span>
            <span style="color:var(--accent);font-family:var(--font-mono);">~${it.tokens} tok</span>
          </div>
          <div style="color:var(--text-2);margin-top:2px;">${escHtml(it.snippet)}</div>
        </div>`).join("");
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <strong style="color:var(--accent);">预估发送：~${pack.estimated_input_tokens} Tokens（较原始全章+历史节省约 ${pack.saved_pct}%）</strong>
          <button type="button" class="mini-link-btn" data-action="close-ai-preview">收起</button>
        </div>
        ${pack.handoff_summary ? `<div style="color:var(--success);font-weight:600;">${escHtml(pack.handoff_summary)}</div>` : ""}
        ${itemsHtml || `<div style="color:var(--text-3);">无额外检索片段</div>`}`;
    } catch (err) {
      box.innerHTML = `<div style="color:var(--danger);">预览失败：${escHtml(err.message)}</div>`;
    }
  }

  function normalizeFigLabelKey(lbl) {
    return String(lbl || "").replace(/\s+/g, "").replace(/[－—–]/g, "-").replace(/（续）|\(续\)/g, "").toUpperCase();
  }

  const NOISE_META_SECTIONS_JS = new Set(["版权", "前言", "目录", "Contents", "序", "序言", "译者序", "出版说明"]);
  const COMMON_CLINICAL_STOP_BIGRAMS_JS = new Set([
    "骨折", "治疗", "患者", "手术", "临床", "方法", "一般", "需要", "可以", "以及", "进行", "如果", "出现",
    "通常", "应该", "可能", "包括", "采用", "主要", "明显", "建议", "考虑", "注意", "检查", "复位", "固定",
    "损伤", "关节", "严重", "部分", "或者", "因为", "因此", "对于", "选择", "应用", "使用", "评估", "处理",
  ]);

  function compareSemverStr(a, b) {
    const pa = String(a || "0.0.0").split(".").map((x) => parseInt(x, 10) || 0);
    const pb = String(b || "0.0.0").split(".").map((x) => parseInt(x, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) < (pb[i] || 0) ? -1 : 1;
    }
    return 0;
  }

  function isLegacyNativeIpadBackend() {
    const nat = window.__AO_NATIVE_IPAD__;
    if (!nat || !nat.standalone) return false;
    return compareSemverStr(nat.version || "0.0.0", "7.3.3") < 0;
  }

  function isNoiseTocOrMetaChunk(it) {
    if (!it) return true;
    const ctype = String(it.chunk_type || "body");
    if (ctype === "front_meta" || ctype === "reference" || ctype === "toc") return true;
    const sec = String(it.section_title || "").trim();
    if (NOISE_META_SECTIONS_JS.has(sec)) return true;
    const ch = String(it.chapter_title || "").trim();
    if (NOISE_META_SECTIONS_JS.has(ch)) return true;
    const pp = parseInt(it.pdf_page, 10) || 0;
    const txt = String(it.clean_full_text || it.clean_summary_text || it.text || "").trim();
    if (pp > 0 && pp <= 29 && /^第\s*\d+\s*卷.*目录/.test(txt)) return true;
    return false;
  }

  function extractCjkBigrams(str) {
    const s = String(str || "").replace(/[^\u4e00-\u9fff]/g, "");
    const out = new Set();
    for (let i = 0; i + 1 < s.length; i++) out.add(s.slice(i, i + 2));
    return out;
  }

  function extractDistinctBigrams(str, excludeSet = null) {
    const raw = extractCjkBigrams(str);
    const out = new Set();
    for (const bg of raw) {
      if (COMMON_CLINICAL_STOP_BIGRAMS_JS.has(bg)) continue;
      if (excludeSet && excludeSet.has(bg)) continue;
      out.add(bg);
    }
    return out;
  }

  function bigramOverlapScore(aSet, bText) {
    if (!aSet || !aSet.size || !bText) return 0;
    const bSet = extractCjkBigrams(bText);
    let cnt = 0;
    for (const bg of aSet) {
      if (bSet.has(bg)) cnt += 1;
    }
    return cnt;
  }

  function findMentionedBookIdInText(rawText) {
    const books = state.books || [];
    const ms = String(rawText || "").match(/《([^》]{2,40})》/g);
    if (!ms || !ms.length) return null;
    for (let i = ms.length - 1; i >= 0; i--) {
      const inner = ms[i].slice(1, -1).trim();
      if (!inner) continue;
      const exact = books.find((b) => (b.title || "").trim() === inner);
      if (exact) return exact.book_id;
      const cleanInner = inner.replace(/…$/, "");
      const partial = books.find((b) => (b.title || "").includes(cleanInner) || cleanInner.includes((b.title || "").slice(0, 6)));
      if (partial) return partial.book_id;
    }
    return null;
  }

  function resolveCitationToPdfPage(bookId, num, citeKind, citedPages = [], pageBboxes = {}, legacyNativePdfMode = false) {
    const b = getBookInfoById(bookId);
    const off = getBookOffsetById(bookId);
    const tot = (b && b.total_pages) || state.totalPages || 750;
    const clamp = (p) => Math.max(1, Math.min(tot, p));
    if (citeKind === "pdf") return clamp(num);
    // 旧版 v7.3.2 原生 iPad Swift 会把 pdf_page 直接拼成「第 N 页」，严禁再加 page_offset！
    if (legacyNativePdfMode && citeKind === "page_zh") return clamp(num);
    if (off > 0) {
      if (citeKind === "page_zh") {
        const citedSet = new Set((citedPages || []).map((x) => parseInt(x, 10)).filter((x) => !isNaN(x)));
        if (citedSet.has(num) || (pageBboxes && Array.isArray(pageBboxes[String(num)]) && pageBboxes[String(num)].length > 0)) {
          return clamp(num);
        }
      }
      if (num <= Math.max(1, tot - off)) return clamp(num + off);
    }
    return clamp(num);
  }

  function formatEvidenceTagText(ev, multiBook) {
    const pgLbl = ev.page_label || formatPageLabel(ev.pdf_page, ev.book_page, getBookOffsetById(ev.book_id));
    if (multiBook) return `📖 ${shortBookTitle(ev.book_id, ev.book_title)} · ${pgLbl}`;
    return `📍 ${pgLbl}`;
  }

  function replaceEvTokensForLivePreview(rawText, evidences, multiBook) {
    if (!evidences || !evidences.length) return rawText;
    const evMap = new Map();
    evidences.forEach((ev, idx) => {
      const rid = String(ev.ref_id || `E${idx + 1}`).toUpperCase();
      evMap.set(rid, ev);
    });
    return String(rawText || "").replace(/\[(?:依据\s*|#\s*)?(E\d{1,2})(?:\s*[,，、/|\-:\s][^\]]*)?\]/gi, (m, k) => {
      const ev = evMap.get(String(k).toUpperCase());
      if (!ev) return m;
      return `[${multiBook ? shortBookTitle(ev.book_id, ev.book_title) + " · " : ""}${ev.page_label || formatPageLabel(ev.pdf_page, ev.book_page, getBookOffsetById(ev.book_id))}]`;
    });
  }

  function linkifyInlineAiTokens(safeHtml, bookId, opts = {}) {
    const defaultBid = bookId || state.bookId;
    const evidences = Array.isArray(opts.evidences) ? opts.evidences : [];
    const actionName = opts.actionName || "ai-jump-page";
    const citedPages = Array.isArray(opts.citedPages) ? opts.citedPages : [];
    const pageBboxes = opts.pageBboxes || {};
    const legacyNativePdfMode = Boolean(opts.legacyNativePdfMode);
    const queryBigrams = opts.query ? extractCjkBigrams(opts.query) : null;
    const uniqEvBooks = new Set(evidences.map((e) => e && e.book_id).filter(Boolean));
    const multiBook = Boolean(opts.multiBook) || uniqEvBooks.size > 1;
    const evMap = new Map();
    evidences.forEach((ev, idx) => {
      if (!ev) return;
      evMap.set(String(ev.ref_id || `E${idx + 1}`).toUpperCase(), ev);
    });

    const plainLine = String(safeHtml || "").replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/gi, "");
    const lineBigrams = extractCjkBigrams(plainLine);
    const lineDistinctBigrams = extractDistinctBigrams(plainLine, queryBigrams);

    const findBestDistinctEvidence = (excludeEv = null) => {
      let bestAlt = null, bestOv = 0;
      for (const alt of evidences) {
        if (!alt || alt === excludeEv) continue;
        const ov = bigramOverlapScore(lineDistinctBigrams, `${alt.section_title || ""} ${alt.subheading || ""} ${alt.snippet || alt.text || ""}`);
        if (ov > bestOv) { bestOv = ov; bestAlt = alt; }
      }
      return { bestAlt, bestOv };
    };

    // 单遍占位符隔离，彻底杜绝多轮正则导致的 <button> 嵌套 <button>
    const stash = [];
    const stashHtml = (btnHtml) => {
      const token = `\u0000AOPILL_${stash.length}\u0000`;
      stash.push(btnHtml);
      return token;
    };

    const mkEvPill = (ev, overrideText = null) => {
      // 高区分度特征实词交叉校验（剔除查询词本身与常见泛词）：彻底防止大模型偶发张冠李戴
      let chosen = ev;
      if (evidences.length >= 2 && lineDistinctBigrams.size >= 4) {
        const curDistOv = bigramOverlapScore(lineDistinctBigrams, `${ev.section_title || ""} ${ev.subheading || ""} ${ev.snippet || ev.text || ""}`);
        const { bestAlt, bestOv } = findBestDistinctEvidence(ev);
        const stronglyBetter = bestAlt && (
          (curDistOv <= 1 && bestOv >= 5) ||
          (curDistOv >= 2 && bestOv >= Math.max(6, curDistOv * 3))
        );
        if (stronglyBetter) chosen = bestAlt;
      }
      const bid = escHtml(chosen.book_id || defaultBid);
      const pdfP = parseInt(chosen.pdf_page, 10) || 1;
      const bbs = escHtml(JSON.stringify(Array.isArray(chosen.bboxes) ? chosen.bboxes : []));
      const lbl = escHtml(chosen.subheading || chosen.section_title || "AI 循证定位页");
      const cid = escHtml(chosen.chunk_id ? `${chosen.book_id || defaultBid}:${chosen.chunk_id}` : "");
      const disp = overrideText && chosen === ev ? overrideText : formatEvidenceTagText(chosen, multiBook);
      const tip = `点击在右侧定位《${chosen.book_title || shortBookTitle(chosen.book_id)}》${chosen.page_label || ""}（${chosen.subheading || chosen.section_title || "原书段落"}）`;
      return stashHtml(`<button type="button" class="ai-page-pill" data-action="${escHtml(actionName)}" data-book-id="${bid}" data-page="${pdfP}" data-bboxes="${bbs}" data-label="${lbl}" data-chunk-id="${cid}" title="${escHtml(tip)}">${escHtml(disp)}</button>`);
    };

    const pickBestEvidenceByPage = (ctxBid, num, citeKind) => {
      if (!evidences.length) return null;
      const pool = ctxBid ? evidences.filter((e) => e.book_id === ctxBid) : evidences;
      const matchFn = (e) => {
        const off = getBookOffsetById(e.book_id);
        const ePdf = parseInt(e.pdf_page, 10);
        const eBp = e.book_page !== null && e.book_page !== undefined ? parseInt(e.book_page, 10) : (off > 0 && ePdf > off ? ePdf - off : null);
        if (citeKind === "pdf") return ePdf === num;
        if (legacyNativePdfMode && citeKind === "page_zh") return ePdf === num || (off > 0 && eBp === num);
        if (citeKind === "printed") return off > 0 ? eBp === num : ePdf === num;
        return (off > 0 ? eBp === num : ePdf === num) || ePdf === num;
      };
      let cands = pool.filter(matchFn);
      if (!cands.length && ctxBid) cands = evidences.filter(matchFn);
      if (!cands.length) return null;
      if (cands.length === 1) return cands[0];
      let best = cands[0], bestOv = -1;
      for (const c of cands) {
        const ov = bigramOverlapScore(lineDistinctBigrams.size ? lineDistinctBigrams : lineBigrams, `${c.section_title || ""} ${c.subheading || ""} ${c.snippet || c.text || ""}`);
        if (ov > bestOv) { bestOv = ov; best = c; }
      }
      return best;
    };

    const mkFallbackPagePill = (rawOffset, numStr, displayTxt, citeKind) => {
      const n = parseInt(numStr, 10);
      if (isNaN(n) || n < 1) return displayTxt;
      const beforeTxt = s.slice(0, rawOffset);
      const explicitBid = findMentionedBookIdInText(beforeTxt.slice(-90));
      const matchedEv = pickBestEvidenceByPage(explicitBid || (multiBook ? null : defaultBid), n, citeKind);
      if (matchedEv) {
        // 旧版 iPad 返回的 raw「第 639 页」统一美化校准为「原书 P.611」或「书名 · 页码」
        return mkEvPill(matchedEv, (legacyNativePdfMode || multiBook) ? formatEvidenceTagText(matchedEv, multiBook) : displayTxt);
      }
      // 幻觉页码 / 正文内部交叉引用页码（如 2541）兜底重锚定：按高区分度特征词找到真正包含该医学事实的证据页
      if (evidences.length >= 1 && lineDistinctBigrams.size >= 4) {
        const { bestAlt, bestOv } = findBestDistinctEvidence(null);
        if (bestAlt && bestOv >= 4) {
          return mkEvPill(bestAlt, formatEvidenceTagText(bestAlt, multiBook));
        }
      }
      const targetBid = explicitBid || defaultBid;
      const pdfP = resolveCitationToPdfPage(targetBid, n, citeKind, citedPages, pageBboxes, legacyNativePdfMode);
      const bbs = escHtml(JSON.stringify((pageBboxes && pageBboxes[String(pdfP)]) || []));
      const dispTxt = legacyNativePdfMode ? formatPageLabel(pdfP, null, getBookOffsetById(targetBid)) : displayTxt;
      return stashHtml(`<button type="button" class="ai-page-pill" data-action="${escHtml(actionName)}" data-book-id="${escHtml(targetBid)}" data-page="${pdfP}" data-bboxes="${bbs}" data-label="AI 循证定位页" title="点击跳转至《${escHtml(shortBookTitle(targetBid))}》对应页">${escHtml(dispTxt)}</button>`);
    };

    const resolveFigureBookId = (cleanLbl, matchOffset) => {
      const normKey = normalizeFigLabelKey(cleanLbl);
      // 1. 优先在当前证据原文中查找提及该图号的教材
      for (const ev of evidences) {
        const txt = `${ev.subheading || ""} ${ev.snippet || ev.text || ""}`;
        if (normalizeFigLabelKey(txt).includes(normKey) && ev.book_id) return ev.book_id;
      }
      // 2. 在当前检索图谱与 AI 匹配图谱中查找真实所属教材
      const figPools = [
        ...(Array.isArray(state.lastSearchData?.related_figures) ? state.lastSearchData.related_figures : []),
        ...(Array.isArray(state.aiCurrentFigures) ? state.aiCurrentFigures : []),
      ];
      for (const fg of figPools) {
        if (normalizeFigLabelKey(fg.label) === normKey && fg.book_id) return fg.book_id;
      }
      // 3. 回退行内显式书名或默认教材
      return findMentionedBookIdInText(s.slice(Math.max(0, matchOffset - 90), matchOffset)) || defaultBid;
    };

    let s = String(safeHtml || "");

    // 1. 精确证据锚点 [E1] / [E1, E2] / [E1 | 原书 P.497]，同时吞并紧跟的同页冗余括号如 [E1][原书 P.497]
    s = s.replace(/\[(?:依据\s*|#\s*)?(E\d{1,2}(?:\s*[,，、/]\s*E\d{1,2})*)(?:\s*[|,，、:\-]\s*[^\]]*)?\](?:\s*[\[\(（]\s*(?:原书\s*)?(?:P\.?\s*\d{1,4}|第\s*\d{1,4}\s*页)\s*[\]\)）])?/gi, (m, idsRaw) => {
      const ids = String(idsRaw).split(/\s*[,，、/]\s*/).map((x) => x.trim().toUpperCase()).filter(Boolean);
      const rendered = [];
      for (const id of ids) {
        const ev = evMap.get(id);
        if (ev) rendered.push(mkEvPill(ev));
      }
      return rendered.length ? rendered.join("") : m;
    });

    // 2. 图/表编号跨书精准定位（如图16-9、图57-103、表57-11）
    s = s.replace(/([图表]\s*\d+[-－—.]\d+(?:[-－—.]\d+)?)([A-Za-z]?)/g, (m, baseLbl, sub, offset) => {
      const cleanLbl = baseLbl.replace(/\s+/g, "").replace(/[－—–]/g, "-");
      const targetBid = resolveFigureBookId(cleanLbl, offset);
      return stashHtml(`<button type="button" class="ai-fig-pill" data-action="ai-open-xref" data-book-id="${escHtml(targetBid)}" data-label="${escHtml(cleanLbl)}" title="点击查看《${escHtml(shortBookTitle(targetBid))}》高清插图 ${escHtml(cleanLbl)}">🖼️ ${m}</button>`);
    });

    // 3. 显式 PDF 页码（永不叠加 page_offset）
    s = s.replace(/\[?\s*PDF\s*(?:第\s*)?(?:P\.?\s*)?(\d{1,4})\s*页?\s*\]?/gi, (m, n1, offset) => mkFallbackPagePill(offset, n1, m, "pdf"));

    // 4. 传统印刷页 / 中文页码标签兜底
    s = s.replace(/\[(?:原书\s*)?P\.?\s*(\d{1,4})(?:\s*[-~～—,，、]\s*(?:原书\s*)?P?\.?\s*(\d{1,4}))?\]/gi, (m, n1, n2, offset) => {
      if (n2) return `${mkFallbackPagePill(offset, n1, `[P.${n1}]`, "printed")}${mkFallbackPagePill(offset, n2, `[P.${n2}]`, "printed")}`;
      return mkFallbackPagePill(offset, n1, m, "printed");
    });
    s = s.replace(/[\(（]\s*(?:原书\s*)?P\.?\s*(\d{1,4})\s*[\)）]/gi, (m, n1, offset) => mkFallbackPagePill(offset, n1, m, "printed"));
    s = s.replace(/\[?\s*第\s*(\d{1,4})(?:\s*[-~～—]\s*(\d{1,4}))?\s*页\s*\]?/g, (m, n1, n2, offset) => {
      if (n2) return `${mkFallbackPagePill(offset, n1, `第 ${n1} 页`, "page_zh")}–${mkFallbackPagePill(offset, n2, `第 ${n2} 页`, "page_zh")}`;
      return mkFallbackPagePill(offset, n1, m, "page_zh");
    });
    s = s.replace(/(?<![A-Za-z0-9>"])P\.\s*(\d{1,4})(?!\d)/g, (m, n1, offset) => mkFallbackPagePill(offset, n1, m, "printed"));

    // 5. 结构化术前标签三色高亮
    s = s.replace(/【核心\/指征】/g, '<span class="htag-core">【核心/指征】</span>');
    s = s.replace(/【入路\/技术】/g, '<span class="htag-tech">【入路/技术】</span>');
    s = s.replace(/【陷阱\/警示】/g, '<span class="htag-warn">【陷阱/警示】</span>');

    // 6. 一次性还原所有占位按钮（确保零嵌套）
    return s.replace(/\u0000AOPILL_(\d+)\u0000/g, (_, idx) => stash[parseInt(idx, 10)] || "");
  }

  function renderRichAiHtml(rawText, bookId = state.bookId, opts = {}) {
    if (!rawText) return "";
    const lines = String(rawText).replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let inUl = false;
    const closeUl = () => { if (inUl) { out.push("</ul>"); inUl = false; } };
    const formatInline = (ln) => {
      let s = escHtml(ln);
      s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      s = linkifyInlineAiTokens(s, bookId, opts);
      return s;
    };
    for (const rawLine of lines) {
      const ln = rawLine.trim();
      if (!ln) { closeUl(); continue; }
      const hMatch = ln.match(/^#{1,4}\s+(.+)$/);
      if (hMatch) {
        closeUl();
        out.push(`<h4>${formatInline(hMatch[1])}</h4>`);
        continue;
      }
      const bMatch = ln.match(/^[-*•]\s+(.+)$/);
      if (bMatch) {
        if (!inUl) { out.push("<ul>"); inUl = true; }
        out.push(`<li>${formatInline(bMatch[1])}</li>`);
        continue;
      }
      closeUl();
      out.push(`<p>${formatInline(ln)}</p>`);
    }
    closeUl();
    return out.join("");
  }

  function renderAiFiguresStrip(figures, bookId = state.bookId) {
    const box = $("aiAnswerFiguresBox");
    if (!box) return;
    if (!figures || !figures.length) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    const bid = escHtml(bookId || state.bookId);
    box.classList.remove("hidden");
    box.innerHTML = `
      <div style="font-size:12px;font-weight:700;color:var(--accent);margin-bottom:4px;">🖼️ 本书配套高清原图（点击放大查看 / 跳转原书页）</div>
      <div class="ai-fig-strip">
        ${figures.map((f) => `
          <div class="ai-fig-thumb-card" data-action="open-lightbox" data-book-id="${bid}" data-fig-id="${f.fig_id}" data-page="${f.pdf_page}" data-cap="${escHtml(f.label + " " + (f.caption || ""))}">
            <img loading="lazy" src="${escHtml(f.thumb_url || figureThumbUrl(bookId, f.fig_id, 160))}" alt="${escHtml(f.label)}" />
            <div class="ai-fig-thumb-cap"><strong>${escHtml(f.label)}</strong> · ${escHtml(formatPageLabel(f.pdf_page, f.book_page, getBookOffsetById(bookId)))}<br/>${escHtml(f.caption || "")}</div>
          </div>`).join("")}
      </div>`;
  }

  function renderAiDiagramBox(svgStr, title = "", bookId = state.bookId) {
    const box = $("aiAnswerDiagramBox");
    if (!box) return;
    if (!svgStr) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    const dataUrl = svgToDataUrl(svgStr);
    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="ai-diagram-card" data-action="open-current-diagram-lightbox" data-title="${escHtml(title || "AI 临床示意图")}" data-book-id="${escHtml(bookId)}">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
          <strong style="color:var(--accent);">🎨 AI 生成临床教学示意图（点击全屏高清查看 / 下载 PNG）</strong>
          <span class="badge badge-accent">点击放大 ↗</span>
        </div>
        <img src="${dataUrl}" alt="${escHtml(title || "AI临床示意图")}" />
      </div>`;
  }

  function openSvgDiagramLightbox(svgStr, title = "AI 临床教学示意图", pdfPage = null, bookId = state.bookId) {
    if (!svgStr) return;
    const dataUrl = svgToDataUrl(svgStr);
    state.lightboxItem = { mode: "svg", svgStr, dataUrl, pdfPage, bookId, cap: title };
    $("lightboxImg").src = dataUrl;
    $("lightboxCap").textContent = `${title}（AI 矢量示意图 · 支持导出高清 PNG 或存为读片抽认卡）`;
    $("lightboxJumpBtn")?.classList.toggle("hidden", !pdfPage);
    $("lightboxPinBtn")?.classList.toggle("hidden", !pdfPage);
    $("lightboxDownloadBtn")?.classList.remove("hidden");
    $("figLightbox").classList.remove("hidden");
  }

  function openTextbookFigureLightbox(bookId, figId, pdfPage, cap, ctxSummary = "") {
    const hdUrl = figureThumbUrl(bookId, figId, 230);
    state.lightboxItem = { mode: "figure", bookId, figId, pdfPage, cap, hdUrl };
    $("lightboxImg").src = hdUrl;
    $("lightboxCap").textContent = ctxSummary && !String(cap || "").includes(ctxSummary.slice(0, 16))
      ? `${cap || ""}\n📖 正文关联导读：${ctxSummary}`
      : (cap || "");
    $("lightboxJumpBtn")?.classList.toggle("hidden", !pdfPage);
    $("lightboxPinBtn")?.classList.toggle("hidden", !pdfPage);
    $("lightboxDownloadBtn")?.classList.add("hidden");
    $("figLightbox").classList.remove("hidden");
  }

  async function generateAiDiagram(opts = {}) {
    const q = (opts.query || $("llmQuestionInput")?.value || "").trim();
    if (!q) return showToast("请先输入临床问题再生成示意图");
    const ansCtx = opts.answerText !== undefined ? opts.answerText : state.aiCurrentRawAnswer;
    const hid = opts.handoffId !== undefined ? opts.handoffId : state.aiCurrentHandoffId;
    const btn = $("genAiDiagramBtn");
    if (btn) { btn.disabled = true; btn.textContent = "🎨 正在绘制临床示意图..."; }
    const box = $("aiAnswerDiagramBox");
    if (box) {
      box.classList.remove("hidden");
      box.innerHTML = `<div class="ai-answer-box" style="color:var(--accent);text-align:center;">🎨 正在由当前 AI 模型绘制中文骨科临床示意图（约 5–12 秒）...</div>`;
    }
    try {
      await saveAiConfigFromUI(true);
      const res = await apiJson("/api/ai/generate-diagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          answer_text: ansCtx || "",
          book_id: state.bookId,
          handoff_id: hid || null,
          provider: state.aiActiveProvider,
          base_url: $("llmBaseUrlInput").value.trim(),
          model: $("aiModelInput").value.trim(),
          api_key: $("aiApiKeyInput").value.trim(),
        }),
      });
      if (res.ok && res.svg) {
        state.aiCurrentDiagramSvg = res.svg;
        renderAiDiagramBox(res.svg, q, state.bookId);
        saveCurrentBookAiSession();
        if (hid) loadAiHandoffs();
        showToast("已生成临床教学示意图，点击图片可全屏查看");
      }
    } catch (err) {
      if (box) box.innerHTML = `<div class="ai-answer-box" style="color:var(--danger);">示意图生成失败：${escHtml(err.message)}</div>`;
      showToast(`示意图生成失败：${err.message}`, 3200);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "🎨 生成临床示意图"; }
    }
  }

  function openCrossBookCompareModal(questionOverride = "") {
    const q = (questionOverride || $("llmQuestionInput")?.value || "").trim();
    if (!q) return showToast("请先输入或选择一个临床问题再跨书对比");
    const others = (state.books || []).filter((b) => b.book_id !== state.bookId);
    if (!others.length) return showToast("书架目前仅有 1 本书，导入更多教材后即可跨教材对比同一问题", 3000);
    $("editModalTitle").textContent = "🔀 选择另一本教材对比同一临床问题";
    $("editModalBody").innerHTML = `
      <div style="font-size:13px;color:var(--text-2);">将问题 <strong>「${escHtml(q)}」</strong> 带入所选教材的独立 AI 工作台，立即对比两本权威经典的手术入路或分型观点：</div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${others.map((b) => `
          <button type="button" class="track-sec-btn cross-book-pick-btn" data-bid="${escHtml(b.book_id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:14px;">《${escHtml(b.title)}》</strong>
              <span class="badge badge-accent">${escHtml(b.category || "未分类")}</span>
            </div>
            <div style="font-size:12px;color:var(--text-3);">${b.total_pages || 0} 页 · ${b.total_figures || 0} 张高清图谱</div>
          </button>`).join("")}
      </div>`;
    openModal("editModal");
    $("editModalBody").querySelectorAll(".cross-book-pick-btn").forEach((btn) => {
      btn.onclick = async () => {
        const targetBid = btn.dataset.bid;
        closeModals();
        await selectBook(targetBid, null, state.mode === "library" ? "reader" : state.mode);
        await openAiModal("", q);
        previewAiContext();
        showToast(`已切换至《${state.bookMeta?.title || targetBid}》，可直接点击发送提问对比观点`, 3000);
      };
    });
  }

  function exportBookHandoffsMarkdown() {
    if (!state.aiHandoffs.length) return showToast("本书暂无已保存的临床专题卡");
    const bTitle = state.bookMeta?.title || state.bookId;
    const off = getBookOffsetById(state.bookId);
    const lines = [
      `# 《${bTitle}》临床专题术前速查讲义`,
      ``,
      `> 导出时间：${new Date().toLocaleString()} · 共 ${state.aiHandoffs.length} 个临床专题`,
      ``,
    ];
    state.aiHandoffs.forEach((h, idx) => {
      const pgs = (h.cited_pages || []).map((p) => formatPageLabel(p, null, off)).join("、");
      lines.push(`## ${idx + 1}. ${h.question}`);
      if (pgs) lines.push(`- **原书页码锚点**：${pgs}`);
      if (h.figures && h.figures.length) lines.push(`- **配套手术插图**：${h.figures.map((f) => `${f.label} (${formatPageLabel(f.pdf_page, f.book_page, off)})`).join("、")}`);
      lines.push(``);
      (h.digest_bullets || []).forEach((b) => lines.push(`- ${b}`));
      if (h.full_answer) {
        lines.push(``);
        lines.push(`### 详细解析`);
        lines.push(h.full_answer);
      }
      lines.push(``);
      lines.push(`---`);
      lines.push(``);
    });
    const mdContent = lines.join("\n");
    if (window.webkit?.messageHandlers?.aoNative) {
      downloadDataUrlOrWeb(`${bTitle}_临床专题速查讲义.md`, textToBase64DataUrl(mdContent));
    } else {
      const blob = new Blob([mdContent], { type: "text/markdown;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${bTitle}_临床专题速查讲义.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }
    showToast("已导出本书临床专题速查讲义 (.md)");
  }

  async function checkLocalLlm() {
    const baseUrl = $("llmBaseUrlInput").value.trim() || "http://127.0.0.1:1234/v1";
    const st = await apiJson(`/api/local-llm/status?base_url=${encodeURIComponent(baseUrl)}`);
    if (st.online) { $("llmBaseUrlInput").value = st.base_url; $("llmStatusBar").textContent = `✅ 本机离线模型在线：${(st.models || []).slice(0, 2).join(", ")}`; $("startLmsBtn").classList.add("hidden"); }
    else { $("llmStatusBar").textContent = "未检测到本机 LM Studio / Ollama（可切换上方 DeepSeek / Gemini / ChatGPT 或启动本机模型）"; $("startLmsBtn").classList.toggle("hidden", !st.has_lms_cli); }
  }

  async function askLocalLlm() {
    const q = $("llmQuestionInput").value.trim();
    if (!q) return showToast("请输入临床问题");
    await saveAiConfigFromUI(true);
    const activeBid = state.bookId;
    const box = $("llmAnswerBox");
    box.textContent = "正在本机 BGE 提纯压缩并匹配本书高清插图...";
    $("aiLastUsageBar").textContent = "";
    state.aiCurrentRawAnswer = "";
    state.aiCurrentFigures = [];
    state.aiCurrentDiagramSvg = "";
    state.aiCurrentPageBboxes = {};
    state.aiCurrentEvidences = [];
    state.aiCurrentHandoffId = null;
    renderAiDiagramBox("", "", activeBid);
    renderAiFiguresStrip([], activeBid);

    const resp = await fetch("/api/ai/ask/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: q,
        book_id: activeBid,
        pdf_page: state.aiSelectedQuote ? state.pdfPage : null,
        provider: state.aiActiveProvider,
        base_url: $("llmBaseUrlInput").value.trim(),
        model: $("aiModelInput").value.trim(),
        api_key: $("aiApiKeyInput").value.trim(),
        budget_mode: state.aiBudgetMode,
        selected_quote: state.aiSelectedQuote,
        handoff_id: state.aiRelayHandoff ? state.aiRelayHandoff.id : null,
        excluded_chunk_ids: Array.from(state.aiExcludedChunkIds),
        auto_save_handoff: true,
      }),
    });
    if (!resp.ok) {
      let detail = `HTTP ${resp.status}`;
      try { const j = await resp.json(); detail = j.detail || detail; } catch (_) {}
      box.textContent = `答疑失败：${detail}`;
      return;
    }
    const reader = resp.body.getReader(), dec = new TextDecoder("utf-8");
    let rawAcc = "", buf = "", receivedServerEvidences = false;
    box.textContent = "";
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop() || "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const p = line.slice(5).trim(); if (p === "[DONE]") break;
        try {
          const obj = JSON.parse(p);
          if (obj.meta) {
            state.aiCurrentFigures = obj.meta.figures || [];
            state.aiCurrentPageBboxes = obj.meta.page_bboxes || {};
            if (Array.isArray(obj.meta.evidences) && obj.meta.evidences.length) {
              state.aiCurrentEvidences = obj.meta.evidences;
              receivedServerEvidences = true;
            }
            renderAiFiguresStrip(state.aiCurrentFigures, activeBid);
          }
          if (obj.error) { box.textContent += `\n\n[提示] ${obj.error}`; return; }
          if (obj.token) {
            rawAcc += obj.token;
            const visible = rawAcc.split("---HANDOFF---")[0];
            box.textContent = replaceEvTokensForLivePreview(visible, state.aiCurrentEvidences, false);
            box.parentElement.scrollTop = box.parentElement.scrollHeight;
          }
          if (obj.figures && obj.figures.length) {
            state.aiCurrentFigures = obj.figures;
            renderAiFiguresStrip(obj.figures, activeBid);
          }
          if (obj.usage) {
            const u = obj.usage;
            $("aiLastUsageBar").innerHTML = `<span>本次消耗：输入 ${u.prompt_tokens} + 输出 ${u.completion_tokens} = <strong>${u.total_tokens} Tokens</strong></span><span style="color:var(--success);">本机预提纯已省 ~${u.saved_pct}%</span>`;
          }
          if (obj.handoff) {
            state.aiCurrentHandoffId = obj.handoff.id;
            state.aiRelayHandoff = obj.handoff;
            renderAiAttachBar();
            loadAiHandoffs();
            showToast("已沉淀为本书「临床专题卡」（可继续低消耗追问）", 2400);
          }
        } catch (_) {}
      }
    }
    const cleanBody = rawAcc.split("---HANDOFF---")[0].trim();
    state.aiCurrentRawAnswer = cleanBody;
    const legacyPdf = !receivedServerEvidences && isLegacyNativeIpadBackend();
    if (!receivedServerEvidences && cleanBody && isLegacyNativeIpadBackend()) {
      try {
        const sRes = await apiJson("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q, book_id: activeBid, book_ids: [activeBid], top_k: 20 }),
        });
        state.aiCurrentEvidences = collectAllSearchEvidencesForVerification(sRes, [activeBid], 24);
      } catch (_) {}
    }
    if (cleanBody) {
      box.innerHTML = renderRichAiHtml(cleanBody, activeBid, {
        evidences: state.aiCurrentEvidences,
        pageBboxes: state.aiCurrentPageBboxes,
        legacyNativePdfMode: legacyPdf,
        query: q,
      });
    }
    saveCurrentBookAiSession();

    // 若用户主动询问示意图/流程图/步骤图，自动触发矢量临床示意图绘制
    if (cleanBody && /(示意图|流程图|步骤图|解剖图|结构图|图解)/.test(q)) {
      generateAiDiagram({ query: q, answerText: cleanBody, handoffId: state.aiCurrentHandoffId });
    }
  }

  async function loadAiHandoffs() {
    const q = ($("aiHandoffSearchInput")?.value || "").trim();
    try {
      const data = await apiJson(`/api/ai/handoffs?book_id=${encodeURIComponent(state.bookId)}&q=${encodeURIComponent(q)}`);
      state.aiHandoffs = data.handoffs || [];
      state.aiHandoffStats = data.stats || { total_count: 0, total_tokens: 0, est_saved_tokens: 0 };
      const st = state.aiHandoffStats;
      if ($("aiCumulativeBadge")) {
        $("aiCumulativeBadge").textContent = String(st.total_count || 0);
      }
      renderAiHandoffsList();
    } catch (_) {}
  }

  function renderAiHandoffsList() {
    const box = $("aiHandoffList");
    if (!box) return;
    const bTitle = state.bookMeta?.title || state.bookId;
    if (!state.aiHandoffs.length) {
      box.innerHTML = `<div style="color:var(--text-3);font-size:12.5px;padding:18px 8px;text-align:center;">《${escHtml(bTitle)}》暂无临床专题卡。<br/>提问后将自动提炼【核心/指征 · 入路/技术 · 陷阱/警示】三色速查卡，并附带原书插图、可点页码，支持连续追问、一键转带图抽认卡与跨书对比。</div>`;
      return;
    }
    const off = getBookOffsetById(state.bookId);
    box.innerHTML = state.aiHandoffs.map((h) => {
      const isRelay = state.aiRelayHandoff && state.aiRelayHandoff.id === h.id;
      const legacyPdf = isLegacyNativeIpadBackend();
      const bulletsHtml = (h.digest_bullets || []).map((b) => `<li>${linkifyInlineAiTokens(escHtml(b), h.book_id, { citedPages: h.cited_pages || [], legacyNativePdfMode: legacyPdf, query: h.question || "" })}</li>`).join("");
      const citedList = (h.cited_pages && h.cited_pages.length) ? h.cited_pages.slice(0, 4) : (h.pdf_page ? [h.pdf_page] : []);
      const pgBtns = citedList.map((pp) => `<button type="button" class="ai-page-pill" data-action="ai-jump-page" data-book-id="${escHtml(h.book_id)}" data-page="${pp}">${escHtml(formatPageLabel(pp, null, off))}</button>`).join("");
      const figs = h.figures || [];
      const miniMedia = [];
      if (h.diagram_svg) {
        miniMedia.push(`<img class="handoff-mini-fig" src="${svgToDataUrl(h.diagram_svg)}" title="点击放大查看 AI 生成临床示意图" data-action="open-handoff-diagram" data-id="${h.id}" />`);
      }
      figs.slice(0, 3).forEach((f) => {
        miniMedia.push(`<img class="handoff-mini-fig" loading="lazy" src="${escHtml(f.thumb_url || figureThumbUrl(h.book_id, f.fig_id, 130))}" title="${escHtml(f.label + ' ' + (f.caption || ''))}" data-action="open-lightbox" data-book-id="${escHtml(h.book_id)}" data-fig-id="${f.fig_id}" data-page="${f.pdf_page}" data-cap="${escHtml(f.label + ' ' + (f.caption || ''))}" />`);
      });
      return `
        <div class="handoff-card${h.is_pinned ? " pinned" : ""}${isRelay ? " active-relay" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
            <strong style="font-size:12.5px;line-height:1.4;">${h.is_pinned ? "📌 " : ""}${escHtml(h.question)}</strong>
            <span class="badge" style="font-size:10.5px;">${escHtml(h.provider)} · ${h.total_tokens || 0}t</span>
          </div>
          ${pgBtns ? `<div style="display:flex;flex-wrap:wrap;gap:4px;">${pgBtns}</div>` : ""}
          ${bulletsHtml ? `<ul class="handoff-bullets">${bulletsHtml}</ul>` : ""}
          ${miniMedia.length ? `<div class="handoff-mini-figs">${miniMedia.join("")}</div>` : ""}
          <details style="font-size:11.5px;color:var(--text-3);">
            <summary style="cursor:pointer;">展开完整解析（0 Token 重看 · 页码/图号可点）</summary>
            <div class="ai-rich-prose" style="margin-top:6px;color:var(--text-2);font-size:12.5px;line-height:1.65;">${renderRichAiHtml(h.full_answer || "", h.book_id, { citedPages: h.cited_pages || [], legacyNativePdfMode: legacyPdf, query: h.question || "" })}</div>
          </details>
          <div class="handoff-actions">
            <div style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="mini-link-btn" style="padding:2px 5px;font-size:11.5px;" data-action="relay-handoff" data-id="${h.id}">${isRelay ? "追问中 ✓" : "💬 追问"}</button>
              <button type="button" class="mini-link-btn" style="padding:2px 5px;font-size:11.5px;" data-action="handoff-gen-diagram" data-id="${h.id}">${h.diagram_svg ? "🎨 看图" : "🎨 绘图"}</button>
              <button type="button" class="mini-link-btn" style="padding:2px 5px;font-size:11.5px;" data-action="handoff-cross-book" data-id="${h.id}">🔀 对比</button>
            </div>
            <div style="display:flex;gap:3px;flex-wrap:wrap;">
              <button type="button" class="mini-link-btn" style="padding:2px 5px;font-size:11.5px;" data-action="handoff-to-card" data-id="${h.id}" title="转存为带图 SRS 抽认卡">转卡</button>
              <button type="button" class="mini-link-btn" style="padding:2px 5px;font-size:11.5px;" data-action="handoff-to-note" data-id="${h.id}">存笔记</button>
              <button type="button" class="mini-link-btn" style="padding:2px 4px;font-size:11.5px;" data-action="pin-handoff" data-id="${h.id}" data-pinned="${h.is_pinned ? "1" : "0"}">${h.is_pinned ? "取消顶" : "顶"}</button>
              <button type="button" class="mini-link-btn" style="padding:2px 4px;font-size:11.5px;color:var(--danger);" data-action="delete-handoff" data-id="${h.id}">删</button>
            </div>
          </div>
        </div>`;
    }).join("");
  }

  async function createLocalHandoffForPage() {
    const q = ($("llmQuestionInput")?.value || "").trim() || `${state.currentSectionTitle || formatPageLabel(state.pdfPage, state.bookPage)} 核心要点交接`;
    const quote = state.aiSelectedQuote || state.marginNote || "";
    const bullets = [];
    if (quote) bullets.push(quote.slice(0, 95));
    else bullets.push(`定位锚点：${state.currentSectionTitle || "精读页"}（${formatPageLabel(state.pdfPage, state.bookPage)}）`);
    await apiJson("/api/ai/handoffs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        book_id: state.bookId,
        pdf_page: state.pdfPage,
        book_page: state.bookPage,
        section_title: state.currentSectionTitle,
        question: q,
        selected_quote: quote,
        digest_bullets: bullets,
        full_answer: quote || `本地 0-Token 书页锚点交接记录（${formatPageLabel(state.pdfPage, state.bookPage)}）。`,
        cited_pages: [state.pdfPage],
      }),
    });
    showToast("已保存 0-Token 快速阅览交接卡");
    loadAiHandoffs();
  }

  let importQueuePollTimer = null;

  function guessCategoryFromFilename(title) {
    const t = String(title || "");
    if (/关节|髋|膝|置换/.test(t)) return "关节外科";
    if (/脊柱|颈椎|腰椎|胸椎/.test(t)) return "脊柱外科";
    if (/运动|韧带|半月板|关节镜/.test(t)) return "运动医学";
    if (/手|足|踝|显微|皮瓣/.test(t)) return "手足显微";
    if (/AO|骨折|创伤/.test(t)) return "创伤骨科";
    return $("importCategorySelect")?.value || "未分类";
  }

  function addFilesToImportStaging(fileList) {
    const files = Array.from(fileList || []);
    let added = 0;
    for (const f of files) {
      if (!f.name || !f.name.toLowerCase().endsWith(".pdf")) continue;
      const dup = state.importStagedFiles.some((x) => x.file.name === f.name && x.file.size === f.size);
      if (dup) continue;
      const stem = f.name.replace(/\.pdf$/i, "").trim();
      state.importStagedFiles.push({
        uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file: f,
        title: stem,
        category: guessCategoryFromFilename(stem),
      });
      added++;
    }
    if (added > 0) renderImportStagingList();
    else if (files.length > 0) showToast("请选择有效的 .pdf 文件（重复文件已自动去重）");
  }

  function renderImportStagingList() {
    const box = $("importStagingBox"), list = $("importStagingList"), titleEl = $("importStagingTitle");
    if (!box || !list) return;
    const items = state.importStagedFiles;
    box.classList.toggle("hidden", !items.length);
    if (!items.length) { list.innerHTML = ""; return; }
    if (titleEl) titleEl.textContent = `待导入教材清单 (${items.length} 本 · 将按顺序离线入库)`;
    const cats = state.categories.length ? state.categories : ["创伤骨科", "关节外科", "脊柱外科", "运动医学", "未分类"];
    list.innerHTML = items.map((it) => {
      const szMb = (it.file.size / (1024 * 1024)).toFixed(1);
      const catOpts = cats.map((c) => `<option value="${escHtml(c)}"${c === it.category ? " selected" : ""}>${escHtml(c)}</option>`).join("");
      return `
        <div class="import-stage-row" data-uid="${escHtml(it.uid)}">
          <div style="display:flex;flex-direction:column;gap:3px;min-width:0;">
            <input type="text" class="form-input stage-title-input" value="${escHtml(it.title)}" placeholder="教材书名" style="padding:5px 8px;font-size:13px;" />
            <span style="font-size:11px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(it.file.name)} (${szMb} MB)</span>
          </div>
          <select class="form-select stage-cat-select" style="padding:5px 8px;font-size:12.5px;">${catOpts}</select>
          <button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="remove-staged-file" data-val="${escHtml(it.uid)}">移除</button>
        </div>`;
    }).join("");
    list.querySelectorAll(".import-stage-row").forEach((row) => {
      const uid = row.dataset.uid;
      const item = state.importStagedFiles.find((x) => x.uid === uid);
      if (!item) return;
      row.querySelector(".stage-title-input")?.addEventListener("input", (e) => { item.title = e.target.value; });
      row.querySelector(".stage-cat-select")?.addEventListener("change", (e) => { item.category = e.target.value; });
    });
  }

  function renderImportQueueStatus(qData) {
    const jobs = qData.jobs || [];
    const progBox = $("importProgressBox"), rowsEl = $("importQueueRows"), sumEl = $("importQueueSummary");
    const libBanner = $("libraryImportBanner");
    if (!jobs.length) {
      progBox?.classList.add("hidden");
      libBanner?.classList.add("hidden");
      return;
    }
    const activeCnt = (qData.running_count || 0) + (qData.queued_count || 0);
    const sumTxt = activeCnt > 0
      ? `批量队列运行中：已完成 ${qData.done_count || 0} 本 · 处理中 ${qData.running_count || 0} 本 · 排队 ${qData.queued_count || 0} 本${qData.error_count ? ` · 失败 ${qData.error_count} 本` : ""}`
      : `批量导入已结束：成功 ${qData.done_count || 0} 本${qData.error_count ? ` · 失败 ${qData.error_count} 本` : ""}`;
    if (progBox) progBox.classList.remove("hidden");
    if (sumEl) sumEl.textContent = sumTxt;

    if (rowsEl) {
      rowsEl.innerHTML = jobs.map((j) => {
        const pct = j.done ? (j.stage === "done" ? 100 : 0) : Math.round((j.current / Math.max(1, j.total)) * 100);
        const stBadge = j.stage === "done"
          ? `<span class="badge badge-success">✅ 已上架</span>`
          : j.stage === "error"
          ? `<span class="badge badge-danger">❌ 失败</span>`
          : j.stage === "canceled"
          ? `<span class="badge">已取消</span>`
          : j.stage === "queued"
          ? `<span class="badge">🕒 排队中</span>`
          : `<span class="badge badge-accent">⏳ ${escHtml(j.stage)} ${pct}%</span>`;
        const cancelBtn = j.stage === "queued" && !j.done
          ? `<button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="cancel-import-job" data-val="${escHtml(j.job_id)}">取消</button>`
          : "";
        return `
          <div class="import-job-row">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                ${stBadge}
                <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(j.title)}</strong>
                <span class="badge">${escHtml(j.category || "未分类")}</span>
              </div>
              <div style="font-size:11.5px;color:var(--text-3);margin-top:2px;">${escHtml(j.message || "")}</div>
            </div>
            ${cancelBtn}
          </div>`;
      }).join("");
    }

    if (libBanner) {
      if (activeCnt > 0) {
        const curJob = jobs.find((j) => !j.done && j.stage !== "queued");
        const curPct = curJob ? Math.round((curJob.current / Math.max(1, curJob.total)) * 100) : 0;
        libBanner.classList.remove("hidden");
        libBanner.innerHTML = `<span>${escHtml(sumTxt)}${curJob ? ` · 当前：《${escHtml(curJob.title)}》[${escHtml(curJob.stage)} ${curPct}%]` : ""}</span> <button type="button" class="mini-link-btn" data-action="open-import-modal">查看队列详情</button>`;
      } else {
        libBanner.classList.add("hidden");
      }
    }
  }

  async function pollImportQueue(once = false) {
    try {
      const qData = await apiJson("/api/books/import-queue");
      renderImportQueueStatus(qData);
      if ((qData.done_count || 0) > state.importKnownDoneCount) {
        state.importKnownDoneCount = qData.done_count || 0;
        await loadBooksList(true);
        showToast("新教材已完成离线向量化并上架书架！");
      }
      const activeCnt = (qData.running_count || 0) + (qData.queued_count || 0);
      if (!once && activeCnt > 0 && !importQueuePollTimer) {
        importQueuePollTimer = setInterval(() => pollImportQueue(true), 1600);
      } else if (activeCnt === 0 && importQueuePollTimer) {
        clearInterval(importQueuePollTimer);
        importQueuePollTimer = null;
      }
    } catch (_) {}
  }

  async function submitPdfImport() {
    if (!state.importStagedFiles.length) return showToast("请先选择一本或多本 PDF 文件");
    const batch = state.importStagedFiles.slice();
    const btn = $("submitBatchImportBtn");
    if (btn) { btn.disabled = true; btn.textContent = `正在上传并加入队列 (0/${batch.length})...`; }
    let okCount = 0;
    try {
      for (let i = 0; i < batch.length; i++) {
        const it = batch[i];
        if (btn) btn.textContent = `正在上传第 ${i + 1}/${batch.length} 本：《${it.title.slice(0, 14)}》...`;
        const fd = new FormData();
        fd.append("file", it.file);
        fd.append("title", (it.title || "").trim());
        fd.append("category", it.category || "未分类");
        try {
          await apiJson("/api/books/import", { method: "POST", body: fd });
          okCount++;
        } catch (err) {
          showToast(`《${it.title}》入队失败：${err.message}`, 3200);
        }
      }
      state.importStagedFiles = [];
      if ($("importPdfFile")) $("importPdfFile").value = "";
      renderImportStagingList();
      if (okCount > 0) {
        showToast(`已将 ${okCount} 本教材加入后台离线入库队列`, 2800);
        await pollImportQueue(false);
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "🚀 开始批量离线 OCR 与向量化入库"; }
    }
  }

  // ==================== 临床百科 AI 加强检索（多书循证综述 + [E1]..[E8] 精确右栏联动定位） ====================
  function collectAlignedWikiEvidences(data, effBookIds, maxCount = 8) {
    if (!data) return [];
    const cats = data.structured_categories || [];
    const scopeId = state.activeScopeId || "all";
    const reqList = state.requiredMorphemes instanceof Set ? Array.from(state.requiredMorphemes) : [];
    const matchesAllReq = (it) => {
      if (!reqList.length) return true;
      const hay = `${it.section_title || ""} ${it.subheading || ""} ${it.clean_full_text || it.clean_summary_text || it.text || ""}`.toLowerCase();
      return reqList.every((rm) => hay.includes(String(rm).toLowerCase()));
    };
    const scopedLists = cats
      .map((c) => (scopeId === "all" ? (c.items || []) : (c.items || []).filter((it) => it.scope_id === scopeId)).filter(matchesAllReq))
      .filter((lst) => lst.length > 0);

    const out = [];
    const seen = new Set();
    const pushItem = (it, dimLabel = "") => {
      if (!it || out.length >= maxCount) return;
      const bid = it.book_id || effBookIds[0] || state.bookId;
      const cid = it.chunk_id;
      const uk = `${bid}:${cid !== undefined && cid !== null ? cid : it.pdf_page}`;
      if (seen.has(uk)) return;
      seen.add(uk);
      const off = getBookOffsetById(bid);
      const pp = parseInt(it.pdf_page, 10) || 1;
      const realBp = off > 0 ? (pp > off ? pp - off : null) : null;
      const bInfo = getBookInfoById(bid);
      const rawTxt = String(it.clean_full_text || it.clean_summary_text || it.text || "").replace(/\s+/g, " ").trim();
      out.push({
        ref_id: `E${out.length + 1}`,
        book_id: bid,
        book_title: (bInfo && bInfo.title) || it.book_title || bid,
        chunk_id: cid,
        pdf_page: pp,
        book_page: realBp,
        page_offset: off,
        page_label: formatPageLabel(pp, realBp, off),
        section_title: String(it.section_title || "").split(" · ").pop() || "",
        subheading: String(it.subheading || it.section_title || "").split(" · ").pop() || "",
        dim_label: dimLabel,
        bboxes: Array.isArray(it.bboxes) ? it.bboxes.slice(0, 6) : [],
        snippet: rawTxt.slice(0, 480),
      });
    };

    // 按维度轮询抽取，保证综述覆盖核心指征、入路技术与陷阱警示
    let round = 0;
    while (out.length < maxCount && scopedLists.length) {
      let progressed = false;
      for (let i = 0; i < scopedLists.length; i++) {
        if (round < scopedLists[i].length) {
          pushItem(scopedLists[i][round], (cats[i] && cats[i].label) || "");
          progressed = true;
          if (out.length >= maxCount) break;
        }
      }
      if (!progressed) break;
      round += 1;
    }

    if (out.length < maxCount) {
      for (const h of (data.hits || [])) {
        if (isNoiseTocOrMetaChunk(h)) continue;
        if (scopeId !== "all" && h.scope_id && h.scope_id !== scopeId) continue;
        if (!matchesAllReq(h)) continue;
        pushItem(h, "");
        if (out.length >= maxCount) break;
      }
    }
    return out;
  }

  function collectAllSearchEvidencesForVerification(data, effBookIds, maxCount = 30) {
    if (!data) return [];
    const out = [];
    const seen = new Set();
    const pushItem = (it) => {
      if (!it || isNoiseTocOrMetaChunk(it) || out.length >= maxCount) return;
      const bid = it.book_id || (effBookIds && effBookIds[0]) || state.bookId;
      const cid = it.chunk_id;
      const uk = `${bid}:${cid !== undefined && cid !== null ? cid : it.pdf_page}`;
      if (seen.has(uk)) return;
      seen.add(uk);
      const off = getBookOffsetById(bid);
      const pp = parseInt(it.pdf_page, 10) || 1;
      const realBp = off > 0 ? (pp > off ? pp - off : null) : null;
      const bInfo = getBookInfoById(bid);
      const rawTxt = String(it.clean_full_text || it.clean_summary_text || it.text || "").replace(/\s+/g, " ").trim();
      out.push({
        ref_id: `E${out.length + 1}`,
        book_id: bid,
        book_title: (bInfo && bInfo.title) || it.book_title || bid,
        chunk_id: cid,
        pdf_page: pp,
        book_page: realBp,
        page_offset: off,
        page_label: formatPageLabel(pp, realBp, off),
        section_title: String(it.section_title || "").split(" · ").pop() || "",
        subheading: String(it.subheading || it.section_title || "").split(" · ").pop() || "",
        bboxes: Array.isArray(it.bboxes) ? it.bboxes.slice(0, 6) : [],
        snippet: rawTxt.slice(0, 600),
      });
    };
    for (const h of (data.hits || [])) pushItem(h);
    for (const c of (data.structured_categories || [])) {
      for (const it of (c.items || [])) pushItem(it);
    }
    return out;
  }

  function renderWikiAiRichHtml(rawText, primaryBookId, evidences = null, multiBook = false, extraOpts = {}) {
    const evs = Array.isArray(evidences) ? evidences : (state.wikiAiEvidences || []);
    return renderRichAiHtml(rawText, primaryBookId, {
      evidences: evs,
      actionName: "wiki-ai-preview-page",
      multiBook,
      ...extraOpts,
    });
  }

  function buildLocalWikiFallbackSummary(q, data, effBookIds, alignedEvs = []) {
    const evs = (alignedEvs && alignedEvs.length) ? alignedEvs : collectAlignedWikiEvidences(data, effBookIds, 4);
    const lines = [];
    for (const ev of evs.slice(0, 4)) {
      const txt = String(ev.snippet || "").replace(/\s+/g, " ").trim().slice(0, 96);
      const titleTag = ev.dim_label || ev.subheading || ev.section_title || "原书要点";
      lines.push(`- **${titleTag}**：${txt} [${ev.ref_id}]`);
    }
    if (!lines.length) return `已在所选 ${effBookIds.length} 本教材中完成结构化检索，请点击下方卡片在右侧对照原书高清页。`;
    return lines.join("\n");
  }

  async function runWikiAiSearch(queryOverride = null) {
    const q = (queryOverride ?? $("wikiSearchInput")?.value ?? $("searchInput")?.value ?? "").trim();
    if (!q) return showToast("请先输入需要检索的骨科临床问题或关键词");
    const btn = $("wikiAiSearchBtn");
    const card = $("wikiAiOverviewCard");
    if (btn) { btn.disabled = true; btn.textContent = "✨ AI 检索中..."; }

    try {
      // 1. 先完成高速多书 BGE+BM25 结构化检索，立即可看原书卡片与图谱
      await runSearch(q);
      const data = state.lastSearchData;
      const effBookIds = getEffectiveWikiBookIds();
      const alignedEvs = collectAlignedWikiEvidences(data, effBookIds, 8);
      state.wikiAiEvidences = alignedEvs;
      const isMultiBook = effBookIds.length > 1 || new Set(alignedEvs.map((e) => e.book_id)).size > 1;
      if (!card) return;
      card.classList.remove("hidden");

      const scopeTxt = effBookIds.length > 1 ? `跨 ${effBookIds.length} 本教材` : `《${shortBookTitle(effBookIds[0] || state.bookId)}》`;
      card.innerHTML = `
        <div class="wiki-ai-overview-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="color:var(--accent);font-size:14px;">✨ AI 加强检索 · 临床循证精要</strong>
            <span class="badge badge-accent">${escHtml(scopeTxt)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="mini-link-btn" data-action="open-ai-settings" style="font-size:11.5px;">⚙ API 设置</button>
            <button type="button" class="mini-link-btn" data-action="close-wiki-ai-card" style="font-size:11.5px;">收起 ✕</button>
          </div>
        </div>
        <div class="wiki-ai-overview-body" id="wikiAiOverviewBody"><span style="color:var(--text-3);">正在结合 ${escHtml(scopeTxt)} ${alignedEvs.length} 条权威证据提炼核心临床要点...</span></div>`;

      // 计算主命中书籍（仅作无证据兜底）
      const primaryBid = (alignedEvs[0] && alignedEvs[0].book_id) || effBookIds[0] || state.bookId;

      const bodyEl = $("wikiAiOverviewBody");
      const reqPayload = {
        query: q,
        book_id: primaryBid,
        book_ids: effBookIds,
        part_filter: state.partFilter,
        region_filter: state.regionFilter,
        chunk_type: state.chunkTypeFilter || "all",
        scope_id: state.activeScopeId || "all",
        required_morphemes: state.requiredMorphemes instanceof Set ? Array.from(state.requiredMorphemes) : [],
        client_evidences: alignedEvs.map((e) => ({
          ref_id: e.ref_id,
          book_id: e.book_id,
          chunk_id: e.chunk_id,
          pdf_page: e.pdf_page,
          section_title: e.section_title,
          subheading: e.subheading,
          bboxes: e.bboxes,
          snippet: e.snippet,
        })),
        budget_mode: "standard",
        auto_save_handoff: false,
      };

      // 优先调用原生多书 /api/wiki/ai-enhance/stream；若当前未重启服务返回 404 则无缝回退在线 /api/ai/ask/stream
      let resp = await fetch("/api/wiki/ai-enhance/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reqPayload),
      });
      if (resp.status === 404) {
        resp = await fetch("/api/ai/ask/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(reqPayload),
        });
      }

      if (!resp.ok) {
        const fallbackMd = buildLocalWikiFallbackSummary(q, data, effBookIds, state.wikiAiEvidences);
        if (bodyEl) {
          bodyEl.innerHTML =
            renderWikiAiRichHtml(fallbackMd, primaryBid, state.wikiAiEvidences, isMultiBook) +
            `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);font-size:12px;color:var(--text-3);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span>当前已用本地 BGE 向量库 0 Token 提炼多书要点；配置云端或本机大模型后可解锁 AI 深度临床综合分析。</span>
              <button type="button" class="btn-secondary" style="font-size:11.5px;padding:4px 10px;" data-action="open-ai-settings">前往右上角配置 API</button>
            </div>`;
        }
        return;
      }

      const reader = resp.body.getReader(), dec = new TextDecoder("utf-8");
      let rawAcc = "", buf = "", streamErr = "", receivedServerEvidences = false;
      if (bodyEl) bodyEl.textContent = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const p = line.slice(5).trim();
          if (p === "[DONE]") break;
          try {
            const obj = JSON.parse(p);
            if (obj.meta && Array.isArray(obj.meta.evidences) && obj.meta.evidences.length) {
              state.wikiAiEvidences = obj.meta.evidences;
              receivedServerEvidences = true;
            }
            if (obj.error) { streamErr = obj.error; break; }
            if (obj.token) {
              rawAcc += obj.token;
              if (bodyEl) {
                const liveTxt = rawAcc.split("---HANDOFF---")[0];
                bodyEl.textContent = replaceEvTokensForLivePreview(liveTxt, state.wikiAiEvidences, isMultiBook);
              }
            }
          } catch (_) {}
        }
        if (streamErr) break;
      }

      const cleanBody = rawAcc.split("---HANDOFF---")[0].trim();
      const legacyPdf = !receivedServerEvidences && isLegacyNativeIpadBackend();
      const verifyEvs = receivedServerEvidences
        ? state.wikiAiEvidences
        : collectAllSearchEvidencesForVerification(data, effBookIds, 30);
      if (!receivedServerEvidences && verifyEvs.length) {
        state.wikiAiEvidences = verifyEvs;
      }
      const finalMulti = effBookIds.length > 1 || new Set((verifyEvs || []).map((e) => e.book_id)).size > 1;
      if (cleanBody && bodyEl) {
        bodyEl.innerHTML = renderWikiAiRichHtml(cleanBody, primaryBid, verifyEvs, finalMulti, {
          legacyNativePdfMode: legacyPdf,
          query: q,
        });
      } else if (bodyEl) {
        const fallbackMd = buildLocalWikiFallbackSummary(q, data, effBookIds, state.wikiAiEvidences);
        bodyEl.innerHTML =
          renderWikiAiRichHtml(fallbackMd, primaryBid, state.wikiAiEvidences, finalMulti, { query: q }) +
          `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);font-size:12px;color:var(--text-3);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span>大模型暂不可用（${escHtml(streamErr || "未配置或离线")}），已自动展示本地 BGE 0 Token 精炼要点。</span>
            <button type="button" class="btn-secondary" style="font-size:11.5px;padding:4px 10px;" data-action="open-ai-settings">⚙ 配置 API</button>
          </div>`;
      }
    } catch (err) {
      showToast(`AI 加强检索异常: ${err.message}`, 3000);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "✨ AI 加强检索"; }
    }
  }

  // ==================== 沉浸模式与触控手势 ====================
  function toggleImmersive(force = null) {
    state.immersive = force !== null ? force : !state.immersive;
    document.body.classList.toggle("immersive-mode", state.immersive);
    $("immersiveCornerBar")?.classList.toggle("hidden", !state.immersive);
    if (state.immersive) {
      closePopovers();
      closeDrawers();
    }
    if (state.pageFlowMode === "seamless") updateSeamlessPageWidths();
    else {
      applyPageZoomWidth();
      setTimeout(applyPageZoomWidth, 90);
    }
  }

  // ==================== 默认智能掌侧防误触护盾（以 Apple Pencil 硬件信号为核心，绝不误杀正常手指翻页与按钮！） ====================
  const palmRejectedTouchIds = new Set();

  function isPenProximityShieldActive() {
    if (!state.palmRejection) return false;
    const now = Date.now();
    return Boolean(
      state._penDownActive ||
      (now - (state._lastPenHoverTs || 0) < 450) ||
      (now - (state._lastStylusTs || 0) < 450)
    );
  }

  // 注：iPadOS WebKit 正常指腹默认 radiusX ≈ 20.85pt，切忌设低阈值误杀手指！仅在批注模式打开且触斑半径 >= 52pt（直径 > 104px）时才判为大面积掌侧
  function isPalmContactTouch(t) {
    if (!state.palmRejection || !state.pencilBarOpen || !t || t.touchType === "stylus") return false;
    const rx = t.radiusX || 0;
    const ry = t.radiusY || 0;
    return Math.max(rx, ry) >= 52;
  }

  let _penProxClassTimer = null;
  function activatePenProximityShield() {
    document.body.classList.add("pen-proximity-active");
    clearTimeout(_penProxClassTimer);
    _penProxClassTimer = setTimeout(() => {
      if (!state._penDownActive && Date.now() - Math.max(state._lastPenHoverTs || 0, state._lastStylusTs || 0) >= 520) {
        document.body.classList.remove("pen-proximity-active");
      }
    }, 550);
  }

  function initSmartPalmRejection() {
    const onPenPresence = (e) => {
      if (e.pointerType === "pen") {
        const now = Date.now();
        state._lastPenHoverTs = now;
        state._abortActiveTouchGesture = true;
        activatePenProximityShield();
        if (state._penDownActive) state._lastStylusTs = now;
      }
    };
    window.addEventListener("pointerover", onPenPresence, { capture: true, passive: true });
    window.addEventListener("pointerenter", onPenPresence, { capture: true, passive: true });
    window.addEventListener("pointermove", onPenPresence, { capture: true, passive: true });

    window.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "pen") {
        const now = Date.now();
        state._penDownActive = true;
        state._lastStylusTs = now;
        state._lastPenHoverTs = now;
        state._abortActiveTouchGesture = true;
        activatePenProximityShield();
        return;
      }
      // 仅在 Apple Pencil 正在悬停/落笔的 450ms 内屏蔽阅读器边缘 chrome 的触控误触；抬笔后所有按钮 100% 立即可点！
      if (e.pointerType === "touch" && isPenProximityShieldActive() && e.target && e.target.closest("#viewReader")) {
        if (e.target.closest(".bottom-dock, .reader-float-bar, .page-turn-paddle, .immersive-corner-bar")) {
          state._lastPalmBlockedClickTs = Date.now();
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      }
    }, { capture: true });

    const onPtrEnd = (e) => {
      if (e.pointerType === "pen") {
        const now = Date.now();
        state._penDownActive = false;
        state._lastStylusTs = now;
        state._lastPenHoverTs = now;
      }
    };
    window.addEventListener("pointerup", onPtrEnd, { capture: true, passive: true });
    window.addEventListener("pointercancel", onPtrEnd, { capture: true, passive: true });

    window.addEventListener("click", (e) => {
      if (state.palmRejection && Date.now() - (state._lastPalmBlockedClickTs || 0) < 350) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, { capture: true });

    const onGlobalTouch = (e) => {
      const touches = Array.from(e.touches || []);
      for (const t of touches) {
        if (!t) continue;
        if (t.touchType === "stylus") {
          const now = Date.now();
          state._lastStylusTs = now;
          state._lastPenHoverTs = now;
          state._abortActiveTouchGesture = true;
        } else if (isPalmContactTouch(t)) {
          palmRejectedTouchIds.add(t.identifier);
          state._abortActiveTouchGesture = true;
        }
      }
    };
    window.addEventListener("touchstart", onGlobalTouch, { capture: true, passive: true });
    window.addEventListener("touchmove", onGlobalTouch, { capture: true, passive: true });
    const onGlobalTouchEnd = (e) => {
      const ids = Array.from(e.changedTouches || []).map((t) => t.identifier);
      setTimeout(() => { ids.forEach((id) => palmRejectedTouchIds.delete(id)); }, 80);
    };
    window.addEventListener("touchend", onGlobalTouchEnd, { capture: true, passive: true });
    window.addEventListener("touchcancel", onGlobalTouchEnd, { capture: true, passive: true });
  }

  function initTouchGestures() {
    const el = $("readerScroll"), row = $("readerCanvasRow"), seamlessCol = $("seamlessPagesCol");
    let sx = 0, sy = 0, stime = 0, multi = false;
    let pinchStart = 0, startZoom = 1, liveZoom = 1, peakZoom = 1, valleyZoom = 1;
    let wentAbove = false, wentBelow = false;
    let snapped100 = false, snapAnchorDist = 0;
    let lastMoveZoom = 1, pauseSnapTimer = null;
    let startMidX = 0, startMidY = 0, lastMidX = 0, lastMidY = 0;
    let panX = 0, panY = 0;
    let anchorEl = null, anchorFracX = 0.5, anchorFracY = 0.5;
    let zoomCooldownUntil = 0, lastTapTs = 0, lastTapX = 0, lastTapY = 0, singleTapTimer = null, preTouchScrollTop = 0;

    const getZoomTargetEl = () => (state.pageFlowMode === "seamless" ? seamlessCol : row);

    const cancelPendingSingleTap = () => {
      if (singleTapTimer) { clearTimeout(singleTapTimer); singleTapTimer = null; }
    };

    const clearPauseSnapTimer = () => {
      if (pauseSnapTimer) { clearTimeout(pauseSnapTimer); pauseSnapTimer = null; }
    };

    const performDoubleTapZoom = (clientX, clientY) => {
      cancelPendingSingleTap();
      lastTapTs = 0;
      zoomCooldownUntil = Date.now() + 450;
      const prevZ = state.zoom || 1.0;
      const targetZoom = !isZoomLocked100() ? 1.0 : 1.85;
      const elRect = el.getBoundingClientRect();
      const vx = clientX - elRect.left;
      const vy = clientY - elRect.top;
      const anchor = findAnchorPageEl(clientX, clientY);
      let fracX = 0.5, fracY = 0.5;
      if (anchor) {
        const aRect = anchor.getBoundingClientRect();
        fracX = Math.max(0, Math.min(1, (clientX - aRect.left) / Math.max(1, aRect.width)));
        fracY = Math.max(0, Math.min(1, (clientY - aRect.top) / Math.max(1, aRect.height)));
      }
      const prevDpi = quantizedDpi();
      state.fitMode = "width";
      state.zoom = targetZoom;
      localStorage.setItem("ao_zoom", String(state.zoom));
      applyDisplayPrefs();

      if (anchor && anchor.isConnected) {
        el.scrollTop = Math.max(0, Math.round(anchor.offsetTop + fracY * anchor.offsetHeight - vy));
        el.scrollLeft = isZoomLocked100()
          ? 0
          : Math.max(0, Math.round(anchor.offsetLeft + fracX * anchor.offsetWidth - vx));
      } else if (isZoomLocked100()) {
        el.scrollLeft = 0;
      }

      const target = getZoomTargetEl();
      if (target) {
        const tRect = target.getBoundingClientRect();
        const ox = Math.max(0, Math.min(target.offsetWidth || 1, clientX - tRect.left));
        const oy = Math.max(0, Math.min(target.offsetHeight || 1, clientY - tRect.top));
        target.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
        target.style.transition = "none";
        target.style.transform = `scale(${(prevZ / Math.max(0.1, targetZoom)).toFixed(4)})`;
        void target.offsetWidth;
        target.style.transition = "transform 0.17s cubic-bezier(0.22, 1, 0.36, 1)";
        target.style.transform = "";
        setTimeout(() => {
          if (target) {
            target.style.transition = "";
            target.style.transformOrigin = "";
          }
        }, 190);
      }

      const nextDpi = quantizedDpi();
      if (nextDpi > prevDpi && state.pageFlowMode !== "seamless") {
        const hiUrl = pageImageUrl(state.bookId, state.pdfPage, nextDpi);
        const pre = new Image();
        pre.onload = () => { if ($("pageImg")) $("pageImg").src = hiUrl; };
        pre.src = hiUrl;
      }
    };

    const findAnchorPageEl = (clientX, clientY) => {
      if (state.pageFlowMode !== "seamless") return $("pageFrameWrap");
      const slots = seamlessCol ? seamlessCol.querySelectorAll(".seamless-page-slot") : [];
      let best = null, bestDist = Infinity;
      for (const s of slots) {
        const r = s.getBoundingClientRect();
        if (r.height < 5) continue;
        if (clientY >= r.top && clientY <= r.bottom) return s;
        const d = Math.min(Math.abs(clientY - r.top), Math.abs(clientY - r.bottom));
        if (d < bestDist) { bestDist = d; best = s; }
      }
      return best;
    };

    const applyVisualTransform = (z, dx, dy, animated = false) => {
      const target = getZoomTargetEl();
      if (!target) return;
      const ratio = z / Math.max(0.1, state.zoom);
      target.style.transition = animated ? "transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
      if (Math.abs(ratio - 1) < 0.001 && Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
        target.style.transform = "";
      } else {
        target.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${ratio.toFixed(4)})`;
      }
    };

    const triggerSnapTo100 = (curDist) => {
      snapped100 = true;
      liveZoom = 1.0;
      snapAnchorDist = curDist;
      panX = 0;
      applyVisualTransform(1.0, 0, panY, true);
    };

    el.addEventListener("touchstart", (e) => {
      const touches = Array.from(e.touches || []);
      const hasStylus = touches.some((t) => t && t.touchType === "stylus");
      if (hasStylus) {
        cancelPendingSingleTap();
        state._lastStylusTs = Date.now();
        state._lastPenHoverTs = Date.now();
        state._abortActiveTouchGesture = true;
        return;
      }
      if (state.cropMode) return;
      if (e.touches.length >= 2) {
        cancelPendingSingleTap();
        lastTapTs = 0;
        zoomCooldownUntil = Date.now() + 420;
        multi = true;
        state._pinchActive = true;
        clearPauseSnapTimer();
        pinchStart = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        startZoom = state.zoom || 1.0;
        liveZoom = startZoom;
        peakZoom = startZoom;
        valleyZoom = startZoom;
        wentAbove = startZoom > 1.02;
        wentBelow = startZoom < 0.98;
        snapped100 = false;
        snapAnchorDist = 0;
        lastMoveZoom = startZoom;
        startMidX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        startMidY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
        lastMidX = startMidX;
        lastMidY = startMidY;
        panX = 0;
        panY = 0;

        // 统一单页与无缝模式：把 transform-origin 精确锁定到双指中心点在缩放容器内的像素位置，绝不绕页面顶部飞跑！
        const target = getZoomTargetEl();
        if (target) {
          const tRect = target.getBoundingClientRect();
          const ox = Math.max(0, Math.min(target.offsetWidth || 1, startMidX - tRect.left));
          const oy = Math.max(0, Math.min(target.offsetHeight || 1, startMidY - tRect.top));
          target.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
        }
        anchorEl = findAnchorPageEl(startMidX, startMidY);
        if (anchorEl) {
          const aRect = anchorEl.getBoundingClientRect();
          anchorFracX = Math.max(0, Math.min(1, (startMidX - aRect.left) / Math.max(1, aRect.width)));
          anchorFracY = Math.max(0, Math.min(1, (startMidY - aRect.top) / Math.max(1, aRect.height)));
        }
        e.preventDefault();
        return;
      }
      const t0 = e.touches[0];
      preTouchScrollTop = el.scrollTop;
      if (isPenProximityShieldActive() || palmRejectedTouchIds.has(t0.identifier) || isPalmContactTouch(t0)) {
        palmRejectedTouchIds.add(t0.identifier);
        state._abortActiveTouchGesture = true;
        cancelPendingSingleTap();
        return;
      }
      state._abortActiveTouchGesture = false;
      multi = false; sx = t0.clientX; sy = t0.clientY; stime = Date.now();
    }, { passive: false });

    el.addEventListener("touchmove", (e) => {
      const touches = Array.from(e.touches || []);
      if (touches.some((t) => t && t.touchType === "stylus")) {
        state._lastStylusTs = Date.now();
        state._lastPenHoverTs = Date.now();
        state._abortActiveTouchGesture = true;
        return;
      }
      if (e.touches.length === 1) {
        const t0 = e.touches[0];
        if (isPalmContactTouch(t0)) {
          palmRejectedTouchIds.add(t0.identifier);
          state._abortActiveTouchGesture = true;
        }
        if (state._abortActiveTouchGesture || isPenProximityShieldActive() || palmRejectedTouchIds.has(t0.identifier)) {
          if (state.pageFlowMode === "seamless" && Date.now() - stime < 260) {
            el.scrollTop = preTouchScrollTop;
          }
          e.preventDefault();
          return;
        }
      }
      if (e.touches.length >= 2) {
        e.preventDefault();
        const midX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
        lastMidX = midX;
        lastMidY = midY;
        panX = snapped100 ? 0 : (midX - startMidX);
        panY = midY - startMidY;

        if (pinchStart > 20) {
          const curDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          if (snapped100) {
            const breakRatio = curDist / Math.max(1, snapAnchorDist);
            if (Math.abs(breakRatio - 1) < 0.075) {
              applyVisualTransform(1.0, 0, panY, false);
              return;
            }
            snapped100 = false;
            pinchStart = curDist;
            startZoom = 1.0;
            peakZoom = 1.0;
            valleyZoom = 1.0;
            wentAbove = false;
            wentBelow = false;
          }

          const rawZoom = Math.max(0.55, Math.min(2.8, startZoom * (curDist / pinchStart)));
          liveZoom = rawZoom;
          if (liveZoom > peakZoom) peakZoom = liveZoom;
          if (liveZoom < valleyZoom) valleyZoom = liveZoom;
          if (peakZoom > 1.20) wentAbove = true;
          if (valleyZoom < 0.80) wentBelow = true;

          applyVisualTransform(liveZoom, panX, panY, false);

          // 双向对称检测：双指放大后缩小进入 80%~120%，或缩小后放大进入 80%~120%，短暂停顿 170ms 自动回弹 100%
          const shrinkingIntoBand = wentAbove && liveZoom <= 1.20 && liveZoom >= 0.80 && liveZoom < peakZoom - 0.03;
          const growingIntoBand = wentBelow && liveZoom >= 0.80 && liveZoom <= 1.20 && liveZoom > valleyZoom + 0.03;
          if (shrinkingIntoBand || growingIntoBand) {
            if (Math.abs(liveZoom - lastMoveZoom) > 0.007 || !pauseSnapTimer) {
              clearPauseSnapTimer();
              const distSnap = curDist;
              pauseSnapTimer = setTimeout(() => {
                pauseSnapTimer = null;
                if (pinchStart > 0 && !snapped100 && liveZoom >= 0.80 && liveZoom <= 1.20) {
                  triggerSnapTo100(distSnap);
                }
              }, 170);
            }
          } else {
            clearPauseSnapTimer();
          }
          lastMoveZoom = liveZoom;
        }
      }
    }, { passive: false });

    el.addEventListener("touchend", (e) => {
      if (pinchStart > 0 && e.touches.length < 2) {
        clearPauseSnapTimer();
        const target = getZoomTargetEl();
        const elRect = el.getBoundingClientRect();
        const endVx = lastMidX - elRect.left;
        const endVy = lastMidY - elRect.top;
        if (target) {
          target.style.transition = "";
          target.style.transform = "";
          target.style.transformOrigin = "";
        }
        const prevZ = state.zoom || 1.0;
        let finalZoom = snapped100 ? 1.0 : +liveZoom.toFixed(2);
        if (!snapped100 && ((wentAbove && finalZoom <= 1.06 && finalZoom >= 0.94) || (wentBelow && finalZoom >= 0.94 && finalZoom <= 1.06))) {
          finalZoom = 1.0;
        }
        const prevDpi = quantizedDpi();
        state.fitMode = "width";
        state.zoom = finalZoom;
        localStorage.setItem("ao_zoom", String(state.zoom));
        applyDisplayPrefs();

        // 统一单页与无缝模式：按双指焦点所在书页的精确比例还原滚动位置，杜绝页面乱跑！
        if (anchorEl && anchorEl.isConnected) {
          const newScrollTop = Math.max(0, Math.round(anchorEl.offsetTop + anchorFracY * anchorEl.offsetHeight - endVy));
          el.scrollTop = newScrollTop;
          if (isZoomLocked100()) {
            el.scrollLeft = 0;
          } else {
            const newScrollLeft = Math.max(0, Math.round(anchorEl.offsetLeft + anchorFracX * anchorEl.offsetWidth - endVx));
            el.scrollLeft = newScrollLeft;
          }
        } else if (isZoomLocked100()) {
          el.scrollLeft = 0;
        }

        const nextDpi = quantizedDpi();
        if (nextDpi > prevDpi && state.pageFlowMode !== "seamless") {
          const hiUrl = pageImageUrl(state.bookId, state.pdfPage, nextDpi);
          const pre = new Image();
          pre.onload = () => { if ($("pageImg")) $("pageImg").src = hiUrl; };
          pre.src = hiUrl;
        }
        pinchStart = 0; snapped100 = false; anchorEl = null; panX = 0; panY = 0;
        zoomCooldownUntil = Date.now() + 420;
        cancelPendingSingleTap();
        lastTapTs = 0;
        setTimeout(() => { state._pinchActive = false; }, 160);
        return;
      }
      if (multi || state.cropMode || state._abortActiveTouchGesture || isPenProximityShieldActive() || Date.now() < zoomCooldownUntil || !e.changedTouches.length) return;
      if (Array.from(e.changedTouches).some((t) => t && (t.touchType === "stylus" || palmRejectedTouchIds.has(t.identifier) || isPalmContactTouch(t)))) return;
      const ct = e.changedTouches[0];
      const dx = ct.clientX - sx, dy = ct.clientY - sy;
      const dt = Date.now() - stime;
      const vvScale = (window.visualViewport && window.visualViewport.scale) || 1;
      // 单页模式未横向溢出时（100% 宽度或未放大），手指水平滑动立即丝滑翻页；仅双指/双击冷却期内防误翻
      const canHorizontalPageTurn = state.pageFlowMode !== "seamless" && (isZoomLocked100() || el.scrollWidth <= el.clientWidth + 20) && vvScale <= 1.05;
      if (canHorizontalPageTurn && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2 && dt < 700) {
        cancelPendingSingleTap();
        lastTapTs = 0;
        if (dx < 0 && state.pdfPage < state.totalPages) turnPage(1);
        else if (dx > 0 && state.pdfPage > 1) turnPage(-1);
        return;
      }
      // 轻点与双击分离：300ms 内双击平滑焦点缩放（100% <-> 185%），绝不误触发边缘翻页或全屏闪烁！
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16 && dt < 280) {
        if (e.target && e.target.closest("button, a, input, select, textarea, .popover, .mini-toc-panel, .bottom-dock, .reader-float-bar, .pencil-toolbar, .immersive-corner-bar, .text-hl-action-bar, .ocr-line")) return;
        if (hasOpenFloatingUI()) { cancelPendingSingleTap(); lastTapTs = 0; dismissAllFloatingUI(); return; }
        const now = Date.now();
        const cx = ct.clientX, cy = ct.clientY;
        if (now - lastTapTs <= 300 && Math.hypot(cx - lastTapX, cy - lastTapY) <= 52) {
          performDoubleTapZoom(cx, cy);
          return;
        }
        lastTapTs = now;
        lastTapX = cx;
        lastTapY = cy;
        cancelPendingSingleTap();
        singleTapTimer = setTimeout(() => {
          singleTapTimer = null;
          if (Date.now() < zoomCooldownUntil || state._pinchActive || state._abortActiveTouchGesture || isPenProximityShieldActive()) return;
          const rect = el.getBoundingClientRect();
          const relX = (cx - rect.left) / Math.max(1, rect.width);
          const allowEdgeTapTurn = state.pageFlowMode !== "seamless" && isZoomLocked100() && !(state.palmRejection && state.pencilBarOpen);
          if (allowEdgeTapTurn && relX < 0.10) turnPage(-1);
          else if (allowEdgeTapTurn && relX > 0.90) turnPage(1);
          else if (relX >= 0.14 && relX <= 0.86 && !state.pencilBarOpen) toggleImmersive();
        }, 280);
      }
    }, { passive: true });
    el.addEventListener("scroll", () => {
      if (isZoomLocked100() && el.scrollLeft !== 0) el.scrollLeft = 0;
      if (state.pageFlowMode === "seamless" && !state._pinchActive) syncSeamlessActivePageFromScroll();
      saveReadingState(false);
    }, { passive: true });
  }

  // ==================== 单一全局事件委托 ====================
  function initGlobalDelegation() {
    document.addEventListener("click", async (e) => {
      const xref = e.target.closest(".xref-pill");
      if (xref) { e.preventDefault(); return handleCrossRefClick(xref.dataset.xref); }
      const ocrLine = e.target.closest(".ocr-line");
      if (ocrLine) return handleLineHighlightClick(ocrLine);
      const popTrigger = e.target.closest("[data-popover]");
      if (popTrigger) { e.preventDefault(); return openAnchoredPopover(popTrigger.dataset.popover, popTrigger); }
      if (e.target.dataset && e.target.dataset.modalBackdrop) return e.target.id === "figLightbox" ? closeLightbox() : closeModals();

      const actEl = e.target.closest("[data-action]");
      if (actEl) {
        const act = actEl.dataset.action, val = actEl.dataset.val, page = parseInt(actEl.dataset.page || "0", 10);
        switch (act) {
          case "open-library": return switchMode("library");
          case "switch-mode":
            if (state.mode === "library" && state.books.length && !state.bookMeta) {
              return selectBook(state.lastActiveBookId || state.books[0].book_id, null, val);
            }
            return switchMode(val);
          case "toggle-toc": openDrawer("tocDrawer"); return renderTocDrawerContent();
          case "set-toc-drawer-tab": state.tocDrawerTab = val || "toc"; return renderTocDrawerContent();
          case "toggle-brief": return openSectionBriefDrawer();
          case "open-notes-drawer": return openNotesDrawer();
          case "close-drawers": return closeDrawers();
          case "close-modals": return closeModals();
          case "close-lightbox": return closeLightbox();
          case "switch-hub-tab": return switchHubTab(actEl.dataset.tab);
          case "nav-back": return navBack();
          case "clear-search": $("searchInput").value = ""; $("wikiSearchInput").value = ""; $("searchClearBtn").classList.remove("visible"); return;
          case "quick-query": return runSearch(actEl.dataset.q || "");
          case "quick-fig-query":
            $("hubFigSearchInput").value = actEl.dataset.q || "";
            return loadHubFigures();
          case "save-query-as-doubt":
            if (!state.lastQuery) return;
            await apiJson("/api/doubts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ book_id: state.bookId, question: state.lastQuery, linked_pages: [state.pdfPage] }) });
            showToast(`已将「${state.lastQuery}」收入临床疑问攻克本`); return;
          case "set-part":
            state.partFilter = val; state.chunkTypeFilter = "all";
            document.querySelectorAll("#searchFilterChips .chip").forEach((c) => c.classList.remove("active"));
            actEl.classList.add("active");
            if (state.lastQuery) runSearch(state.lastQuery); return;
          case "set-chunk-type":
            state.chunkTypeFilter = state.chunkTypeFilter === val ? "all" : val;
            actEl.classList.toggle("active", state.chunkTypeFilter === val);
            if (state.lastQuery) runSearch(state.lastQuery);
            else if (state.chunkTypeFilter === "figure") loadWikiFiguresOnlyBrowse();
            return;

          case "wiki-book-mode": {
            state.wikiBookMode = val === "all" ? "all" : "current";
            state.wikiBookPickerOpen = false;
            renderWikiBookScopeUI();
            if (state.lastQuery) runSearch(state.lastQuery);
            else if (state.chunkTypeFilter === "figure") loadWikiFiguresOnlyBrowse();
            return;
          }
          case "toggle-wiki-book-picker": {
            state.wikiBookPickerOpen = !state.wikiBookPickerOpen;
            renderWikiBookScopeUI();
            return;
          }
          case "wiki-picker-select-all": {
            state.wikiBookMode = "all";
            state.wikiSelectedBookIds = new Set((state.books || []).map((b) => b.book_id));
            renderWikiBookScopeUI();
            return;
          }
          case "wiki-picker-select-current": {
            state.wikiBookMode = "current";
            state.wikiSelectedBookIds = new Set(state.bookId ? [state.bookId] : []);
            renderWikiBookScopeUI();
            return;
          }
          case "wiki-picker-apply": {
            state.wikiBookPickerOpen = false;
            renderWikiBookScopeUI();
            if (state.lastQuery) runSearch(state.lastQuery);
            else if (state.chunkTypeFilter === "figure") loadWikiFiguresOnlyBrowse();
            return;
          }

          // 临床百科双栏交互与 AI 加强检索
          case "wiki-ai-search": return runWikiAiSearch();
          case "close-wiki-ai-card": $("wikiAiOverviewCard")?.classList.add("hidden"); return;
          case "wiki-ai-preview-page": {
            const bid = actEl.dataset.bookId || state.bookId;
            let bbs = [];
            try { bbs = JSON.parse(actEl.dataset.bboxes || "[]"); } catch (_) {}
            const lbl = actEl.dataset.label || "AI 循证定位页";
            const cid = actEl.dataset.chunkId || null;
            return loadWikiPreview(page, bbs, lbl, cid, true, bid);
          }
          case "set-wiki-scope": {
            state.activeScopeId = val || "all"; state.activeDimId = "all";
            renderWikiResults(state.lastSearchData);
            if (window.innerWidth > 780) {
              const firstCard = document.querySelector("#wikiResultsContainer .wiki-card[data-action='wiki-preview-card']");
              if (firstCard) firstCard.click();
            }
            return;
          }
          case "toggle-req-morpheme": {
            if (!(state.requiredMorphemes instanceof Set)) state.requiredMorphemes = new Set();
            if (state.requiredMorphemes.has(val)) state.requiredMorphemes.delete(val);
            else state.requiredMorphemes.add(val);
            renderWikiResults(state.lastSearchData);
            return;
          }
          case "set-wiki-dim": {
            state.activeDimId = val || "all";
            renderWikiResults(state.lastSearchData);
            if (window.innerWidth > 780 && state.activeDimId !== "figures") {
              const firstCard = document.querySelector("#wikiResultsContainer .wiki-card[data-action='wiki-preview-card']");
              if (firstCard) firstCard.click();
            }
            return;
          }
          case "toggle-wiki-expand": {
            const uid = String(val || "");
            if (state.expandedCardIds.has(uid)) state.expandedCardIds.delete(uid); else state.expandedCardIds.add(uid);
            return renderWikiResults(state.lastSearchData);
          }
          case "wiki-preview-card": {
            let bbs = []; try { bbs = JSON.parse(actEl.dataset.bboxes || "[]"); } catch (_) {}
            return loadWikiPreview(page, bbs, actEl.dataset.label || "", actEl.dataset.chunkId || null, true, actEl.dataset.bookId || state.bookId);
          }
          case "close-wiki-preview": $("wikiPreviewPane").classList.remove("mobile-open"); return;
          case "wiki-preview-prev": if (state.wikiPreviewPage && state.wikiPreviewPage > 1) loadWikiPreview(state.wikiPreviewPage - 1, [], "", null, false, state.wikiPreviewBookId || state.bookId); return;
          case "wiki-preview-next": {
            const bid = state.wikiPreviewBookId || state.bookId;
            const maxP = (getBookInfoById(bid)?.total_pages) || state.totalPages;
            if (state.wikiPreviewPage && state.wikiPreviewPage < maxP) loadWikiPreview(state.wikiPreviewPage + 1, [], "", null, false, bid);
            return;
          }
          case "wiki-open-in-reader": {
            if (!state.wikiPreviewPage) return;
            const bid = state.wikiPreviewBookId || state.bookId;
            $("wikiPreviewPane").classList.remove("mobile-open");
            if (bid !== state.bookId) return selectBook(bid, state.wikiPreviewPage, "reader");
            switchMode("reader");
            return loadPage(state.wikiPreviewPage, state.wikiPreviewBboxes, true);
          }
          case "open-page-in-reader": {
            let bbs = []; try { bbs = JSON.parse(actEl.dataset.bboxes || "[]"); } catch (_) {}
            const bid = actEl.dataset.bookId || state.bookId;
            $("wikiPreviewPane").classList.remove("mobile-open");
            if (bid !== state.bookId) return selectBook(bid, page, "reader");
            switchMode("reader");
            return loadPage(page, bbs, true);
          }

          case "jump-page": return loadPage(page, [], true);
          case "jump-page-close-drawer": closeDrawers(); switchMode("reader"); return loadPage(page, [], true);
          case "hub-pin-page": switchMode("reader"); return togglePinPage(page);
          case "toggle-pin-page": return togglePinPage();
          case "unpin-page": return unpinPage();
          case "jump-pinned": if (state.pinnedPage) loadPage(state.pinnedPage, [], true); return;
          case "toggle-bookmark": return toggleBookmark();
          case "toggle-crop-mode": return toggleCropMode();
          case "toggle-immersive": return toggleImmersive();
          case "toggle-mini-toc": return toggleMiniToc();
          case "open-full-toc-from-mini": toggleMiniToc(false); return openDrawer("tocDrawer");
          case "mini-toc-jump": {
            const dir = page > state.pdfPage ? "next" : (page < state.pdfPage ? "prev" : null);
            return loadPage(page, [], true, null, dir);
          }
          case "set-page-flow":
            closePopovers();
            return setPageFlowMode(val);
          case "toggle-page-flow":
            return setPageFlowMode(state.pageFlowMode === "seamless" ? "single" : "seamless");
          case "set-page-anim":
            state.pageTurnAnim = val === "on";
            localStorage.setItem("ao_page_turn_anim", state.pageTurnAnim ? "1" : "0");
            applyDisplayPrefs();
            showToast(state.pageTurnAnim ? "已开启左右丝滑翻页动画" : "已关闭翻页动画（极速瞬切）");
            return;
          case "toggle-filmstrip": closePopovers(); return toggleFilmstrip();
          case "prev-page": return turnPage(-1);
          case "next-page": return turnPage(1);
          case "zoom-in": state.fitMode = "width"; state.zoom = Math.min(2.4, +(state.zoom + 0.15).toFixed(2)); localStorage.setItem("ao_fit_mode", "width"); localStorage.setItem("ao_zoom", String(state.zoom)); applyDisplayPrefs(); if (state.pageFlowMode !== "seamless") loadPage(state.pdfPage, state.currentBboxes, false, getScrollRatio()); return;
          case "zoom-out": {
            const nextZ = Math.max(0.65, +(state.zoom - 0.15).toFixed(2));
            if (nextZ <= 1.01) {
              state.fitMode = "page"; state.zoom = 1.0;
              localStorage.setItem("ao_fit_mode", "page"); localStorage.setItem("ao_zoom", "1.0");
              applyDisplayPrefs();
            } else {
              state.fitMode = "width"; state.zoom = nextZ;
              localStorage.setItem("ao_fit_mode", "width"); localStorage.setItem("ao_zoom", String(state.zoom));
              applyDisplayPrefs(); if (state.pageFlowMode !== "seamless") loadPage(state.pdfPage, state.currentBboxes, false, getScrollRatio());
            }
            return;
          }
          case "toggle-fit-mode": return toggleFitMode();

          // Apple Pencil（钢笔 + 双模荧光 + 压感切换）
          case "toggle-pencil-bar": return togglePencilBar();
          case "toggle-margin-pad": return toggleMarginPad();
          case "clear-margin-note": return clearMarginNoteOnly();
          case "record-pen-key":
            state.recordingPenKey = !state.recordingPenKey;
            updatePenBtnSettingsUI();
            if (state.recordingPenKey) showToast("请按下蓝牙笔按键或键盘快捷键完成绑定");
            return;
          case "set-ink-tool": {
            if (val === "pen" && state.baseInkTool === "pen" && !isAnyHoldOverrideActive()) {
              return openAnchoredPopover("penTipPopover", actEl);
            }
            if (val === "pencil" && state.baseInkTool === "pencil" && !isAnyHoldOverrideActive()) {
              return openAnchoredPopover("pencilGradePopover", actEl);
            }
            if (val === "hl") {
              if ((state.baseInkTool === "hl_free" || state.baseInkTool === "hl_text") && !isAnyHoldOverrideActive()) {
                return openAnchoredPopover("hlModePopover", actEl);
              }
              closePopovers();
              return setActiveInkTool(state.hlMode || "hl_free");
            }
            if (val === "eraser" && state.baseInkTool === "eraser" && !isAnyHoldOverrideActive()) {
              return openAnchoredPopover("eraserModePopover", actEl);
            }
            closePopovers();
            return setActiveInkTool(val);
          }
          case "set-pen-style":
            state.penStyle = ["fountain", "angle_chisel", "fineliner"].includes(val) ? val : "fountain";
            localStorage.setItem("ao_pen_style", state.penStyle);
            setActiveInkTool("pen", true);
            if (state.penStyle !== "angle_chisel") {
              closePopovers();
              state._uiDismissedAt = Date.now();
            }
            showToast(state.penStyle === "angle_chisel" ? "已切换：角度扁尖钢笔（可在下方调整笔尖角度）" : (state.penStyle === "fineliner" ? "已切换：无笔锋等宽中性笔" : "已切换：带笔锋压感钢笔"));
            return;
          case "set-chisel-angle": {
            const deg = Math.max(0, Math.min(180, parseInt(val || "45", 10)));
            state.penChiselDeg = deg;
            localStorage.setItem("ao_pen_chisel_deg", String(deg));
            syncPenAndPencilSubUI();
            return;
          }
          case "set-hl-mode":
            state.hlMode = val === "hl_text" ? "hl_text" : "hl_free";
            localStorage.setItem("ao_hl_mode", state.hlMode);
            closePopovers();
            state._uiDismissedAt = Date.now();
            setActiveInkTool(state.hlMode, true);
            showToast(state.hlMode === "hl_text" ? "已切换：荧光笔 · 精准框选文字" : "已切换：荧光笔 · 随意涂（停顿拉直）");
            return;
          case "set-eraser-mode":
            state.eraserMode = val === "whole" ? "whole" : "partial";
            localStorage.setItem("ao_eraser_mode", state.eraserMode);
            closePopovers();
            state._uiDismissedAt = Date.now();
            setActiveInkTool("eraser", true);
            showToast(state.eraserMode === "whole" ? "已切换：橡皮擦 · 整笔快速擦" : "已切换：橡皮擦 · 局部精准擦");
            return;
          case "select-size-slot":
            return selectSizeSlot(actEl.dataset.slot, actEl);
          case "set-pencil-grade":
            state.pencilGrade = PENCIL_GRADES[val] ? val : "HB";
            localStorage.setItem("ao_pencil_grade", state.pencilGrade);
            closePopovers();
            state._uiDismissedAt = Date.now();
            setActiveInkTool("pencil", true);
            showToast(`已切换：${state.pencilGrade} 真实纸纹铅笔`);
            return;
          case "pick-custom-preset":
            state.customInkColor = val;
            localStorage.setItem("ao_custom_ink_color", val);
            applyCustomOrPresetColor(val);
            closePopovers();
            state._uiDismissedAt = Date.now();
            return;
          case "close-popovers":
            closePopovers();
            state._uiDismissedAt = Date.now();
            return;
          case "set-ink-color":
            applyCustomOrPresetColor(val);
            return;
          case "set-ink-width": state.inkWidth = parseFloat(val); document.querySelectorAll("#inkWidthGroup .width-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === val)); return;
          case "toggle-palm-rejection":
            state.palmRejection = !state.palmRejection;
            localStorage.setItem("ao_palm_rejection", state.palmRejection ? "1" : "0");
            updateTouchDrawUI();
            showToast(state.palmRejection ? "🖐️ 已开启智能掌侧防误触：悬停/落笔及掌侧触屏自动屏蔽误触" : "已关闭智能掌侧防误触");
            return;
          case "toggle-page-lock":
            state.lockPageWhileWriting = !state.lockPageWhileWriting;
            localStorage.setItem("ao_lock_page_writing", state.lockPageWhileWriting ? "1" : "0");
            updateTouchDrawUI();
            showToast(state.lockPageWhileWriting ? "🔒 已锁页防误触：写字手掌贴屏不动，双指滑动可滚页" : "🔓 已允许单指滚动页面");
            return;
          case "toggle-touch-draw": state.allowTouchDraw = !state.allowTouchDraw; updateTouchDrawUI(); showToast(state.allowTouchDraw ? "已允许手指/鼠标书写" : "智能防误触：仅 Apple Pencil 落笔，手指滑屏"); return;
          case "ink-undo": hideTextHlActionBar(); return undoInk();
          case "ink-redo": return redoInk();
          case "ink-clear": return clearPageInk();
          case "ink-export-png": return exportAnnotatedPng();
          case "text-hl-copy":
            if (state.lastTextHlSnippet && navigator.clipboard) {
              navigator.clipboard.writeText(state.lastTextHlSnippet).then(() => showToast("已复制精准框选文字")).catch(() => showToast("复制失败"));
            }
            return;
          case "text-hl-ask-ai":
            hideTextHlActionBar();
            return openAiModal(state.lastTextHlSnippet, "");
          case "text-hl-save-note":
            hideTextHlActionBar();
            openNotesDrawer().then(() => {
              $("noteTitleInput").value = `${state.currentSectionTitle || formatPageLabel(state.pdfPage, state.bookPage)} 摘录`;
              $("noteContentInput").value = state.lastTextHlSnippet;
            });
            return;
          case "text-hl-undo": hideTextHlActionBar(); return undoInk();
          case "text-hl-close": return hideTextHlActionBar();

          // 书架与书籍分类管理
          case "set-lib-cat": state.libraryCategory = val || "ALL"; return renderLibraryView();
          case "open-book": return selectBook(actEl.dataset.bookId, null, actEl.dataset.targetMode || "reader");
          case "resume-last-book": return selectBook(actEl.dataset.bookId, parseInt(actEl.dataset.page || "0", 10) || null, "reader");
          case "pin-book": {
            const bid = actEl.dataset.bookId, pinned = actEl.dataset.pinned === "1";
            await apiJson(`/api/books/${encodeURIComponent(bid)}/meta`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_pinned: !pinned }) });
            showToast(!pinned ? "已置顶该教材" : "已取消置顶");
            return loadBooksList(true);
          }
          case "edit-book-meta": return openBookMetaEditor(actEl.dataset.bookId);
          case "delete-book": return deleteBookById(actEl.dataset.bookId);
          case "open-category-manager": return openCategoryManagerModal();

          // 手写批注、书签、高亮删除
          case "delete-ink-page": {
            const bid = actEl.dataset.bookId || state.bookId;
            if (!confirm(`确定删除 ${formatPageLabel(page)} 的全部手写批注与留白笔记？`)) return;
            await apiJson(`/api/ink?book_id=${encodeURIComponent(bid)}&pdf_page=${page}`, { method: "DELETE" });
            if (bid === state.bookId && page === state.pdfPage) {
              state.pageStrokes = []; state.marginStrokes = []; state.marginNote = "";
              if ($("marginNoteInput")) $("marginNoteInput").value = "";
              invalidateCommittedLayer("page"); invalidateCommittedLayer("margin");
              redrawCanvas("page"); redrawCanvas("margin"); updateInkSaveBadge("Pencil就绪");
            }
            showToast("已删除该页手写批注");
            if (!$("tocDrawer").classList.contains("hidden")) renderTocDrawerContent();
            if (state.mode === "hub" && state.hubTab === "vault") renderHubVault();
            return;
          }
          case "clear-all-book-ink": {
            if (!confirm("确定清空当前书籍的全部手写批注页？此操作不可撤销。")) return;
            await apiJson(`/api/ink?book_id=${encodeURIComponent(state.bookId)}&clear_all=true`, { method: "DELETE" });
            state.pageStrokes = []; state.marginStrokes = []; state.marginNote = "";
            if ($("marginNoteInput")) $("marginNoteInput").value = "";
            invalidateCommittedLayer("page"); invalidateCommittedLayer("margin");
            redrawCanvas("page"); redrawCanvas("margin"); updateInkSaveBadge("Pencil就绪");
            showToast("已清空本书全部手写批注");
            return renderHubVault();
          }
          case "delete-bookmark": {
            const bmId = actEl.dataset.id;
            await apiJson(`/api/bookmarks/${bmId}`, { method: "DELETE" });
            if (page) state.bookmarksSet.delete(page);
            updateBookmarkBtnUI();
            showToast("已删除书签");
            if (!$("tocDrawer").classList.contains("hidden")) renderTocDrawerContent();
            if (state.mode === "hub" && state.hubTab === "vault") renderHubVault();
            return;
          }
          case "delete-highlight": {
            await apiJson(`/api/highlights/${actEl.dataset.id}`, { method: "DELETE" });
            const lidx = parseInt(actEl.dataset.lineIdx || "-1", 10);
            if (page === state.pdfPage && lidx >= 0) {
              state.pageHighlights.delete(lidx);
              document.querySelector(`.ocr-line[data-line-idx="${lidx}"]`)?.classList.remove("hl-yellow", "hl-green", "hl-red");
            }
            showToast("已删除荧光高亮");
            if (state.mode === "hub" && state.hubTab === "vault") renderHubVault();
            return;
          }
          case "toggle-vault-scope":
            state.vaultScopeBook = state.vaultScopeBook === "current" ? "all" : "current";
            return renderHubVault();

          // 云端/离线 AI、右上角 API 详细设置与清爽专题库切换
          case "open-ai-settings": return openAiSettingsModal();
          case "toggle-ai-handoff-pane":
            $("aiModalCard")?.classList.toggle("handoff-collapsed");
            return;
          case "select-ai-provider":
            state.aiActiveProvider = val || "local";
            syncAiProviderUI();
            return saveAiConfigFromUI(true);
          case "toggle-ai-config": $("aiConfigPanel")?.classList.toggle("hidden"); return;
          case "pick-ai-model":
            $("aiModelInput").value = val || "";
            document.querySelectorAll("#aiModelChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.val === val));
            return;
          case "save-ai-config": return saveAiConfigFromUI(false);
          case "test-ai-conn": return testAiConnection();
          case "set-ai-budget":
            state.aiBudgetMode = val || "compact";
            document.querySelectorAll("#aiBudgetGroup .chip").forEach((c) => c.classList.toggle("active", c.dataset.val === state.aiBudgetMode));
            return saveAiConfigFromUI(true);
          case "preview-ai-context": return previewAiContext();
          case "close-ai-preview": $("aiContextPreviewBox")?.classList.add("hidden"); return;
          case "clear-ai-quote": state.aiSelectedQuote = ""; return renderAiAttachBar();
          case "clear-ai-relay": state.aiRelayHandoff = null; renderAiAttachBar(); return renderAiHandoffsList();
          case "new-ai-thread":
            state.aiRelayHandoff = null; state.aiSelectedQuote = ""; state.aiCurrentHandoffId = null;
            if ($("llmQuestionInput")) { $("llmQuestionInput").value = ""; $("llmQuestionInput").focus(); }
            renderAiAttachBar(); renderAiHandoffsList();
            showToast("已开启独立新提问（不携带旧专题上下文）");
            return;
          case "generate-ai-diagram": return generateAiDiagram();
          case "cross-book-ai": return openCrossBookCompareModal();
          case "export-book-handoffs": return exportBookHandoffsMarkdown();
          case "open-current-diagram-lightbox":
            return openSvgDiagramLightbox(state.aiCurrentDiagramSvg, actEl.dataset.title || "AI 临床示意图", null, actEl.dataset.bookId || state.bookId);
          case "open-handoff-diagram": {
            const hd = state.aiHandoffs.find((x) => String(x.id) === String(actEl.dataset.id));
            if (hd && hd.diagram_svg) openSvgDiagramLightbox(hd.diagram_svg, hd.question, hd.pdf_page, hd.book_id);
            return;
          }
          case "handoff-gen-diagram": {
            const hd = state.aiHandoffs.find((x) => String(x.id) === String(actEl.dataset.id));
            if (!hd) return;
            if (hd.diagram_svg) return openSvgDiagramLightbox(hd.diagram_svg, hd.question, hd.pdf_page, hd.book_id);
            return generateAiDiagram({ query: hd.question, answerText: hd.full_answer || "", handoffId: hd.id });
          }
          case "handoff-cross-book": {
            const hd = state.aiHandoffs.find((x) => String(x.id) === String(actEl.dataset.id));
            if (hd) openCrossBookCompareModal(hd.question);
            return;
          }
          case "handoff-to-note":
            await apiJson(`/api/ai/handoffs/${actEl.dataset.id}/to-note`, { method: "POST" });
            showToast("已收入本书「临床学习笔记」");
            return;
          case "create-local-handoff": return createLocalHandoffForPage();
          case "relay-handoff": {
            const hd = state.aiHandoffs.find((x) => String(x.id) === String(actEl.dataset.id));
            if (hd) {
              state.aiRelayHandoff = (state.aiRelayHandoff && state.aiRelayHandoff.id === hd.id) ? null : hd;
              renderAiAttachBar();
              renderAiHandoffsList();
              if (state.aiRelayHandoff) {
                $("llmQuestionInput")?.focus();
                showToast(`已挂载专题 #${hd.id}，直接输入追问即可（省 ~85% Token）`);
              }
            }
            return;
          }
          case "pin-handoff": {
            const pinned = actEl.dataset.pinned === "1";
            await apiJson(`/api/ai/handoffs/${actEl.dataset.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_pinned: !pinned }) });
            return loadAiHandoffs();
          }
          case "delete-handoff":
            if (!confirm("确定删除此条临床专题卡？")) return;
            await apiJson(`/api/ai/handoffs/${actEl.dataset.id}`, { method: "DELETE" });
            if (state.aiRelayHandoff && String(state.aiRelayHandoff.id) === String(actEl.dataset.id)) { state.aiRelayHandoff = null; renderAiAttachBar(); }
            showToast("已删除专题卡");
            return loadAiHandoffs();
          case "handoff-to-card":
            await apiJson(`/api/ai/handoffs/${actEl.dataset.id}/to-flashcard`, { method: "POST" });
            showToast("已转化为带图 SRS 抽认卡，可在「学习与题库」复习");
            return;
          case "ai-jump-page": {
            const targetBid = actEl.dataset.bookId || state.bookId;
            let bbs = [];
            try { bbs = JSON.parse(actEl.dataset.bboxes || "[]"); } catch (_) {}
            if (!bbs.length && state.aiCurrentPageBboxes && state.aiCurrentPageBboxes[String(page)]) {
              bbs = state.aiCurrentPageBboxes[String(page)];
            }
            closeModals();
            if (targetBid !== state.bookId) {
              await selectBook(targetBid, page, "reader");
            } else {
              switchMode("reader");
              await loadPage(page, bbs, true);
            }
            return;
          }
          case "ai-open-xref": {
            const targetBid = actEl.dataset.bookId || state.bookId;
            const lbl = actEl.dataset.label || "";
            if (!lbl) return;
            let res = await apiJson(`/api/figures/lookup?book_id=${encodeURIComponent(targetBid)}&label=${encodeURIComponent(lbl)}`);
            if (res.found) {
              return openTextbookFigureLightbox(targetBid, res.fig_id, res.pdf_page, `${res.label} ${res.caption || ""}`);
            }
            const fSearch = await apiJson(`/api/figures?book_id=${encodeURIComponent(targetBid)}&q=${encodeURIComponent(lbl)}&limit=1`);
            if (fSearch.items && fSearch.items.length) {
              const f = fSearch.items[0];
              return openTextbookFigureLightbox(targetBid, f.fig_id, f.pdf_page, `${f.label} ${f.caption || ""}`);
            }
            showToast(`本书图谱库中未找到 ${lbl}`);
            return;
          }

          // 四步学习与疑问本
          case "start-section-study": return startSectionStudy(JSON.parse(actEl.dataset.sec));
          case "open-five-questions": return openFiveQuestionsModal();
          case "launch-section-quiz": return launchSectionQuiz();
          case "exit-study-bar": state.activeStudySection = null; updateStudyStepBarTitle(); return;
          case "new-doubt": return openDoubtEditor(null);
          case "edit-doubt": return openDoubtEditor({ id: actEl.dataset.id, question: actEl.dataset.q, answer_summary: actEl.dataset.ans, status: actEl.dataset.status });
          case "search-doubt": return runSearch(actEl.dataset.q);
          case "delete-doubt": await apiJson(`/api/doubts/${actEl.dataset.id}`, { method: "DELETE" }); showToast("已删除疑问"); return loadHubPlan();
          case "doubt-to-card": await apiJson(`/api/doubts/${actEl.dataset.id}/to-flashcard`, { method: "POST" }); showToast("已转化为永久 SRS 抽认卡"); return loadHubPlan();

          // 排版与主题（阅读视图固定仅保留原版高清）
          case "set-view-mode": state.viewMode = "image"; applyDisplayPrefs(); return;
          case "native-pick-pdfs": {
            const cat = $("importCategorySelect")?.value || "创伤骨科";
            postNativeMessage({ action: "pickPDFs", category: cat });
            return;
          }
          case "open-pc-sync-modal": closePopovers(); return openPcSyncModal();
          case "open-airdrop-modal": return openAirdropModal(actEl.dataset.bookId || null);
          case "airdrop-select-all":
            airdropSelectedIds = new Set((state.books || []).map((b) => b.book_id));
            return renderAirdropBooksList();
          case "airdrop-select-current":
            airdropSelectedIds = new Set(state.bookId ? [state.bookId] : []);
            return renderAirdropBooksList();
          case "airdrop-select-none":
            airdropSelectedIds = new Set();
            return renderAirdropBooksList();
          case "airdrop-send": return triggerAirDropSend(actEl.dataset.mode || "aopack");
          case "open-ota-modal": return openOtaUpdateModal();
          case "ota-scan-qr": postNativeMessage({ action: "scanSyncQR", purpose: "ota" }); return;
          case "ota-check": return checkOtaUpdate(false);
          case "ota-apply": return applyOtaUpdate();
          case "ota-reset": return resetOtaUpdate();
          case "native-scan-sync-qr": postNativeMessage({ action: "scanSyncQR" }); return;
          case "pc-sync-probe": return probePcSyncManifest();
          case "pc-sync-select-unsynced": {
            const localIds = new Set((state.books || []).map((b) => b.book_id));
            pcSyncSelectedIds = new Set(pcSyncManifestBooks.filter((b) => !localIds.has(b.book_id)).map((b) => b.book_id));
            return renderPcSyncBookRows();
          }
          case "pc-sync-select-all":
            pcSyncSelectedIds = new Set(pcSyncManifestBooks.map((b) => b.book_id));
            return renderPcSyncBookRows();
          case "pc-sync-select-none":
            pcSyncSelectedIds = new Set();
            return renderPcSyncBookRows();
          case "pc-sync-start": return startPcWifiSync();
          case "pc-sync-cancel": await apiJson("/api/local-sync/cancel", { method: "POST" }); showToast("已请求停止同步"); return;
          case "usb-scan-packs": return triggerUsbPackScan();
          case "pc-export-usb-packs": return pcExportUsbPacks();
          case "set-font-family": state.fontFamily = val; localStorage.setItem("ao_font_family", val); applyDisplayPrefs(); return;
          case "set-theme": state.theme = val; localStorage.setItem("ao_theme", val); if (val === "dark" && state.pageFilter === "normal") state.pageFilter = "warm"; else if (val !== "dark" && state.pageFilter !== "normal") state.pageFilter = "normal"; localStorage.setItem("ao_page_filter", state.pageFilter); applyDisplayPrefs(); return;
          case "set-page-filter": state.pageFilter = val; localStorage.setItem("ao_page_filter", val); applyDisplayPrefs(); return;
          case "font-inc": state.fontSize = Math.min(24, state.fontSize + 1); localStorage.setItem("ao_font_size", String(state.fontSize)); applyDisplayPrefs(); return;
          case "font-dec": state.fontSize = Math.max(13, state.fontSize - 1); localStorage.setItem("ao_font_size", String(state.fontSize)); applyDisplayPrefs(); return;
          case "set-hl-color": state.hlColor = val; document.querySelectorAll("#hlColorGroup .hl-dot-btn").forEach((b) => b.classList.toggle("active", b.dataset.val === val)); return;

          // 更多与题库
          case "open-ipad-modal": return openIpadModal();
          case "open-llm-modal": return openAiModal();
          case "check-llm": return checkLocalLlm();
          case "start-lms": await apiJson("/api/local-llm/start-lmstudio", { method: "POST" }); showToast("已发送 LM Studio 启动命令"); return;
          case "ask-llm": return askLocalLlm();
          case "open-import-modal": populateImportCategories(); renderImportStagingList(); pollImportQueue(true); return openModal("importModal");
          case "apply-batch-category": {
            const cat = $("importCategorySelect")?.value || "未分类";
            state.importStagedFiles.forEach((it) => { it.category = cat; });
            renderImportStagingList();
            showToast(`已将待导列表全部设为「${cat}」`);
            return;
          }
          case "remove-staged-file":
            state.importStagedFiles = state.importStagedFiles.filter((x) => x.uid !== val);
            return renderImportStagingList();
          case "clear-import-staging":
            state.importStagedFiles = [];
            if ($("importPdfFile")) $("importPdfFile").value = "";
            return renderImportStagingList();
          case "cancel-import-job":
            await apiJson(`/api/books/import-queue/${encodeURIComponent(val)}/cancel`, { method: "POST" });
            showToast("已取消该排队导入任务");
            return pollImportQueue(true);
          case "clear-finished-imports":
            await apiJson("/api/books/import-queue/clear-finished", { method: "POST" });
            return pollImportQueue(true);
          case "submit-import": return submitPdfImport();
          case "native-switch-server": closePopovers(); if (!postNativeMessage({ action: "openServerSetup" })) showToast("当前在浏览器运行，请直接在地址栏切换服务器地址"); return;
          case "export-searchable-pdf": closePopovers(); openExportUrl(`/api/books/${encodeURIComponent(state.bookId)}/export-searchable-pdf`); return;
          case "export-study-backup": closePopovers(); openExportUrl("/api/study/export"); return;
          case "shutdown-server": closePopovers(); if (confirm("确认完全退出后台知识库服务？")) { await apiJson("/api/admin/shutdown", { method: "POST" }); showToast("后台服务已安全退出"); } return;
          case "save-note": return saveNewNote();
          case "edit-note": return openEditNoteModal(actEl.dataset.id, actEl.dataset.title, actEl.dataset.content, actEl.dataset.tags);
          case "delete-note": if (!confirm("确定删除此条临床笔记？")) return; await apiJson(`/api/notes/${actEl.dataset.id}`, { method: "DELETE" }); showToast("已删除笔记"); if (!$("notesDrawer").classList.contains("hidden")) refreshNotesDrawerList(); if (state.mode === "hub" && state.hubTab === "vault") renderHubVault(); return;
          case "set-srs-mode": state.srsMode = val; return loadHubFlashcards(true);
          case "srs-flip": state.srsFlipped = !state.srsFlipped; return renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category))));
          case "srs-rate": return rateCurrentFlashcard(parseInt(val, 10));
          case "srs-prev": if (state.srsQueue.length) { state.srsIndex = (state.srsIndex - 1 + state.srsQueue.length) % state.srsQueue.length; state.srsFlipped = false; renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category)))); } return;
          case "srs-next": if (state.srsQueue.length) { state.srsIndex = (state.srsIndex + 1) % state.srsQueue.length; state.srsFlipped = false; renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category)))); } return;
          case "new-flashcard": return openFlashcardEditor(null);
          case "edit-flashcard": { const c = state.srsQueue.find((x) => String(x.id) === String(actEl.dataset.id)); if (c) openFlashcardEditor(c); return; }
          case "set-glossary-letter": state.glossaryLetter = val; return loadHubGlossary();
          case "set-vault-tab": state.vaultSubTab = val; return renderHubVault();
          case "set-hub-fig-scope":
            state.hubFigScope = val === "current" ? "current" : "all";
            return loadHubFigures();
          case "open-lightbox":
            return openTextbookFigureLightbox(actEl.dataset.bookId || state.bookId, parseInt(actEl.dataset.figId, 10), page, actEl.dataset.cap || "", actEl.dataset.ctx || "");
        }
        return;
      }
      if (!e.target.closest(".popover")) closePopovers();
    });

    $("lightboxJumpBtn").onclick = async () => {
      if (!state.lightboxItem || !state.lightboxItem.pdfPage) return;
      const p = state.lightboxItem.pdfPage, bid = state.lightboxItem.bookId || state.bookId;
      closeLightbox(); closeModals(); closeDrawers();
      if (bid !== state.bookId) await selectBook(bid, p, "reader");
      else { switchMode("reader"); loadPage(p, [], true); }
    };
    $("lightboxPinBtn").onclick = async () => {
      if (!state.lightboxItem || !state.lightboxItem.pdfPage) return;
      const p = state.lightboxItem.pdfPage, bid = state.lightboxItem.bookId || state.bookId;
      closeLightbox(); closeModals(); closeDrawers();
      if (bid !== state.bookId) await selectBook(bid, p, "reader");
      else switchMode("reader");
      togglePinPage(p);
    };
    if ($("lightboxDownloadBtn")) {
      $("lightboxDownloadBtn").onclick = () => {
        const it = state.lightboxItem;
        if (!it || it.mode !== "svg" || !it.dataUrl) return;
        const img = new Image();
        img.onload = () => {
          const cv = document.createElement("canvas");
          cv.width = 1720; cv.height = 1000;
          const ctx = cv.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          downloadDataUrlOrWeb(`${(it.cap || "临床示意图").slice(0, 24)}.png`, cv.toDataURL("image/png"));
          showToast("已导出高清临床示意图 PNG");
        };
        img.src = it.dataUrl;
      };
    }
    if ($("lightboxToCardBtn")) {
      $("lightboxToCardBtn").onclick = async () => {
        const it = state.lightboxItem;
        if (!it) return;
        const imgUrl = it.mode === "svg" ? it.dataUrl : (it.hdUrl || figureThumbUrl(it.bookId || state.bookId, it.figId, 180));
        await apiJson("/api/flashcards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            book_id: it.bookId || state.bookId,
            category: "读片与手术图卡",
            question: it.cap || "请辨认图中解剖结构与关键操作步骤",
            answer: it.pdfPage ? `详见 ${formatPageLabel(it.pdfPage, null, getBookOffsetById(it.bookId || state.bookId))} 原书图解` : "AI 临床教学示意图核心要点",
            pdf_page: it.pdfPage || null,
            tags: "图谱抽认卡",
            image_url: imgUrl,
          }),
        });
        showToast("已存为读片抽认卡（学习与题库 → 抽认卡 → 读片图卡）");
      };
    }
  }

  // ==================== 输入绑定、原书页码直跳与快捷键 ====================
  function bindInputsAndShortcuts() {
    $("searchForm").addEventListener("submit", (e) => { e.preventDefault(); runSearch($("searchInput").value); });
    $("wikiSearchForm").addEventListener("submit", (e) => { e.preventDefault(); runSearch($("wikiSearchInput").value); });
    $("searchInput").addEventListener("input", () => $("searchClearBtn").classList.toggle("visible", $("searchInput").value.length > 0));
    $("regionSelect").addEventListener("change", (e) => { state.regionFilter = e.target.value; if (state.lastQuery) runSearch(state.lastQuery); });
    $("marginNoteInput").addEventListener("input", (e) => { state.marginNote = e.target.value; scheduleInkSave(); });

    const slider = $("pageSlider"), bubble = $("scrubberBubble");
    slider.addEventListener("input", () => {
      const p = parseInt(slider.value, 10), lf = findTocLeafForPage(p);
      bubble.textContent = lf ? `${formatPageLabel(p)} · ${lf.title.slice(0, 18)}` : formatPageLabel(p);
      bubble.classList.remove("hidden");
    });
    slider.addEventListener("change", () => { bubble.classList.add("hidden"); loadPage(parseInt(slider.value, 10), [], false); });

    // 原书页码直跳：输入 492 自动换算为 PDF 520（492 + 28）
    $("pageJumpInput").addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const val = parseInt($("pageJumpInput").value, 10);
      if (isNaN(val) || val < 1) return;
      const targetPdf = state.pageOffset > 0 && val <= (state.totalPages - state.pageOffset) ? val + state.pageOffset : val;
      loadPage(targetPdf, [], true);
    });

    $("tocFilterInput").addEventListener("input", (e) => renderTocList(e.target.value));
    function bindImeDebounced(el, cb, delay = 220) {
      let comp = false, t = null;
      el.addEventListener("compositionstart", () => { comp = true; });
      el.addEventListener("compositionend", () => { comp = false; clearTimeout(t); t = setTimeout(cb, 80); });
      el.addEventListener("input", () => { if (!comp) { clearTimeout(t); t = setTimeout(cb, delay); } });
    }
    bindImeDebounced($("hubGlossaryInput"), loadHubGlossary);
    bindImeDebounced($("hubFigSearchInput"), loadHubFigures);
    if ($("aiHandoffSearchInput")) bindImeDebounced($("aiHandoffSearchInput"), loadAiHandoffs);
    if ($("librarySearchInput")) bindImeDebounced($("librarySearchInput"), () => { state.librarySearch = $("librarySearchInput").value.trim().toLowerCase(); renderLibraryView(); }, 150);
    if ($("llmQuestionInput")) $("llmQuestionInput").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askLocalLlm(); } });
    $("hubFigTypeSelect").addEventListener("change", loadHubFigures);

    // 批量导入拖拽与多文件选择监听
    const dropZone = $("importDropZone"), fileIn = $("importPdfFile");
    if (dropZone && fileIn) {
      dropZone.addEventListener("click", () => fileIn.click());
      fileIn.addEventListener("change", (e) => { addFilesToImportStaging(e.target.files); fileIn.value = ""; });
      dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("dragover"); });
      dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
      dropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropZone.classList.remove("dragover");
        addFilesToImportStaging(e.dataTransfer?.files);
      });
    }

    // 左下角 Mini 小目录快速筛选 + 手术图谱归档筛选联动 + AirDrop 分类快选
    if ($("airdropCatSelect")) $("airdropCatSelect").addEventListener("change", (e) => {
      const cat = e.target.value;
      if (!cat) return;
      airdropSelectedIds = new Set((state.books || []).filter((b) => (b.category || "未分类") === cat).map((b) => b.book_id));
      renderAirdropBooksList();
      e.target.value = "";
    });
    if ($("airdropIncludeStudyChk")) $("airdropIncludeStudyChk").addEventListener("change", (e) => {
      localStorage.setItem("ao_airdrop_inc_study", e.target.checked ? "1" : "0");
    });
    if ($("hubFigAnatomySelect")) $("hubFigAnatomySelect").addEventListener("change", () => loadHubFigures());
    if ($("hubFigTopicSelect")) $("hubFigTopicSelect").addEventListener("change", () => loadHubFigures());
    if ($("miniTocFilterInput")) {
      $("miniTocFilterInput").addEventListener("input", (e) => {
        state.miniTocFilter = e.target.value || "";
        renderMiniToc(state.miniTocFilter);
      });
    }

    // 仅记录 Apple Pencil/鼠标主动点选工具栏的时间戳，绝不因掌侧 touch 碰触胶囊而误删短笔画！
    document.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch" && e.target && e.target.closest("#pencilToolbar, .popover")) {
        state._lastToolbarTouchAt = Date.now();
      }
    }, { capture: true });

    // 自定义调色板色相 / 明暗滑块与 Hex 输入
    const applyHslSliders = () => {
      const h = parseInt($("customHueRange")?.value || "174", 10);
      const l = parseInt($("customLightRange")?.value || "32", 10);
      const hex = hslToHex(h, 78, l);
      state.customInkColor = hex;
      localStorage.setItem("ao_custom_ink_color", hex);
      applyCustomOrPresetColor(hex);
    };
    if ($("customHueRange")) $("customHueRange").addEventListener("input", applyHslSliders);
    if ($("customLightRange")) $("customLightRange").addEventListener("input", applyHslSliders);
    if ($("customHexInput")) {
      $("customHexInput").addEventListener("input", (e) => {
        const v = (e.target.value || "").trim();
        if (/^#[0-9a-f]{6}$/i.test(v)) {
          state.customInkColor = v;
          localStorage.setItem("ao_custom_ink_color", v);
          applyCustomOrPresetColor(v);
        }
      });
    }

    // 小/中/大本区间 1-10 档微调滑轨 + 角度钢笔角度滑轨与旋转跟随开关 + 笔尖悬停预览开关
    if ($("sizeLevelRange")) {
      $("sizeLevelRange").addEventListener("input", (e) => {
        const lvl = Math.max(1, Math.min(10, parseInt(e.target.value || "5", 10)));
        if (state.inkTool === "eraser") {
          state.eraserSizeSlots[state.eraserActiveSlot] = lvl;
          localStorage.setItem("ao_eraser_tier_lvls", JSON.stringify(state.eraserSizeSlots));
        } else {
          state.drawSizeSlots[state.drawActiveSlot] = lvl;
          localStorage.setItem("ao_draw_tier_lvls", JSON.stringify(state.drawSizeSlots));
        }
        syncSizeSlotsUI();
      });
    }
    if ($("chiselAngleRange")) {
      $("chiselAngleRange").addEventListener("input", (e) => {
        const deg = Math.max(0, Math.min(180, parseInt(e.target.value || "45", 10)));
        state.penChiselDeg = deg;
        localStorage.setItem("ao_pen_chisel_deg", String(deg));
        syncPenAndPencilSubUI();
      });
    }
    if ($("penRotateFollowChk")) {
      $("penRotateFollowChk").addEventListener("change", (e) => {
        state.penRotateFollow = e.target.checked;
        localStorage.setItem("ao_pen_rotate_follow", state.penRotateFollow ? "1" : "0");
        showToast(state.penRotateFollow ? "已开启：实时跟随 Apple Pencil 旋转角度" : `已锁定笔尖角度为 ${state.penChiselDeg}°`);
      });
    }
    if ($("penHoverEnabledChk")) {
      $("penHoverEnabledChk").addEventListener("change", (e) => {
        state.penHoverEnabled = e.target.checked;
        localStorage.setItem("ao_pen_hover", state.penHoverEnabled ? "1" : "0");
        if (!state.penHoverEnabled) {
          clearHoverNibPreview($("penHoverCanvas"));
          clearHoverNibPreview($("marginHoverCanvas"));
        }
        showToast(state.penHoverEnabled ? "已开启 Apple Pencil 笔尖靠近悬停预览" : "已关闭悬停预览");
      });
    }

    // 手写笔按键设置控件 + 屏幕侧边「按住即橡皮」弹簧键
    if ($("penBtnEraserEnabledChk")) $("penBtnEraserEnabledChk").addEventListener("change", (e) => {
      state.penBtnEraserEnabled = e.target.checked;
      localStorage.setItem("ao_pen_btn_en", state.penBtnEraserEnabled ? "1" : "0");
      if (!state.penBtnEraserEnabled) { state.barrelBtnHeld = false; state.keyBtnHeld = false; state.thumbBtnHeld = false; state.nativeSqueezeHeld = false; state.nativeLatchActive = false; applyEffectiveInkTool(true); }
      updatePenBtnSettingsUI();
    });
    if ($("penBtnTargetSelect")) $("penBtnTargetSelect").addEventListener("change", (e) => {
      state.penBtnTarget = e.target.value;
      localStorage.setItem("ao_pen_btn_target", state.penBtnTarget);
      updatePenBtnSettingsUI();
    });
    if ($("applePencilNativeModeSelect")) $("applePencilNativeModeSelect").addEventListener("change", (e) => {
      state.applePencilNativeMode = e.target.value;
      localStorage.setItem("ao_pencil_native_mode", state.applePencilNativeMode);
      state.nativeLatchActive = false;
      state.nativeSqueezeHeld = false;
      applyEffectiveInkTool(true);
      showToast("已更新 Apple Pencil 原生笔杆模式");
    });
    if ($("showThumbEraserChk")) $("showThumbEraserChk").addEventListener("change", (e) => {
      state.showThumbEraserBtn = e.target.checked;
      localStorage.setItem("ao_thumb_eraser", state.showThumbEraserBtn ? "1" : "0");
      updatePenBtnSettingsUI();
    });

    const thumbBtn = $("thumbHoldEraserBtn");
    if (thumbBtn) {
      thumbBtn.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); });
      thumbBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault(); e.stopPropagation();
        try { thumbBtn.setPointerCapture(e.pointerId); } catch (_) {}
        setHoldFlag("thumbBtnHeld", true, e.clientX, e.clientY);
      });
      const releaseThumb = (e) => {
        e.preventDefault(); e.stopPropagation();
        setHoldFlag("thumbBtnHeld", false, e.clientX, e.clientY);
      };
      thumbBtn.addEventListener("pointerup", releaseThumb);
      thumbBtn.addEventListener("pointercancel", releaseThumb);
      thumbBtn.addEventListener("lostpointercapture", () => setHoldFlag("thumbBtnHeld", false));
    }

    document.addEventListener("keyup", (e) => {
      if (state.penBtnEraserEnabled && e.code === state.penHoldKeyCode) {
        setHoldFlag("keyBtnHeld", false);
        reportPenSignal(`keyup: code=${e.code} → 松手恢复 ${INK_TOOL_LABELS[state.inkTool]}`);
      }
    });
    window.addEventListener("blur", () => {
      state.barrelBtnHeld = false; state.keyBtnHeld = false; state.thumbBtnHeld = false; state.nativeSqueezeHeld = false;
      applyEffectiveInkTool(true);
    });
    window.addEventListener("ao-native-ready", syncNativeIpadCapabilities);

    document.addEventListener("keydown", (e) => {
      if (state.recordingPenKey) {
        e.preventDefault();
        state.penHoldKeyCode = e.code;
        state.recordingPenKey = false;
        localStorage.setItem("ao_pen_hold_key", e.code);
        updatePenBtnSettingsUI();
        reportPenSignal(`已绑定笔键/快捷键: ${e.code}`);
        showToast(`已绑定按住键：${e.code}`);
        return;
      }
      if (e.key === "Escape") return closeTopLayer();
      if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); return navBack(); }
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (state.mode === "reader" && state.penBtnEraserEnabled && e.code === state.penHoldKeyCode && !e.repeat) {
        setHoldFlag("keyBtnHeld", true);
        reportPenSignal(`keydown: code=${e.code} → 按住切换 ${INK_TOOL_LABELS[state.inkTool]}`);
        return;
      }

      if (state.mode === "hub" && state.hubTab === "flashcards") {
        if (e.code === "Space") { e.preventDefault(); state.srsFlipped = !state.srsFlipped; renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category)))); }
        else if (e.key === "1") rateCurrentFlashcard(0);
        else if (e.key === "2") rateCurrentFlashcard(1);
        else if (e.key === "3") rateCurrentFlashcard(2);
        else if (e.key === "ArrowRight" && state.srsQueue.length) { state.srsIndex = (state.srsIndex + 1) % state.srsQueue.length; state.srsFlipped = false; renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category)))); }
        else if (e.key === "ArrowLeft" && state.srsQueue.length) { state.srsIndex = (state.srsIndex - 1 + state.srsQueue.length) % state.srsQueue.length; state.srsFlipped = false; renderSrsStage(Array.from(new Set(state.allFlashcards.map((c) => c.category)))); }
        return;
      }

      if (state.mode === "reader") {
        if (e.key === "ArrowRight" && state.pdfPage < state.totalPages) turnPage(1);
        else if (e.key === "ArrowLeft" && state.pdfPage > 1) turnPage(-1);
        else if (e.key === "f" || e.key === "F") toggleImmersive();
        else if (e.key === "p" || e.key === "P") togglePencilBar();
      }
      if (e.key === "m" || e.key === "M") openDrawer("tocDrawer");
      else if (e.key === "/") { e.preventDefault(); switchMode("wiki"); $("wikiSearchInput").focus(); }
    });

    const flushAllBeacon = () => { if (state.inkDirty) scheduleInkSave(true, true); saveReadingState(true, true); };
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushAllBeacon(); });
    window.addEventListener("pagehide", flushAllBeacon);

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => { resizeAndRedrawCanvas("page"); if (state.marginOpen) resizeAndRedrawCanvas("margin"); });
      ro.observe($("pageFrameWrap")); ro.observe($("marginCanvasWrap"));
    }
    window.addEventListener("resize", () => { closePopovers(); applyPageZoomWidth(); });
  }

  // ==================== 前端书架、分类管理与丝滑切书 ====================
  function populateImportCategories() {
    const sel = $("importCategorySelect");
    if (!sel) return;
    const cats = state.categories.length ? state.categories : ["创伤骨科", "关节外科", "脊柱外科", "运动医学", "未分类"];
    sel.innerHTML = cats.map((c) => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join("");
  }

  async function loadBooksList(renderLib = false) {
    const data = await apiJson("/api/books");
    state.books = data.books || [];
    state.categories = data.categories || ["创伤骨科", "关节外科", "脊柱外科", "运动医学", "未分类"];
    if (data.last_active_book_id) state.lastActiveBookId = data.last_active_book_id;
    populateImportCategories();
    if (renderLib || state.mode === "library") renderLibraryView();
  }

  function renderLibraryView() {
    const books = state.books || [];
    const cats = state.categories || [];

    // 1. 顶部上次阅读一键续读横幅
    const resumeBanner = $("libraryResumeBanner");
    const lastBook = books.find((b) => b.book_id === state.lastActiveBookId) || books[0];
    if (resumeBanner && lastBook) {
      const lp = lastBook.last_pdf_page || ((lastBook.page_offset || 0) + 1);
      const lbp = lastBook.last_book_page;
      const pgTxt = formatPageLabel(lp, lbp, lastBook.page_offset || 0);
      const totBody = Math.max(1, (lastBook.total_pages || 1) - (lastBook.page_offset || 0));
      const pct = Math.min(100, Math.round(((lastBook.visited_pages_count || 0) / totBody) * 100));
      resumeBanner.innerHTML = `
        <div class="library-resume-left">
          <img class="library-resume-cover" src="${escHtml(lastBook.cover_url)}" alt="封面" />
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
              <span class="badge badge-accent">上次精读</span>
              <span class="badge">${escHtml(lastBook.category || "未分类")}</span>
              <span style="font-size:12px;color:var(--text-3);">已精读 ${pct}%</span>
            </div>
            <div style="font-size:16px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(lastBook.title)}</div>
            <div style="font-size:12.5px;color:var(--text-2);margin-top:2px;">上次位置：<strong>${escHtml(pgTxt)}</strong>${lastBook.last_section_title ? " · " + escHtml(lastBook.last_section_title) : ""}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-shrink:0;">
          <button type="button" class="btn-primary" data-action="resume-last-book" data-book-id="${escHtml(lastBook.book_id)}" data-page="${lp}">继续上次精读 →</button>
          <button type="button" class="btn-secondary" data-action="open-book" data-book-id="${escHtml(lastBook.book_id)}" data-target-mode="wiki">进入临床百科</button>
        </div>`;
      resumeBanner.classList.remove("hidden");
    } else if (resumeBanner) {
      resumeBanner.classList.add("hidden");
    }

    // 2. 分类筛选胶囊栏
    const catCounts = { ALL: books.length, PINNED: books.filter((b) => b.is_pinned).length };
    books.forEach((b) => { const c = b.category || "未分类"; catCounts[c] = (catCounts[c] || 0) + 1; });
    const catHtml = [
      `<button type="button" class="chip${state.libraryCategory === "ALL" ? " active" : ""}" data-action="set-lib-cat" data-val="ALL">全部书籍 (${catCounts.ALL})</button>`,
      `<button type="button" class="chip${state.libraryCategory === "PINNED" ? " active" : ""}" data-action="set-lib-cat" data-val="PINNED">⭐ 置顶收藏 (${catCounts.PINNED})</button>`,
    ].concat(
      cats.map((c) => `<button type="button" class="chip${state.libraryCategory === c ? " active" : ""}" data-action="set-lib-cat" data-val="${escHtml(c)}">${escHtml(c)} (${catCounts[c] || 0})</button>`)
    ).join("");
    if ($("libraryCategoryBar")) $("libraryCategoryBar").innerHTML = catHtml;

    // 3. 过滤并渲染书架网格
    const q = (state.librarySearch || "").toLowerCase();
    const filtered = books.filter((b) => {
      if (state.libraryCategory === "PINNED" && !b.is_pinned) return false;
      if (state.libraryCategory !== "ALL" && state.libraryCategory !== "PINNED" && (b.category || "未分类") !== state.libraryCategory) return false;
      if (q) {
        const hay = `${b.title || ""} ${b.subtitle || ""} ${b.category || ""} ${b.tags || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!$("libraryGrid")) return;
    if (!filtered.length) {
      $("libraryGrid").innerHTML = `<div class="wiki-card" style="grid-column:1/-1;text-align:center;color:var(--text-3);padding:36px;">该分类下暂无教材，可点击右上角「＋ 导入新 PDF 教材」或调整书籍分类。</div>`;
      return;
    }

    $("libraryGrid").innerHTML = filtered.map((b) => {
      const totBody = Math.max(1, (b.total_pages || 1) - (b.page_offset || 0));
      const pct = Math.min(100, Math.round(((b.visited_pages_count || 0) / totBody) * 100));
      const lastPos = b.last_pdf_page ? formatPageLabel(b.last_pdf_page, b.last_book_page, b.page_offset || 0) : "尚未开始";
      const isCore = b.book_id === "ao_principles_2ed" || b.is_ao_book;
      return `
        <article class="book-card${b.book_id === state.bookId && state.bookMeta ? " active-book" : ""}">
          <div class="book-card-top" data-action="open-book" data-book-id="${escHtml(b.book_id)}" data-target-mode="reader">
            <div class="book-cover-wrap">
              <div class="book-spine-bar" style="background:${escHtml(b.cover_color || "#0f766e")};"></div>
              <img loading="lazy" src="${escHtml(b.cover_url)}" alt="${escHtml(b.title)}" />
            </div>
            <div class="book-card-meta">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span class="badge badge-accent">${escHtml(b.category || "未分类")}</span>
                <span style="font-size:11.5px;color:var(--text-3);">${b.total_pages || 0} 页 · ${b.total_figures || 0} 图</span>
              </div>
              <div class="book-card-title">${escHtml(b.title)}</div>
              <div class="book-card-sub">${escHtml(b.subtitle || "")}</div>
              <div class="book-card-stats">
                <span>进度 ${pct}%</span>
                <span>· ${escHtml(lastPos)}</span>
                ${b.ink_pages_count ? `<span>· ✍${b.ink_pages_count}</span>` : ""}
                ${b.bookmarks_count ? `<span>· ★${b.bookmarks_count}</span>` : ""}
              </div>
            </div>
          </div>
          <div class="progress-track" style="margin:0;"><div class="progress-fill" style="width:${pct}%;"></div></div>
          <div class="book-card-actions">
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn-primary" style="padding:5px 12px;font-size:12.5px;" data-action="open-book" data-book-id="${escHtml(b.book_id)}" data-target-mode="reader">打开精读</button>
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12.5px;" data-action="open-book" data-book-id="${escHtml(b.book_id)}" data-target-mode="wiki">百科</button>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              <button type="button" class="mini-link-btn" data-action="open-airdrop-modal" data-book-id="${escHtml(b.book_id)}" title="AirDrop 隔空投送此书或批注">📡 投送</button>
              <button type="button" class="mini-link-btn" data-action="pin-book" data-book-id="${escHtml(b.book_id)}" data-pinned="${b.is_pinned ? "1" : "0"}" title="置顶收藏">${b.is_pinned ? "★ 已顶" : "☆ 置顶"}</button>
              <button type="button" class="mini-link-btn" data-action="edit-book-meta" data-book-id="${escHtml(b.book_id)}">分类/信息</button>
              ${!isCore ? `<button type="button" class="mini-link-btn" style="color:var(--danger);" data-action="delete-book" data-book-id="${escHtml(b.book_id)}">删除</button>` : ""}
            </div>
          </div>
        </article>`;
    }).join("");
  }

  function openBookMetaEditor(bookId) {
    const b = state.books.find((x) => x.book_id === bookId);
    if (!b) return;
    const catOpts = (state.categories || ["未分类"]).map((c) => `<option value="${escHtml(c)}"${c === (b.category || "未分类") ? " selected" : ""}>${escHtml(c)}</option>`).join("");
    $("editModalTitle").textContent = "编辑书籍分类与信息";
    $("editModalBody").innerHTML = `
      <div class="form-field"><label>教材标题</label><input type="text" class="form-input" id="bmTitleInput" value="${escHtml(b.title || "")}" /></div>
      <div class="form-field"><label>副标题 / 版次说明</label><input type="text" class="form-input" id="bmSubInput" value="${escHtml(b.subtitle || "")}" /></div>
      <div class="form-field"><label>所属专科分类</label><select class="form-select" id="bmCatSelect">${catOpts}</select></div>
      <div class="form-field"><label>自定义标签（逗号分隔）</label><input type="text" class="form-input" id="bmTagsInput" value="${escHtml(b.tags || "")}" placeholder="如：第14版, 关节置换, 必读" /></div>
      <div class="form-field"><label>正文起始页偏移量（扉页/目录共占几页，设为 0 则直接按 PDF 页码显示）</label><input type="number" class="form-input" id="bmOffsetInput" min="0" max="${Math.max(0, (b.total_pages || 1) - 1)}" value="${b.page_offset || 0}" /></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn-secondary" data-action="close-modals">取消</button>
        <button type="button" class="btn-primary" id="bmSaveBtn">保存设置</button>
      </div>`;
    openModal("editModal");
    $("bmSaveBtn").onclick = async () => {
      await apiJson(`/api/books/${encodeURIComponent(bookId)}/meta`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: $("bmTitleInput").value.trim(),
          subtitle: $("bmSubInput").value.trim(),
          category: $("bmCatSelect").value,
          tags: $("bmTagsInput").value.trim(),
          page_offset: parseInt($("bmOffsetInput").value, 10) || 0,
        }),
      });
      closeModals();
      await loadBooksList(true);
      if (state.bookId === bookId) {
        const refreshed = state.books.find((x) => x.book_id === bookId);
        if (refreshed) {
          state.bookMeta = refreshed;
          state.pageOffset = refreshed.page_offset || 0;
          updateCurrentBookPillUI();
        }
      }
      showToast("书籍分类与信息已更新");
    };
  }

  async function deleteBookById(bookId) {
    const b = state.books.find((x) => x.book_id === bookId);
    if (!b) return;
    if (!confirm(`确定从书架永久删除《${b.title}》及其本地索引与手写笔记？`)) return;
    try {
      await apiJson(`/api/books/${encodeURIComponent(bookId)}`, { method: "DELETE" });
      showToast(`已删除《${b.title}》`);
      if (state.bookId === bookId) { state.bookMeta = null; }
      await loadBooksList(true);
    } catch (err) {
      showToast(`删除失败：${err.message}`, 3200);
    }
  }

  function openCategoryManagerModal() {
    const renderBody = () => {
      const cats = state.categories || [];
      $("editModalBody").innerHTML = `
        <div style="display:flex;gap:8px;">
          <input type="text" class="form-input" id="newCatNameInput" placeholder="输入新分类名称（如：小儿骨科 / 骨肿瘤）" style="flex:1;" />
          <button type="button" class="btn-primary" id="addCatBtn">＋ 新建分类</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:50dvh;overflow-y:auto;">
          ${cats.map((c) => `
            <div class="toc-drawer-item" style="margin:0;align-items:center;">
              <strong>${escHtml(c)}</strong>
              <div style="display:flex;gap:6px;">
                ${c !== "未分类" ? `<button type="button" class="mini-link-btn cat-rename-btn" data-cat="${escHtml(c)}">重命名</button><button type="button" class="mini-link-btn cat-del-btn" style="color:var(--danger);" data-cat="${escHtml(c)}">删除</button>` : `<span class="badge">默认保留</span>`}
              </div>
            </div>`).join("")}
        </div>`;
      $("addCatBtn").onclick = async () => {
        const name = $("newCatNameInput").value.trim();
        if (!name) return showToast("请输入分类名称");
        const res = await apiJson("/api/book-categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "add", name }) });
        state.categories = res.categories || [];
        renderBody(); renderLibraryView(); populateImportCategories();
        showToast(`已新增分类「${name}」`);
      };
      $("editModalBody").querySelectorAll(".cat-rename-btn").forEach((btn) => {
        btn.onclick = async () => {
          const oldName = btn.dataset.cat;
          const next = prompt(`将分类「${oldName}」重命名为：`, oldName);
          if (!next || !next.trim() || next.trim() === oldName) return;
          const res = await apiJson("/api/book-categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "rename", name: oldName, new_name: next.trim() }) });
          state.categories = res.categories || [];
          await loadBooksList(true); renderBody();
          showToast(`已重命名为「${next.trim()}」`);
        };
      });
      $("editModalBody").querySelectorAll(".cat-del-btn").forEach((btn) => {
        btn.onclick = async () => {
          const name = btn.dataset.cat;
          if (!confirm(`确定删除分类「${name}」？该分类下的书籍将安全移至「未分类」。`)) return;
          const res = await apiJson("/api/book-categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", name }) });
          state.categories = res.categories || [];
          if (state.libraryCategory === name) state.libraryCategory = "ALL";
          await loadBooksList(true); renderBody();
          showToast(`已删除分类「${name}」`);
        };
      });
    };
    $("editModalTitle").textContent = "管理书籍专科分类";
    renderBody();
    openModal("editModal");
  }

  function updateCurrentBookPillUI() {
    const b = state.bookMeta;
    if (!b) return;
    document.title = `${b.title} · 骨科智能知识库`;
    if ($("currentBookTitle")) $("currentBookTitle").textContent = b.title || b.book_id;
    if ($("currentBookCat")) $("currentBookCat").textContent = b.category || "未分类";
    if ($("currentBookPill") && state.mode !== "library") $("currentBookPill").classList.remove("hidden");
  }

  function renderWikiWelcomeForBook(b) {
    const isAo = !b || b.book_id === "ao_principles_2ed" || b.is_ao_book;
    document.querySelectorAll('#searchFilterChips [data-action="set-part"]').forEach((el) => {
      if (el.dataset.val !== "all") el.classList.toggle("hidden", !isAo);
    });
    if ($("regionSelect")) $("regionSelect").classList.toggle("hidden", !isAo);
    if (isAo) {
      $("wikiResultsContainer").innerHTML = `
        <div class="wiki-card">
          <h3 class="wiki-card-title">高频骨科临床专题（点击即按「子部位 × 六大临床维度」结构化展开）</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="桡骨">桡骨（远端 / 骨干 / 桡骨头）</button>
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="胫骨平台">胫骨平台</button>
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="股骨">股骨（近端 / 骨干 / 远端）</button>
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="髋臼">髋臼骨折与入路</button>
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="骨筋膜室综合征减压指征">骨筋膜室减压指征</button>
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="41-C3">41-C3 分型</button>
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="DCO">DCO 损伤控制</button>
            <button type="button" class="wiki-scope-card" data-action="quick-query" data-q="DCP和LCP区别">DCP vs LCP 区别</button>
          </div>
        </div>`;
      return;
    }
    const topics = [];
    (state.toc || []).forEach((ch) => {
      const t = (ch.title || "").replace(/^第[一二三四五六七八九十\d]+[章卷篇节]\s*/, "").trim();
      if (t.length >= 2 && !/^(封面|书名|版权|前言|目录|附录|索引)$/.test(t) && !topics.includes(t)) topics.push(t);
    });
    const chipsHtml = (topics.length ? topics.slice(0, 12) : ["手术入路", "关节置换", "术前计划", "并发症", "截肢"]).map(
      (t) => `<button type="button" class="wiki-scope-card" data-action="quick-query" data-q="${escHtml(t)}">${escHtml(t)}</button>`
    ).join("");
    $("wikiResultsContainer").innerHTML = `
      <div class="wiki-card">
        <h3 class="wiki-card-title">《${escHtml(b.title)}》核心章节快捷检索</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">${chipsHtml}</div>
      </div>`;
  }

  async function selectBook(bookId, explicitPage = null, targetMode = "reader") {
    const b = state.books.find((x) => x.book_id === bookId) || state.books[0];
    if (!b) return;
    // 切书前先落盘旧书手写、阅读进度与 AI 独立会话，并彻底清理旧书瞬态残留
    if (state.bookMeta && state.bookId !== b.book_id) {
      saveCurrentBookAiSession();
      if (state.inkDirty) scheduleInkSave(true);
      saveReadingState(true);
      state.navHistory = []; updateNavBackBtn();
      unpinPage();
      state.activeStudySection = null; updateStudyStepBarTitle();
      state.lastQuery = ""; state.lastSearchData = null;
      state.wikiPreviewPage = null; state.wikiSelectedChunkId = null;
      state.partFilter = "all"; state.regionFilter = "all"; state.chunkTypeFilter = "all";
      state.aiRelayHandoff = null; state.aiSelectedQuote = "";
      if ($("searchInput")) $("searchInput").value = "";
      if ($("wikiSearchInput")) $("wikiSearchInput").value = "";
      if ($("searchStats")) $("searchStats").textContent = "";
      $("wikiPreviewEmpty")?.classList.remove("hidden");
      $("wikiPreviewFrame")?.classList.add("hidden");
    }

    state.bookId = b.book_id;
    state.bookMeta = b;
    state.lastActiveBookId = b.book_id;
    state.totalPages = b.total_pages || 742;
    state.pageOffset = b.page_offset !== undefined ? (b.page_offset || 0) : (b.book_id === "ao_principles_2ed" ? 28 : 0);
    $("pageSlider").max = String(state.totalPages);
    updateCurrentBookPillUI();

    const [rsRes, masteryRes] = await Promise.all([
      apiJson(`/api/reading-state?book_id=${encodeURIComponent(state.bookId)}`).catch(() => ({})),
      apiJson(`/api/study/section-mastery?book_id=${encodeURIComponent(state.bookId)}`).catch(() => ({})),
      loadBookmarksSet(),
    ]);
    state.sectionVisitedCounts = rsRes.section_visited_counts || {};
    state.sectionMasteryMap = masteryRes.items || {};
    await loadToc();
    renderWikiWelcomeForBook(b);
    renderWikiBookScopeUI();

    const saved = rsRes.state;
    let startPage = explicitPage, restoreScroll = null;
    if (!startPage && saved && saved.pdf_page) {
      startPage = saved.pdf_page; restoreScroll = saved.scroll_ratio || 0;
      state.viewMode = "image";
      state.fitMode = "width";
      state.zoom = 1.0;
      if (saved.margin_open) state.marginOpen = true;
      applyDisplayPrefs();
    }
    if (!startPage) startPage = parseInt(localStorage.getItem(`ao_last_page_${state.bookId}`) || String(state.pageOffset + 1), 10);

    switchMode(targetMode);
    await loadPage(startPage, [], false, isFixedSinglePageView() ? null : restoreScroll);
    if (!explicitPage && saved && saved.pdf_page && targetMode === "reader") {
      showToast(`已切换至《${b.title}》· 恢复 ${formatPageLabel(saved.pdf_page, saved.book_page)}`, 2800);
    }
  }

  async function init() {
    applyDisplayPrefs();
    syncNativeIpadCapabilities();
    applyPencilDock(state.pencilDock);
    initPencilCapsuleDrag();
    syncSizeSlotsUI();
    setActiveInkTool(state.baseInkTool, true);
    updatePenBtnSettingsUI();
    updateTouchDrawUI();
    initGlobalDelegation();
    bindInputsAndShortcuts();
    bindInkCanvasEvents("page");
    bindInkCanvasEvents("margin");
    initCropTool();
    initSmartPalmRejection();
    initTouchGestures();
    if ("serviceWorker" in navigator && !window.__AO_NATIVE_IPAD__) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    try {
      const health = await apiJson("/api/health");
      if (health.version) $("versionFoot").textContent = `骨科智能知识库 v${health.version} (${health.build_id || ""}) · 本地优先 · 可选云端 AI`;
      await loadBooksList(false);
      if (state.books.length) {
        const initBook = state.books.find((x) => x.book_id === state.lastActiveBookId) || state.books[0];
        state.bookId = initBook.book_id;
        state.bookMeta = initBook;
        state.totalPages = initBook.total_pages || 742;
        state.pageOffset = initBook.page_offset || 0;
        updateCurrentBookPillUI();
        renderWikiBookScopeUI();
        // 默认以最前端「书架与文献分类管理首页」呈现，一键续读上次位置
        switchMode("library");
        loadAiConfig();
        pollImportQueue(false);
      }
    } catch (err) {
      showToast(`初始化异常: ${err.message}`, 4000);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
