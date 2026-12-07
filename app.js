// Homepage logic: hero auto-slider, market overview, search/filters, watchlist rows, GMP & listing performance

function initHeroSlider() {
  const slider = document.getElementById("heroSlider");
  const track = document.getElementById("sliderTrack");
  const prevBtn = document.getElementById("prevSlide");
  const nextBtn = document.getElementById("nextSlide");
  const dots = document.querySelectorAll(".slider-dot");
  if (!slider || !track || dots.length === 0) return;

  const totalSlides = dots.length;
  let current = 0;
  let timer = null;

  function goTo(index) {
    current = (index + totalSlides) % totalSlides;
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === current);
    });
  }

  function startAuto() {
    stopAuto();
    timer = setInterval(() => goTo(current + 1), 4000);
  }

  function stopAuto() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  prevBtn.addEventListener("click", () => {
    goTo(current - 1);
    startAuto();
  });

  nextBtn.addEventListener("click", () => {
    goTo(current + 1);
    startAuto();
  });

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const idx = parseInt(dot.getAttribute("data-slide"), 10);
      goTo(idx);
      startAuto();
    });
  });

  slider.addEventListener("mouseenter", stopAuto);
  slider.addEventListener("mouseleave", startAuto);
  slider.addEventListener("touchstart", stopAuto, { passive: true });
  slider.addEventListener("touchend", startAuto, { passive: true });

  startAuto();
}

function renderMarketOverview() {
  const container = document.getElementById("summaryCards");
  if (!container) return;

  const openList = IPO_DATA.filter((item) => item.status === "open");
  const upcomingList = IPO_DATA.filter((item) => item.status === "upcoming");
  const listedList = IPO_DATA.filter((item) => item.status === "listed");
  const activeForGmp = IPO_DATA.filter((item) => item.status !== "listed");

  const mainboardCount = IPO_DATA.filter((item) => item.board === "Mainboard").length;
  const smeCount = IPO_DATA.length - mainboardCount;

  const topGmpIpo = activeForGmp.reduce(
    (best, cur) => (cur.gmp > best.gmp ? cur : best),
    activeForGmp[0]
  );

  const avgGain = (
    listedList.reduce(
      (sum, item) => sum + ((item.listingPrice - item.issuePrice) / item.issuePrice) * 100,
      0
    ) / listedList.length
  ).toFixed(1);

  container.innerHTML = `
    <div class="market-strip">
      <div class="strip-cell">
        <span class="strip-label">Open for Bidding</span>
        <strong class="strip-value">${openList.length} Issues</strong>
        <span class="strip-sub">${mainboardCount} Mainboard &bull; ${smeCount} SME tracked</span>
      </div>
      <div class="strip-cell">
        <span class="strip-label">Upcoming Pipeline</span>
        <strong class="strip-value">${upcomingList.length} Issues</strong>
        <span class="strip-sub">Next opens ${upcomingList[0].openDate}</span>
      </div>
      <div class="strip-cell">
        <span class="strip-label">Avg. Debut Return</span>
        <strong class="strip-value gain-text">+${avgGain}%</strong>
        <span class="strip-sub">Across ${listedList.length} recent listings</span>
      </div>
    </div>

    <a href="ipo-details.html?id=${encodeURIComponent(topGmpIpo.id)}" class="spotlight-card">
      <div>
        <span class="spotlight-tag">Top GMP Signal</span>
        <h3>${topGmpIpo.name}</h3>
        <p>${topGmpIpo.board} &bull; Issue ${formatCurrency(topGmpIpo.issuePrice)}</p>
      </div>
      <div class="spotlight-right">
        <strong>+${formatCurrency(topGmpIpo.gmp)}</strong>
        <span>+${getEstGainPct(topGmpIpo)}% Est.</span>
      </div>
    </a>
  `;
}

function buildSparklineSvg(ipo, accent) {
  const palette = {
    green: { stroke: "#16a34a", grad: "#22c55e" },
    blue: { stroke: "#2563eb", grad: "#3b82f6" },
    red: { stroke: "#dc2626", grad: "#ef4444" },
    lime: { stroke: "#15803d", grad: "#4ade80" },
    slate: { stroke: "#0e0e0e", grad: "#52525b" }
  };
  const colors = palette[accent] || palette.green;
  const gradId = `spark-${ipo.id}`;

  // For Open & Closed IPOs with category subscription, show sleek QIB / NII / Retail / Total bars
  if ((ipo.status === "open" || ipo.status === "closed") && ipo.subscription) {
    const vals = [ipo.subscription.qib, ipo.subscription.nii, ipo.subscription.retail, ipo.subscription.total];
    const maxV = Math.max(...vals, 1);
    const heights = vals.map((v) => Math.max(8, Math.round((v / maxV) * 34)));
    const labels = ["QIB", "NII", "RII", "TOT"];
    const bars = heights
      .map((h, i) => {
        const x = 14 + i * 31;
        const y = 40 - h;
        const fill = i === 3 ? colors.stroke : i === 0 ? "#0e0e0e" : "#94a3b8";
        return `
          <rect x="${x}" y="${y}" width="18" height="${h}" rx="4" fill="${fill}"/>
          <text x="${x + 9}" y="50" text-anchor="middle" fill="#64748b" font-family="Arial, sans-serif" font-size="8" font-weight="700">${labels[i]}</text>
        `;
      })
      .join("");
    return `<svg class="sparkline-svg" viewBox="0 0 140 52" fill="none" aria-hidden="true">${bars}</svg>`;
  }

  // Distinct realistic curves for Listed & Upcoming IPOs
  const curves = {
    "coralmarine-shipping": {
      line: "M4 18 L18 10 L32 13 L46 21 L62 17 L76 26 L92 31 L108 35 L122 40 L134 44",
      area: "M4 18 L18 10 L32 13 L46 21 L62 17 L76 26 L92 31 L108 35 L122 40 L134 44 L134 50 L4 50 Z",
      endY: 44
    },
    "urbannest-mobility": {
      line: "M4 43 L16 38 L30 40 L44 30 L58 34 L72 23 L88 25 L104 19 L118 14 L134 10",
      area: "M4 43 L16 38 L30 40 L44 30 L58 34 L72 23 L88 25 L104 19 L118 14 L134 10 L134 50 L4 50 Z",
      endY: 10
    },
    "breezehome-appliances": {
      line: "M4 40 L20 38 L36 39 L54 34 L72 35 L90 29 L110 28 L134 23",
      area: "M4 40 L20 38 L36 39 L54 34 L72 35 L90 29 L110 28 L134 23 L134 50 L4 50 Z",
      endY: 23
    }
  };

  const defaultCurve = {
    line: "M4 44 L18 40 L30 42 L44 33 L58 36 L74 24 L88 26 L104 15 L120 12 L134 6",
    area: "M4 44 L18 40 L30 42 L44 33 L58 36 L74 24 L88 26 L104 15 L120 12 L134 6 L134 50 L4 50 Z",
    endY: 6
  };

  const c = curves[ipo.id] || defaultCurve;

  return `
    <svg class="sparkline-svg" viewBox="0 0 140 52" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="${colors.grad}" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="${colors.grad}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${c.area}" fill="url(#${gradId})"/>
      <path d="${c.line}" stroke="${colors.stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="134" cy="${c.endY}" r="3.5" fill="${colors.stroke}"/>
    </svg>
  `;
}

function buildShowcaseCard(ipo, idx) {
  const minLotCost = ipo.priceMax * ipo.lotSize;
  const gmpSign = ipo.gmp >= 0 ? "+" : "-";
  const gmpGainPct = getEstGainPct(ipo);

  let accent = "green";
  let statusBadge = `<span class="listed-status-pill pill-listed"><i class="ri-checkbox-circle-fill"></i> Listed</span>`;
  let leftLabel = "Listed at";
  let leftValue = formatCurrency(ipo.listingPrice || ipo.issuePrice);
  let midValue = "";
  let midSub = "";
  let midClass = "gain-text";
  let footerDate = "";

  if (ipo.status === "listed") {
    const perf = getListingChange(ipo);
    const isGain = perf.diff >= 0;
    const sign = isGain ? "+" : "";
    accent = isGain ? "green" : "red";
    midValue = `${sign}${perf.pct}% <i class="${isGain ? "ri-arrow-up-s-fill" : "ri-arrow-down-s-fill"}"></i>`;
    midSub = "vs Issue Price";
    midClass = isGain ? "gain-text" : "loss-text";
    footerDate = `Listed on ${ipo.listingDate}`;
  } else if (ipo.status === "open") {
    accent = "green";
    statusBadge = `<span class="listed-status-pill pill-open"><i class="ri-radio-button-fill"></i> Live Open</span>`;
    leftLabel = "Subscribed";
    leftValue = `${ipo.subscription.total}x`;
    midValue = `${gmpSign}${formatCurrency(Math.abs(ipo.gmp))} (${gmpSign}${Math.abs(gmpGainPct)}%)`;
    midSub = "Est. GMP";
    midClass = ipo.gmp >= 0 ? "gain-text" : "loss-text";
    footerDate = `Closes ${ipo.closeDate}`;
  } else if (ipo.status === "upcoming") {
    accent = "blue";
    statusBadge = `<span class="listed-status-pill pill-upcoming"><i class="ri-time-fill"></i> Opens ${ipo.openDate.slice(0, 6)}</span>`;
    leftLabel = "Issue Price";
    leftValue = formatCurrency(ipo.issuePrice);
    midValue = `${gmpSign}${formatCurrency(Math.abs(ipo.gmp))} (${gmpSign}${Math.abs(gmpGainPct)}%)`;
    midSub = "Est. GMP";
    midClass = ipo.gmp >= 0 ? "gain-text" : "loss-text";
    footerDate = `${ipo.openDate} &ndash; ${ipo.closeDate}`;
  } else {
    accent = ipo.gmp >= 0 ? "slate" : "red";
    statusBadge = `<span class="listed-status-pill pill-closed"><i class="ri-lock-2-fill"></i> Closed</span>`;
    leftLabel = "Final Bid";
    leftValue = `${ipo.subscription.total}x`;
    midValue = `${gmpSign}${formatCurrency(Math.abs(ipo.gmp))} (${gmpSign}${Math.abs(gmpGainPct)}%)`;
    midSub = "Est. GMP";
    midClass = ipo.gmp >= 0 ? "gain-text" : "loss-text";
    footerDate = `Allotment ${ipo.allotmentDate} &bull; Listing ${ipo.listingDate}`;
  }

  return `
    <article class="listed-card">
      <div class="listed-card-top">
        <div class="company-id">
          <span class="sector-icon-tile icon-${ipo.status}"><i class="${getCompanyIcon(ipo.id)}"></i></span>
          <div>
            <h3>${ipo.name}</h3>
            <p class="listed-sector">${ipo.sector} &bull; ${ipo.board}</p>
          </div>
        </div>
        ${statusBadge}
      </div>

      <div class="listed-hero-row">
        <div class="listed-price-col">
          <span class="mini-label">${leftLabel}</span>
          <strong class="listed-big-price">${leftValue}</strong>
        </div>
        <div class="listed-gain-col">
          <strong class="listed-pct ${midClass}">${midValue}</strong>
          <span class="mini-label">${midSub}</span>
        </div>
        <div class="listed-chart-col">
          ${buildSparklineSvg(ipo, accent)}
        </div>
      </div>

      <div class="listed-meta-strip">
        <div class="meta-cell">
          <span>Price Band</span>
          <strong>${formatCurrency(ipo.priceMin)} &ndash; ${formatCurrency(ipo.priceMax)}</strong>
        </div>
        <div class="meta-cell">
          <span>1 Lot (${ipo.lotSize})</span>
          <strong>${formatCurrency(minLotCost)}</strong>
        </div>
        <div class="meta-cell">
          <span>Issue Size</span>
          <strong>${formatCurrency(ipo.issueSizeCr)} Cr</strong>
        </div>
      </div>

      <div class="listed-card-foot">
        <span class="listed-date-label">
          <i class="ri-calendar-2-fill"></i>
          ${footerDate}
        </span>
        <a href="ipo-details.html?id=${encodeURIComponent(ipo.id)}" class="btn ${ipo.status === "open" ? "btn-lime" : "btn-card"} btn-sm">View Details <i class="ri-arrow-right-line"></i></a>
      </div>
    </article>
  `;
}

function renderCategorizedSections() {
  const sections = [
    { id: "openGrid", status: "open" },
    { id: "upcomingGrid", status: "upcoming" },
    { id: "closedGrid", status: "closed" },
    { id: "listedGrid", status: "listed" }
  ];

  sections.forEach(({ id, status }) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = IPO_DATA.filter((item) => item.status === status)
      .map((item, idx) => buildShowcaseCard(item, idx))
      .join("");
  });
}

function initSearchAndFilters() {
  const searchInput = document.getElementById("searchInput");
  const boardFilter = document.getElementById("boardFilter");
  const statusButtons = document.querySelectorAll("#statusFilters .pill");
  const resetBtn = document.getElementById("resetFiltersBtn");
  const categorized = document.getElementById("categorizedSections");
  const filteredSection = document.getElementById("filteredSection");
  const filteredGrid = document.getElementById("filteredGrid");
  const filteredHeading = document.getElementById("filteredHeading");
  const emptyState = document.getElementById("emptyState");

  let activeStatus = "all";
  let activeBoard = "all";
  let query = "";

  function applyFilters() {
    const hasFilter = activeStatus !== "all" || activeBoard !== "all" || query.trim() !== "";
    categorized.classList.toggle("hidden", hasFilter);
    filteredSection.classList.toggle("hidden", !hasFilter);
    if (!hasFilter) return;

    const q = query.trim().toLowerCase();
    const matches = IPO_DATA.filter((ipo) => {
      const statusOk = activeStatus === "all" || ipo.status === activeStatus;
      const boardOk = activeBoard === "all" || ipo.board === activeBoard;
      const searchOk =
        !q ||
        ipo.name.toLowerCase().includes(q) ||
        ipo.sector.toLowerCase().includes(q) ||
        ipo.shortCode.toLowerCase().includes(q);
      return statusOk && boardOk && searchOk;
    });

    const label = activeStatus === "all" ? "Filtered IPOs" : `${getStatusLabel(activeStatus)} IPOs`;
    filteredHeading.textContent = `${label} (${matches.length})`;

    const isEmpty = matches.length === 0;
    emptyState.classList.toggle("hidden", !isEmpty);
    filteredGrid.innerHTML = isEmpty
      ? ""
      : matches.map((item, idx) => buildShowcaseCard(item, idx)).join("");
  }

  searchInput.addEventListener("input", (e) => {
    query = e.target.value;
    applyFilters();
  });

  boardFilter.addEventListener("change", (e) => {
    activeBoard = e.target.value;
    applyFilters();
  });

  statusButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      statusButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeStatus = btn.getAttribute("data-status");
      applyFilters();
    });
  });

  resetBtn.addEventListener("click", () => {
    activeStatus = "all";
    activeBoard = "all";
    query = "";
    searchInput.value = "";
    boardFilter.value = "all";
    statusButtons.forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-status") === "all")
    );
    applyFilters();
  });

  document.querySelectorAll(".js-filter-jump").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetStatus = btn.getAttribute("data-jump-status");
      statusButtons.forEach((b) =>
        b.classList.toggle("active", b.getAttribute("data-status") === targetStatus)
      );
      activeStatus = targetStatus;
      applyFilters();
      document.getElementById("ipo-explorer").scrollIntoView({ behavior: "smooth" });
    });
  });
}

function renderGmpTable() {
  const tbody = document.getElementById("gmpTableBody");
  if (!tbody) return;

  tbody.innerHTML = IPO_DATA.filter((ipo) => ipo.status !== "listed")
    .map((ipo) => {
      const estListing = ipo.issuePrice + ipo.gmp;
      const estGain = getEstGainPct(ipo);
      const sign = ipo.gmp >= 0 ? "+" : "-";
      const gainClass = ipo.gmp >= 0 ? "gain-text" : "loss-text";

      return `
        <tr>
          <td><a class="table-link" href="ipo-details.html?id=${encodeURIComponent(ipo.id)}">${ipo.name}</a></td>
          <td>${ipo.board}</td>
          <td><span class="status-pill ${ipo.status}">${getStatusLabel(ipo.status)}</span></td>
          <td>${formatCurrency(ipo.issuePrice)}</td>
          <td class="${gainClass}">${sign}${formatCurrency(Math.abs(ipo.gmp))}</td>
          <td><strong>${formatCurrency(estListing)}</strong></td>
          <td class="${gainClass}">${ipo.gmp >= 0 ? "+" : ""}${estGain}%</td>
          <td><span class="trend-badge ${ipo.gmpTrend.toLowerCase()}">${ipo.gmpTrend}</span></td>
        </tr>
      `;
    })
    .join("");
}

function renderListingPerformance() {
  const perfStats = document.getElementById("perfStats");
  const perfCards = document.getElementById("perfCards");
  if (!perfStats || !perfCards) return;

  const listed = IPO_DATA.filter((ipo) => ipo.status === "listed");
  const gainers = listed.filter((ipo) => ipo.listingPrice >= ipo.issuePrice).length;
  const bestIpo = listed.reduce((best, cur) => {
    const curPct = (cur.listingPrice - cur.issuePrice) / cur.issuePrice;
    const bestPct = (best.listingPrice - best.issuePrice) / best.issuePrice;
    return curPct > bestPct ? cur : best;
  }, listed[0]);

  perfStats.innerHTML = `
    <div class="perf-stat-box"><span>Positive Debuts</span><strong>${gainers} / ${listed.length}</strong></div>
    <div class="perf-stat-box"><span>Best Listing Gain</span><strong>+${getListingChange(bestIpo).pct}%</strong></div>
  `;

  perfCards.innerHTML = listed
    .map((ipo) => {
      const perf = getListingChange(ipo);
      const isGain = perf.diff >= 0;
      const sign = isGain ? "+" : "";
      const maxVal = Math.max(ipo.issuePrice, ipo.listingPrice) * 1.1;
      const issueWidth = Math.round((ipo.issuePrice / maxVal) * 100);
      const listWidth = Math.round((ipo.listingPrice / maxVal) * 100);

      return `
        <article class="perf-card">
          <div class="perf-card-head">
            <div>
              <h3><a class="table-link" href="ipo-details.html?id=${encodeURIComponent(ipo.id)}">${ipo.name}</a></h3>
              <span>${ipo.board} &bull; Listed ${ipo.listingDate}</span>
            </div>
            <span class="perf-change-pill ${isGain ? "gain" : "loss"}">
              ${sign}${formatCurrency(perf.diff)} (${sign}${perf.pct}%)
            </span>
          </div>
          <div class="perf-bars">
            <div class="perf-bar-row">
              <span>Issue Price</span>
              <div class="perf-bar-track"><div class="perf-bar-fill issue" style="width:${issueWidth}%;"></div></div>
              <span>${formatCurrency(ipo.issuePrice)}</span>
            </div>
            <div class="perf-bar-row">
              <span>Listing Price</span>
              <div class="perf-bar-track"><div class="perf-bar-fill ${isGain ? "listing-gain" : "listing-loss"}" style="width:${listWidth}%;"></div></div>
              <span>${formatCurrency(ipo.listingPrice)}</span>
            </div>
          </div>
          <div class="perf-card-foot">
            <span>Current Price: <strong>${formatCurrency(ipo.currentPrice)}</strong></span>
            <a class="table-link" href="ipo-details.html?id=${encodeURIComponent(ipo.id)}">Full Details &rarr;</a>
          </div>
        </article>
      `;
    })
    .join("");
}

initHeroSlider();
renderMarketOverview();
renderCategorizedSections();
initSearchAndFilters();
renderGmpTable();
renderListingPerformance();
