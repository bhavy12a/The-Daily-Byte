/* =========================================================
   The Daily Byte — script.js
   Beginner-friendly vanilla JavaScript
   Uses NewsAPI.org (https://newsapi.org) for live news
   ========================================================= */

/* ---------------------------------------------------------
   1) CONFIG
   ---------------------------------------------------------
   Get your own FREE API key from https://newsdata.io/register
   Then paste it below instead of "YOUR_API_KEY_HERE".

   NOTE FOR STUDENTS:
   newsdata.io's free plan gives a limited number of credits per
   day and returns a maximum of 10 articles per request. It
   generally allows requests directly from the browser (no
   localhost-only restriction), which makes it easier for a
   college project hosted anywhere. Still, if the live API call
   fails for any reason (wrong key, no internet, rate limit),
   this project automatically falls back to sample/demo news so
   the UI still works and can be evaluated offline.
------------------------------------------------------------ */
const API_KEY = "pub_9106f485bffc4aab96231e6ebffe6480";
const COUNTRY = "in"; // change to "us", "gb", etc. if you like
const BASE_URL = "https://newsdata.io/api/1";

/* ---------------------------------------------------------
   2) GRAB ELEMENTS FROM THE DOM
   ------------------------------------------------------- */
const newsContainer = document.getElementById("newsContainer");
const loadingSpinner = document.getElementById("loadingSpinner");
const errorBox = document.getElementById("errorBox");
const resultCount = document.getElementById("resultCount");
const newsSectionTitle = document.getElementById("newsSectionTitle");

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");

const navLinks = document.querySelectorAll(".nav-category-list .nav-link");
const categoryCards = document.querySelectorAll(".category-card");

const darkModeBtn = document.getElementById("darkModeBtn");
const darkModeIcon = document.getElementById("darkModeIcon");

let currentCategory = "general";

/* ---------------------------------------------------------
   3) SAMPLE / FALLBACK NEWS DATA
   (used only if the live API call does not work)
   ------------------------------------------------------- */
const fallbackNews = [
  {
    title: "Sample Story: Markets End Higher on Strong Earnings",
    description:
      "This is placeholder content shown because the live news API could not be reached. Add your newsdata.io key in script.js to see real headlines.",
    image_url:
      "https://images.unsplash.com/photo-1495020689067-958852a7765e?w=600&q=80",
    source_name: "Demo Source",
    pubDate: new Date().toISOString(),
    link: "#",
  },
  {
    title: "Sample Story: New Tech Gadget Launched This Week",
    description:
      "This is demo/offline content. Once a valid API key is added and the API responds successfully, real articles will replace this text automatically.",
    image_url:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=600&q=80",
    source_name: "Demo Source",
    pubDate: new Date().toISOString(),
    link: "#",
  },
  {
    title: "Sample Story: Local Team Wins Championship Final",
    description:
      "Sample card used for offline preview / demonstration purposes only, so the page never looks empty during evaluation.",
    image_url:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&q=80",
    source_name: "Demo Source",
    pubDate: new Date().toISOString(),
    link: "#",
  },
  {
    title: "Sample Story: Health Experts Share Everyday Wellness Tips",
    description:
      "This card is only shown when the real API call fails so the layout can still be reviewed without an internet-based news source.",
    image_url:
      "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=600&q=80",
    source_name: "Demo Source",
    pubDate: new Date().toISOString(),
    link: "#",
  },
];

/* ---------------------------------------------------------
   4) INITIAL SETUP ON PAGE LOAD
   ------------------------------------------------------- */
window.addEventListener("DOMContentLoaded", () => {
  showTodayDate();
  setupDarkModePreference();
  fetchTopHeadlines(currentCategory);

  document.getElementById("footerYear").textContent = new Date().getFullYear();
});

/* Show today's date nicely in the hero section, e.g. "Friday, 10 July 2026" */
function showTodayDate() {
  const options = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  const todayText = new Date().toLocaleDateString("en-US", options);
  document.getElementById("todayDate").textContent = todayText;
}

/* ---------------------------------------------------------
   5) DARK MODE
   ------------------------------------------------------- */
function setupDarkModePreference() {
  const savedMode = localStorage.getItem("dailybyte-theme");
  if (savedMode === "dark") {
    document.body.classList.add("dark-mode");
    darkModeIcon.classList.replace("bi-moon-stars-fill", "bi-sun-fill");
  }
}

darkModeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  const isDark = document.body.classList.contains("dark-mode");

  // Swap the icon between moon and sun
  darkModeIcon.classList.toggle("bi-moon-stars-fill", !isDark);
  darkModeIcon.classList.toggle("bi-sun-fill", isDark);

  // Remember the choice for next visit
  localStorage.setItem("dailybyte-theme", isDark ? "dark" : "light");
});

/* ---------------------------------------------------------
   6) CATEGORY NAVIGATION (navbar links + category cards)
   ------------------------------------------------------- */
navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const category = link.getAttribute("data-category");
    selectCategory(category);
  });
});

categoryCards.forEach((card) => {
  card.addEventListener("click", () => {
    const category = card.getAttribute("data-category");
    selectCategory(category);
  });
});

function selectCategory(category) {
  currentCategory = category;

  // Update active styling on navbar links
  navLinks.forEach((l) => l.classList.remove("active"));
  const activeLink = document.querySelector(
    `.nav-category-list .nav-link[data-category="${category}"]`
  );
  if (activeLink) activeLink.classList.add("active");

  // Update active styling on category cards
  categoryCards.forEach((c) => c.classList.remove("active-category"));
  const activeCard = document.querySelector(
    `.category-card[data-category="${category}"]`
  );
  if (activeCard) activeCard.classList.add("active-category");

  // Clear the search box since we're browsing a category now
  searchInput.value = "";

  const titleText = category.charAt(0).toUpperCase() + category.slice(1);
  newsSectionTitle.textContent =
    category === "general" ? "Top Headlines" : titleText + " News";

  fetchTopHeadlines(category);

  // Smooth scroll down to the news section
  document.getElementById("newsContainer").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------------------------------------------------------
   7) SEARCH BAR
   ------------------------------------------------------- */
searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();

  if (query === "") {
    return; // don't search for an empty string
  }

  // Un-highlight category buttons while a search is active
  navLinks.forEach((l) => l.classList.remove("active"));
  categoryCards.forEach((c) => c.classList.remove("active-category"));

  newsSectionTitle.textContent = `Search Results for "${query}"`;
  searchNews(query);
});

/* ---------------------------------------------------------
   8) FETCHING NEWS FROM THE API
   ------------------------------------------------------- */
async function fetchTopHeadlines(category) {
  showLoading();

  // newsdata.io's "latest" endpoint returns recent articles (past 48 hrs).
  // "general" isn't a valid category value for the API, so we simply
  // leave the category param out and let it return top news for the country.
  let url = `${BASE_URL}/latest?apikey=${API_KEY}&country=${COUNTRY}&language=en`;
  if (category && category !== "general") {
    url += `&category=${category}`;
  }

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== "success" || !data.results || data.results.length === 0) {
      throw new Error(data.results?.message || "No articles found.");
    }

    renderNews(data.results);
    hideError();
  } catch (error) {
    console.warn("Live API call failed, showing sample news instead:", error.message);
    showError(
      "Could not load live news right now (check your API key / daily credit limit in script.js). Showing sample headlines instead."
    );
    renderNews(fallbackNews);
  } finally {
    hideLoading();
  }
}

async function searchNews(query) {
  showLoading();

  const url = `${BASE_URL}/latest?apikey=${API_KEY}&q=${encodeURIComponent(
    query
  )}&language=en`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== "success" || !data.results || data.results.length === 0) {
      throw new Error("No articles found for this search.");
    }

    renderNews(data.results);
    hideError();
  } catch (error) {
    console.warn("Search API call failed, showing sample news instead:", error.message);
    showError(
      `Could not search live news for "${query}" right now. Showing sample headlines instead.`
    );
    renderNews(fallbackNews);
  } finally {
    hideLoading();
  }
}

/* ---------------------------------------------------------
   9) RENDERING NEWS CARDS
   ------------------------------------------------------- */
function renderNews(articles) {
  newsContainer.innerHTML = ""; // clear old cards
  resultCount.textContent = `${articles.length} articles`;

  articles.forEach((article) => {
    // Skip articles NewsAPI sometimes sends with no real content
    if (!article.title || article.title === "[Removed]") return;

    const fallbackImage =
      "https://images.unsplash.com/photo-1495020689067-958852a7765e?w=600&q=80";

    const col = document.createElement("div");
    col.className = "col-sm-6 col-lg-4";

    // newsdata.io article fields: title, description, link, image_url,
    // source_name (or source_id), pubDate
    const sourceName = article.source_name || article.source_id || "Unknown Source";

    col.innerHTML = `
      <div class="news-card">
        <div class="news-card-img-wrap">
          <img
            src="${article.image_url || fallbackImage}"
            alt="${escapeHtml(article.title)}"
            onerror="this.src='${fallbackImage}'"
            loading="lazy"
          />
        </div>
        <div class="news-card-body">
          <p class="news-source">${escapeHtml(sourceName)}</p>
          <h3 class="news-title">${escapeHtml(article.title)}</h3>
          <p class="news-desc">${escapeHtml(article.description || "No description available for this article.")}</p>
          <div class="news-card-footer">
            <span>${formatDate(article.pubDate)}</span>
            <a href="${article.link}" target="_blank" rel="noopener noreferrer">Read More &rarr;</a>
          </div>
        </div>
      </div>
    `;

    newsContainer.appendChild(col);
  });
}

/* ---------------------------------------------------------
   10) SMALL HELPER FUNCTIONS
   ------------------------------------------------------- */
function showLoading() {
  loadingSpinner.classList.remove("d-none");
  newsContainer.innerHTML = "";
}

function hideLoading() {
  loadingSpinner.classList.add("d-none");
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("d-none");
}

function hideError() {
  errorBox.classList.add("d-none");
  errorBox.textContent = "";
}

function formatDate(dateString) {
  if (!dateString) return "";
  const options = { day: "numeric", month: "short", year: "numeric" };
  return new Date(dateString).toLocaleDateString("en-US", options);
}

// Basic protection so article text can't accidentally break our HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
