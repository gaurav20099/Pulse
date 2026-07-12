// Pulse — vanilla JS news app
// Uses free hosted NewsAPI proxy (no API key needed):
// https://github.com/SauravKanchan/NewsAPI

const CATEGORIES = [
  { id: "general", label: "Top Stories" },
  { id: "business", label: "Business" },
  { id: "technology", label: "Technology" },
  { id: "sports", label: "Sports" },
  { id: "entertainment", label: "Entertainment" },
  { id: "health", label: "Health" },
  { id: "science", label: "Science" },
];

const state = {
  category: "general",
  query: "",
  articles: [],
  loading: false,
  error: null,
};

const $ = (sel) => document.querySelector(sel);
const contentEl = $("#content");
const titleEl = $("#category-title");
const catsEl = $("#categories");
const searchEl = $("#search");
const refreshEl = $("#refresh");
const dateEl = $("#date-label");

// --- Init ---
function init() {
  dateEl.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  renderCategoryTabs();
  searchEl.addEventListener("input", (e) => {
    state.query = e.target.value;
    render();
  });
  refreshEl.addEventListener("click", () => loadNews(true));

  loadNews();
}

function renderCategoryTabs() {
  catsEl.innerHTML = "";
  for (const cat of CATEGORIES) {
    const btn = document.createElement("button");
    btn.className = "cat-btn" + (cat.id === state.category ? " active" : "");
    btn.textContent = cat.label;
    btn.addEventListener("click", () => {
      if (state.category === cat.id) return;
      state.category = cat.id;
      renderCategoryTabs();
      loadNews();
    });
    catsEl.appendChild(btn);
  }
}

// --- Data ---
async function loadNews(force = false) {
  state.loading = true;
  state.error = null;
  if (force) refreshEl.disabled = true;
  refreshEl.textContent = "Refreshing…";
  render();

  try {
    const url = `https://saurav.tech/NewsAPI/top-headlines/category/${state.category}/us.json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Request failed");
    const data = await res.json();
    state.articles = (data.articles || []).filter(
      (a) => a.title && a.title !== "[Removed]"
    );
  } catch (err) {
    state.error = err.message || "Failed to load";
    state.articles = [];
  } finally {
    state.loading = false;
    refreshEl.disabled = false;
    refreshEl.textContent = "Refresh";
    render();
  }
}

// --- Render ---
function render() {
  const catLabel = CATEGORIES.find((c) => c.id === state.category)?.label;
  titleEl.textContent = catLabel;

  if (state.loading) {
    contentEl.innerHTML = skeletonHtml();
    return;
  }
  if (state.error) {
    contentEl.innerHTML = `
      <div class="state error">
        <p>Couldn't load headlines. Please try again.</p>
        <button onclick="location.reload()">Retry</button>
      </div>`;
    return;
  }

  const q = state.query.trim().toLowerCase();
  const filtered = q
    ? state.articles.filter((a) =>
        (a.title + " " + (a.description || "")).toLowerCase().includes(q)
      )
    : state.articles;

  if (filtered.length === 0) {
    contentEl.innerHTML = `<p class="state">No articles found.</p>`;
    return;
  }

  const featured = filtered[0];
  const secondary = filtered.slice(1, 5);
  const rest = filtered.slice(5);

  contentEl.innerHTML = `
    <section class="featured-grid">
      ${featuredCard(featured)}
      <div class="compact-list">
        ${secondary.map(compactCard).join("")}
      </div>
    </section>
    ${
      rest.length
        ? `<section class="more-section">
             <h2>More headlines</h2>
             <div class="grid">${rest.map(card).join("")}</div>
           </section>`
        : ""
    }
  `;
}

// --- Templates ---
function meta(a) {
  return `<div class="meta">
    <span class="source">${escapeHtml(a.source?.name || "News")}</span>
    <span>·</span>
    <span>${timeAgo(a.publishedAt)}</span>
  </div>`;
}

function featuredCard(a) {
  return `
    <a class="card-featured" href="${a.url}" target="_blank" rel="noopener">
      ${imgBlock(a, "thumb")}
      <div class="body">
        ${meta(a)}
        <h2>${escapeHtml(a.title)}</h2>
        ${a.description ? `<p>${escapeHtml(a.description)}</p>` : ""}
      </div>
    </a>`;
}

function compactCard(a) {
  return `
    <a class="card-compact" href="${a.url}" target="_blank" rel="noopener">
      ${imgBlock(a, "thumb")}
      <div>
        ${meta(a)}
        <h3>${escapeHtml(a.title)}</h3>
      </div>
    </a>`;
}

function card(a) {
  return `
    <a class="card" href="${a.url}" target="_blank" rel="noopener">
      ${imgBlock(a, "thumb")}
      <div class="body">
        ${meta(a)}
        <h3>${escapeHtml(a.title)}</h3>
        ${a.description ? `<p>${escapeHtml(a.description)}</p>` : ""}
      </div>
    </a>`;
}

function imgBlock(a, cls) {
  if (!a.urlToImage) return `<div class="${cls}"></div>`;
  return `<div class="${cls}"><img src="${a.urlToImage}" alt="" loading="lazy" onerror="this.style.display='none'"></div>`;
}

function skeletonHtml() {
  const compacts = Array.from({ length: 4 })
    .map(
      () => `
      <div class="skeleton-compact">
        <div class="skeleton thumb"></div>
        <div class="lines">
          <div class="skeleton"></div>
          <div class="skeleton" style="width:70%"></div>
        </div>
      </div>`
    )
    .join("");
  return `
    <div class="featured-grid">
      <div class="skeleton skeleton-card"></div>
      <div>${compacts}</div>
    </div>`;
}

// --- Utils ---
function timeAgo(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function escapeHtml(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

init();
// Pulse — Scores Ticker
// Self-contained widget: renders sport tabs + a horizontally scrollable
// strip of match cards into #scores-ticker. Swap SPORTS for a real feed
// later — the renderer only needs an array shaped like this.

const SPORTS = [
  {
    id: "fifa-wc-2026",
    label: "FIFA WC 2026",
    icon: "🌍",
    matches: [
      {
        id: "m1",
        status: "live",
        dateLabel: "FRI, 12 JUL, 2026, 20:00 IST",
        team1: { code: "BRA", flag: "🇧🇷", score: "2" },
        team2: { code: "ARG", flag: "🇦🇷", score: "1" },
      },
      {
        id: "m2",
        status: "upcoming",
        dateLabel: "SAT, 13 JUL, 2026, 23:30 IST",
        team1: { code: "FRA", flag: "🇫🇷" },
        team2: { code: "GER", flag: "🇩🇪" },
      },
      {
        id: "m3",
        status: "upcoming",
        dateLabel: "SUN, 14 JUL, 2026, 18:00 IST",
        team1: { code: "ENG", flag: "🏴" },
        team2: { code: "ESP", flag: "🇪🇸" },
      },
    ],
  },
  {
    id: "icc-cricket-2026",
    label: "ICC Cricket 2026",
    icon: "🏏",
    matches: [
      {
        id: "c1",
        status: "live",
        dateLabel: "SUN, 12 JUL, 2026, 14:00 IST",
        team1: { code: "PAK", flag: "🇵🇰", score: "312/6" },
        team2: { code: "NZ", flag: "🇳🇿", score: "289/9" },
      },
      {
        id: "c2",
        status: "upcoming",
        dateLabel: "TUE, 14 JUL, 2026, 15:00 IST",
        team1: { code: "IND", flag: "🇮🇳" },
        team2: { code: "ENG", flag: "🏴" },
      },
      {
        id: "c3",
        status: "upcoming",
        dateLabel: "WED, 15 JUL, 2026, 09:30 IST",
        team1: { code: "AUS", flag: "🇦🇺" },
        team2: { code: "SL", flag: "🇱🇰" },
      },
      {
        id: "c4",
        status: "upcoming",
        dateLabel: "SUN, 19 JUL, 2026, 15:00 IST",
        team1: { code: "TBA", flag: "" },
        team2: { code: "TBA", flag: "" },
      },
    ],
  },
];

const scoresState = {
  activeSport: SPORTS[0].id,
};

function initScoresTicker() {
  const mount = document.getElementById("scores-ticker");
  if (!mount) return;
  renderScoresTicker(mount);
}

function renderScoresTicker(mount) {
  const sport = SPORTS.find((s) => s.id === scoresState.activeSport) || SPORTS[0];

  mount.innerHTML = `
    <div class="scores-tabs">
      ${SPORTS.map(
        (s) => `
        <button
          class="scores-tab${s.id === scoresState.activeSport ? " active" : ""}"
          data-sport="${s.id}"
        >
          <span aria-hidden="true">${s.icon}</span>${escapeHtml(s.label)}
        </button>`
      ).join("")}
    </div>

    <div class="scores-rail">
      <button class="scores-nav" data-dir="-1" aria-label="Scroll left">‹</button>

      <div class="scores-sport-label">
        <span aria-hidden="true">${sport.icon}</span>
        <span>${escapeHtml(sport.label)}</span>
      </div>

      <div class="scores-scroll" id="scores-scroll">
        ${sport.matches.map(matchCardHtml).join("")}
      </div>

      <button class="scores-nav" data-dir="1" aria-label="Scroll right">›</button>
    </div>
  `;

  // Tab switching
  mount.querySelectorAll(".scores-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      scoresState.activeSport = btn.dataset.sport;
      renderScoresTicker(mount);
    });
  });

  // Scroll arrows
  const scrollEl = mount.querySelector("#scores-scroll");
  mount.querySelectorAll(".scores-nav").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dir = Number(btn.dataset.dir);
      scrollEl.scrollBy({ left: dir * scrollEl.clientWidth * 0.8, behavior: "smooth" });
    });
  });
}

function matchCardHtml(m) {
  const showScore = m.status !== "upcoming";
  return `
    <div class="score-card">
      ${statusBadgeHtml(m.status)}
      <div class="score-teams">
        ${teamRowHtml(m.team1, showScore)}
        ${teamRowHtml(m.team2, showScore)}
      </div>
      <span class="score-date">${escapeHtml(m.dateLabel)}</span>
    </div>
  `;
}

function statusBadgeHtml(status) {
  if (status === "live") {
    return `<span class="score-badge live"><span class="live-dot"></span>Live</span>`;
  }
  if (status === "finished") {
    return `<span class="score-badge finished">Finished</span>`;
  }
  return `<span class="score-badge upcoming">Upcoming</span>`;
}

function teamRowHtml(team, showScore) {
  const isTba = !team.flag;
  return `
    <div class="team-row">
      <div class="team-id">
        <span class="team-flag${isTba ? " tba" : ""}" aria-hidden="true">${
    isTba ? "?" : team.flag
  }</span>
        <span class="team-code">${escapeHtml(team.code)}</span>
      </div>
      ${showScore ? `<span class="team-score">${escapeHtml(team.score ?? "-")}</span>` : ""}
    </div>
  `;
}

function escapeHtml(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

initScoresTicker();