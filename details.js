// IPO Details Page logic

function findIpoById(id) {
  if (!id) return IPO_DATA[0];
  return IPO_DATA.find((item) => item.id === id) || null;
}

function renderSubscriptionSection(ipo) {
  if (!ipo.subscription) {
    return `
      <div class="details-card">
        <h2>Subscription Status</h2>
        <p>Bidding has not started yet. Subscription opens on <strong>${ipo.openDate}</strong>.</p>
      </div>
    `;
  }

  const maxSub = Math.max(
    ipo.subscription.qib,
    ipo.subscription.nii,
    ipo.subscription.retail,
    ipo.subscription.total,
    1
  );

  const rows = [
    { label: "Qualified Institutional Buyers (QIB)", val: ipo.subscription.qib, total: false },
    { label: "Non-Institutional Investors (NII / HNI)", val: ipo.subscription.nii, total: false },
    { label: "Retail Individual Investors (RII)", val: ipo.subscription.retail, total: false },
    { label: "Total Subscription", val: ipo.subscription.total, total: true }
  ];

  const barsHtml = rows
    .map((row) => {
      const width = Math.min(100, Math.round((row.val / maxSub) * 100));
      return `
        <div class="sub-row">
          <div class="sub-row-head"><span>${row.label}</span><span>${row.val}x</span></div>
          <div class="sub-bar"><div class="sub-fill${row.total ? " total" : ""}" style="width:${width}%;"></div></div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="details-card">
      <h2>Subscription Status</h2>
      ${barsHtml}
    </div>
  `;
}

function renderSidebarSnapshot(ipo) {
  if (ipo.status !== "listed") {
    const estListing = ipo.issuePrice + ipo.gmp;
    const estGain = getEstGainPct(ipo);
    const sign = ipo.gmp >= 0 ? "+" : "-";

    return `
      <div class="gmp-highlight-box">
        <span class="summary-label">IPO GMP Snapshot</span>
        <div class="gmp-big">${sign}${formatCurrency(Math.abs(ipo.gmp))}</div>
        <p>Est. Listing: <strong>${formatCurrency(estListing)}</strong> (${ipo.gmp >= 0 ? "+" : ""}${estGain}%)</p>
        <p>Trend: <strong>${ipo.gmpTrend}</strong> &bull; Updated ${ipo.gmpUpdated}</p>
      </div>
    `;
  }

  const perf = getListingChange(ipo);
  const sign = perf.diff >= 0 ? "+" : "";
  const color = perf.diff >= 0 ? "#16a34a" : "#dc2626";

  return `
    <div class="gmp-highlight-box">
      <span class="summary-label">Listing Performance</span>
      <div class="gmp-big">${formatCurrency(ipo.listingPrice)}</div>
      <p>Issue Price: <strong>${formatCurrency(ipo.issuePrice)}</strong></p>
      <p>Listing Gain/Loss: <strong style="color:${color};">${sign}${formatCurrency(perf.diff)} (${sign}${perf.pct}%)</strong></p>
      <p>Current Market Price: <strong>${formatCurrency(ipo.currentPrice)}</strong></p>
    </div>
  `;
}

function renderRelatedIpos(currentId) {
  const relatedGrid = document.getElementById("relatedGrid");
  if (!relatedGrid) return;

  relatedGrid.innerHTML = IPO_DATA.filter((item) => item.id !== currentId)
    .slice(0, 3)
    .map(buildIpoCard)
    .join("");
}

function renderIpoDetails() {
  const container = document.getElementById("detailsContent");
  const breadcrumbName = document.getElementById("breadcrumbName");
  const params = new URLSearchParams(window.location.search);
  const ipo = findIpoById(params.get("id"));

  if (!ipo) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>IPO not found</h3>
        <p>The requested IPO record could not be found.</p>
        <br><a href="index.html" class="btn btn-dark">Back to Homepage</a>
      </div>
    `;
    return;
  }

  document.title = `${ipo.name} | Listing in IPO`;
  if (breadcrumbName) breadcrumbName.textContent = ipo.name;

  const minInvestment = ipo.priceMax * ipo.lotSize;

  container.innerHTML = `
    <section class="details-hero">
      <div class="details-hero-top">
        <div>
          <div class="details-badges">
            <span class="status-pill ${ipo.status}">${getStatusLabel(ipo.status)}</span>
            <span class="board-tag">${ipo.board}</span>
            <span class="board-tag">${ipo.exchange}</span>
          </div>
          <h1>${ipo.name}</h1>
          <p class="details-meta">${ipo.shortCode} &bull; ${ipo.sector} &bull; Registrar: ${ipo.registrar}</p>
        </div>
      </div>
      <div class="details-kpis">
        <div class="kpi-box"><span>Price Band</span><strong>${formatCurrency(ipo.priceMin)} - ${formatCurrency(ipo.priceMax)}</strong></div>
        <div class="kpi-box"><span>Lot Size</span><strong>${ipo.lotSize} Shares</strong></div>
        <div class="kpi-box"><span>Min. Investment</span><strong>${formatCurrency(minInvestment)}</strong></div>
        <div class="kpi-box"><span>Issue Size</span><strong>${formatCurrency(ipo.issueSizeCr)} Cr</strong></div>
      </div>
    </section>

    <div class="details-layout">
      <div class="details-main">
        <div class="details-visual-card">
          <img src="images/details-analytics.svg" alt="${ipo.name} IPO valuation and grey market analytics visual">
        </div>

        <div class="details-card">
          <h2>Company Overview</h2>
          <p>${ipo.about}</p>
          <ul class="highlights-list">
            ${ipo.highlights.map((item) => `<li>${item}</li>`).join("")}
          </ul>
        </div>

        <div class="details-card">
          <h2>IPO Schedule &amp; Issue Split</h2>
          <div class="timeline-grid">
            <div class="timeline-item"><span>Open Date</span><strong>${ipo.openDate}</strong></div>
            <div class="timeline-item"><span>Close Date</span><strong>${ipo.closeDate}</strong></div>
            <div class="timeline-item"><span>Allotment</span><strong>${ipo.allotmentDate}</strong></div>
            <div class="timeline-item"><span>Refunds</span><strong>${ipo.refundDate}</strong></div>
            <div class="timeline-item"><span>Demat Credit</span><strong>${ipo.dematDate}</strong></div>
            <div class="timeline-item"><span>Listing Date</span><strong>${ipo.listingDate}</strong></div>
            <div class="timeline-item"><span>Fresh Issue</span><strong>${formatCurrency(ipo.freshIssueCr)} Cr</strong></div>
            <div class="timeline-item"><span>Offer for Sale</span><strong>${formatCurrency(ipo.ofsCr)} Cr</strong></div>
            <div class="timeline-item"><span>Face Value</span><strong>${formatCurrency(ipo.faceValue)} / share</strong></div>
          </div>
        </div>

        ${renderSubscriptionSection(ipo)}

        <div class="details-card">
          <h2>Financial Performance</h2>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Fiscal Year</th><th>Total Revenue</th><th>Profit After Tax (PAT)</th></tr></thead>
              <tbody>
                ${ipo.financials
                  .map((f) => `<tr><td><strong>${f.year}</strong></td><td>₹${f.revenue}</td><td>₹${f.pat}</td></tr>`)
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <aside class="details-side">
        <div class="details-card light-snapshot">
          <h2>Market Snapshot</h2>
          ${renderSidebarSnapshot(ipo)}

          <div class="calc-box">
            <h3>Lot &amp; Investment Calculator</h3>
            <div class="calc-controls">
              <span>Number of Lots</span>
              <div class="lot-stepper">
                <button type="button" id="lotMinus" aria-label="Decrease lots">-</button>
                <span id="lotCount">1</span>
                <button type="button" id="lotPlus" aria-label="Increase lots">+</button>
              </div>
            </div>
            <div class="calc-summary">
              <div><span>Total Shares</span><strong id="calcShares">${ipo.lotSize.toLocaleString("en-IN")}</strong></div>
              <div><span>Amount (Upper Band)</span><strong id="calcAmount">${formatCurrency(minInvestment)}</strong></div>
            </div>
          </div>
        </div>

        <a href="index.html#ipo-explorer" class="sidebar-promo-card" aria-label="Sponsored trading partner promo">
          <img src="images/sidebar-promo-1.svg" alt="Zero brokerage IPO and equity trading banner">
          <div class="sidebar-promo-foot">
            <span class="promo-sponsor-tag">Sponsored &bull; Trading Partner</span>
            <span>Explore Live IPOs <i class="ri-arrow-right-line"></i></span>
          </div>
        </a>

        <a href="index.html#gmp-section" class="sidebar-promo-card" aria-label="Track market pulse and GMP">
          <img src="images/sidebar-promo-2.svg" alt="Stock market listing day momentum chart visual">
          <div class="sidebar-promo-foot">
            <span class="promo-sponsor-tag">Market Insights</span>
            <span>Check Live GMP <i class="ri-arrow-right-line"></i></span>
          </div>
        </a>

        <div class="details-card">
          <h2>Quick IPO Tools</h2>
          <ul class="quick-links-list">
            <li><a href="index.html#open-ipos"><span><i class="ri-radio-button-fill"></i> Current / Open IPOs</span><i class="ri-arrow-right-s-line"></i></a></li>
            <li><a href="index.html#gmp-section"><span><i class="ri-line-chart-fill"></i> Live GMP Watch</span><i class="ri-arrow-right-s-line"></i></a></li>
            <li><a href="index.html#performance-section"><span><i class="ri-bar-chart-grouped-fill"></i> Listing Performance</span><i class="ri-arrow-right-s-line"></i></a></li>
          </ul>
        </div>
      </aside>
    </div>
  `;

  let lots = 1;
  const lotCountEl = document.getElementById("lotCount");
  const calcSharesEl = document.getElementById("calcShares");
  const calcAmountEl = document.getElementById("calcAmount");

  function updateCalc() {
    lotCountEl.textContent = lots;
    calcSharesEl.textContent = (lots * ipo.lotSize).toLocaleString("en-IN");
    calcAmountEl.textContent = formatCurrency(lots * ipo.lotSize * ipo.priceMax);
  }

  document.getElementById("lotMinus").addEventListener("click", () => {
    if (lots > 1) {
      lots--;
      updateCalc();
    }
  });

  document.getElementById("lotPlus").addEventListener("click", () => {
    if (lots < 20) {
      lots++;
      updateCalc();
    }
  });

  renderRelatedIpos(ipo.id);
}

renderIpoDetails();
