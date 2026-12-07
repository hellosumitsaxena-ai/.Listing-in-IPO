// Shared UI & formatting helpers for Listing in IPO

function initMobileMenu() {
  const menuBtn = document.getElementById("menuBtn");
  const navLinks = document.getElementById("navLinks");
  if (!menuBtn || !navLinks) return;

  menuBtn.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    });
  });
}

function formatCurrency(num) {
  return "₹" + Number(num).toLocaleString("en-IN");
}

function getInitials(name) {
  const words = name.replace(/Ltd\.|Corp\.|India|Pvt\./gi, "").trim().split(/\s+/);
  return ((words[0] ? words[0][0] : "") + (words[1] ? words[1][0] : "")).toUpperCase();
}

function getCompanyIcon(id) {
  const icons = {
    "apexgrid-renewables": "ri-sun-fill",
    "velopay-fintech": "ri-bank-card-2-fill",
    "kisanpulse-agritech": "ri-plant-fill",
    "pulsemed-robotics": "ri-heart-pulse-fill",
    "medcore-diagnostics": "ri-microscope-fill",
    "aerolink-logistics": "ri-plane-fill",
    "breezehome-appliances": "ri-home-gear-fill",
    "voltedge-batteries": "ri-battery-2-charge-fill",
    "nexacloud-systems": "ri-cloud-fill",
    "terrabuild-infra": "ri-building-2-fill",
    "spicecraft-foods": "ri-store-3-fill",
    "cloudvault-security": "ri-shield-keyhole-fill",
    "zenith-semiconductor": "ri-cpu-fill",
    "urbannest-mobility": "ri-flashlight-fill",
    "coralmarine-shipping": "ri-ship-2-fill",
    "finora-wealthtech": "ri-funds-box-fill"
  };
  return icons[id] || "ri-stock-fill";
}

function getStatusLabel(status) {
  const labels = {
    open: "Open",
    upcoming: "Upcoming",
    closed: "Closed",
    listed: "Listed"
  };
  return labels[status] || status;
}

function getEstGainPct(ipo) {
  return ((ipo.gmp / ipo.issuePrice) * 100).toFixed(1);
}

function getListingChange(ipo) {
  const diff = ipo.listingPrice - ipo.issuePrice;
  const pct = ((diff / ipo.issuePrice) * 100).toFixed(2);
  return { diff, pct };
}

function buildIpoCard(ipo) {
  const gmpSign = ipo.gmp >= 0 ? "+" : "-";
  const gmpClass = ipo.gmp >= 0 ? "gain" : "loss";
  const gmpText = `${gmpSign}${formatCurrency(Math.abs(ipo.gmp))} (${gmpSign}${Math.abs(getEstGainPct(ipo))}%)`;
  const minLotAmount = ipo.priceMax * ipo.lotSize;

  let statusHighlight = "";
  if (ipo.status === "open" && ipo.subscription) {
    const fillPct = Math.min(100, Math.round((ipo.subscription.total / 30) * 100));
    statusHighlight = `
      <div class="card-sub-meter">
        <div class="card-sub-head">
          <span>Subscribed <strong>${ipo.subscription.total}x</strong></span>
          <span>QIB ${ipo.subscription.qib}x &bull; Retail ${ipo.subscription.retail}x</span>
        </div>
        <div class="meter-track"><div class="meter-fill" style="width:${fillPct}%"></div></div>
      </div>
    `;
  } else if (ipo.status === "listed") {
    const perf = getListingChange(ipo);
    const sign = perf.diff >= 0 ? "+" : "";
    statusHighlight = `
      <div class="card-sub-meter">
        <div class="card-sub-head">
          <span>Listed at <strong>${formatCurrency(ipo.listingPrice)}</strong></span>
          <strong class="${perf.diff >= 0 ? "gain-text" : "loss-text"}">${sign}${perf.pct}% debut</strong>
        </div>
      </div>
    `;
  }

  const dateText =
    ipo.status === "listed"
      ? `Listed ${ipo.listingDate}`
      : `${ipo.openDate} – ${ipo.closeDate}`;

  return `
    <article class="ipo-card">
      <div>
        <div class="ipo-card-top">
          <div class="company-id">
            <span class="sector-icon-tile icon-${ipo.status}"><i class="${getCompanyIcon(ipo.id)}"></i></span>
            <div>
              <span class="board-micro">${ipo.board} &bull; ${ipo.exchange}</span>
              <h3>${ipo.name}</h3>
            </div>
          </div>
          <span class="status-pill ${ipo.status}">${getStatusLabel(ipo.status)}</span>
        </div>
        <p class="ipo-sector">${ipo.sector}</p>
        ${statusHighlight}
        <div class="ipo-metrics">
          <div class="metric-item">
            <span>Price Band</span>
            <strong>${formatCurrency(ipo.priceMin)}–${formatCurrency(ipo.priceMax)}</strong>
          </div>
          <div class="metric-item">
            <span>1 Lot (${ipo.lotSize})</span>
            <strong>${formatCurrency(minLotAmount)}</strong>
          </div>
          <div class="metric-item">
            <span>Issue Size</span>
            <strong>${formatCurrency(ipo.issueSizeCr)} Cr</strong>
          </div>
          <div class="metric-item">
            <span>Est. GMP</span>
            <strong class="${gmpClass}">${gmpText}</strong>
          </div>
        </div>
      </div>
      <div class="ipo-card-footer">
        <span class="ipo-dates">${dateText}</span>
        <a href="ipo-details.html?id=${encodeURIComponent(ipo.id)}" class="btn btn-dark btn-sm">View Details &rarr;</a>
      </div>
    </article>
  `;
}

initMobileMenu();
