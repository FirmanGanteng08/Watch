// DOM ELEMENTS
const trendingContainer = document.getElementById("trending-container");

// --- UTILITY FUNCTIONS ---
function logout(e) {
    if (e) e.preventDefault();
    if (confirm("Are you sure you want to logout?")) {
        localStorage.clear();
        alert("Logged out successfully!");
        window.location.href = "index.html";
    }
}

// Featured Section
const featuredImage = document.getElementById("featured-image");
const featuredTitle = document.getElementById("featured-title");
const featuredYear = document.getElementById("featured-year");
const featuredGenre = document.getElementById("featured-genre");
const featuredDuration = document.getElementById("featured-duration");
const featuredDescription = document.getElementById("featured-description");
const featuredFavBtn = document.querySelector(".btn-fav-featured");

// Sidebar
const sidebarMenu = document.querySelectorAll(".sidebar-menu a");
const sidebarFooter = document.querySelectorAll(".sidebar-footer a");

// Top Menu
const topMenu = document.querySelectorAll(".top .menu a");

// Search
const searchBtn = document.querySelector(".icon-search");
const notifBtn = document.querySelector(".icon-notif");
const profileBtn = document.querySelector(".profile");
const searchModal = document.getElementById("search-modal");
const searchInput = document.getElementById("search-input");
const searchSubmit = document.getElementById("search-submit");
const searchResults = document.getElementById("search-results");
const searchModalClose = document.querySelector(".search-modal-close");

// State
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let allAnimeData = [];
const BASE_URL = "https://api.jikan.moe/v4";

// ============================================
// LOCAL STORAGE FUNCTIONS
// ============================================
function saveFavorites() {
  localStorage.setItem("favorites", JSON.stringify(favorites));
}

function removeFavorite(animeId) {
  favorites = favorites.filter(fav => fav.id !== animeId);
  saveFavorites();
}

function addFavorite(animeId, title) {
  if (!favorites.find(fav => fav.id === animeId)) {
    favorites.push({ id: animeId, title: title });
    saveFavorites();
  }
}

function isFavorite(animeId) {
  return favorites.some(fav => fav.id === animeId);
}

// ============================================
// CARD CREATION
// ============================================
function makeCard(anime) {
  const card = document.createElement("div");
  card.className = "card";
  card.style.cursor = "pointer";

  const isFav = isFavorite(anime.mal_id);
  const favClass = isFav ? "fav-btn active" : "fav-btn";

  card.innerHTML = `
    <img src="${anime.images.jpg.image_url}" alt="${anime.title}" style="min-height: 150px; background: #333;">
    <button class="${favClass}" data-anime-id="${anime.mal_id}" style="color: ${isFav ? 'red' : '#999'};">♥</button>
    <div class="card-info">
      <h3>${anime.title}</h3>
      <p>${anime.year || "N/A"} | ${anime.type || "N/A"}</p>
    </div>
  `;

  const favBtn = card.querySelector(".fav-btn");
  favBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handleCardFavorite(anime, favBtn);
  });

  card.addEventListener("click", () => {
    showAnimeDetail(anime.mal_id);
  });

  return card;
}

// ============================================
// UPDATE FEATURED SECTION
// ============================================
function updateFeatured(anime) {
  featuredTitle.textContent = anime.title;
  featuredYear.textContent = anime.year || "N/A";
  featuredGenre.textContent = anime.type || "N/A";
  featuredDuration.textContent = anime.episodes ? `${anime.episodes} Episodes` : "N/A";
  
  const synopsis = anime.synopsis || "No description available";
  featuredDescription.textContent = synopsis.length > 300 ? synopsis.substring(0, 300) + "..." : synopsis;
  
  if (anime.images?.jpg?.large_image_url) {
    featuredImage.src = anime.images.jpg.large_image_url;
    featuredImage.onerror = () => {
      featuredImage.src = anime.images.jpg.image_url;
    };
  }

  allAnimeData = [anime];
  updateFeaturedFavBtn();
}

function updateFeaturedFavBtn() {
  if (allAnimeData.length > 0) {
    const isFav = isFavorite(allAnimeData[0].mal_id);
    featuredFavBtn.style.opacity = isFav ? "1" : "0.6";
  }
}

// ============================================
// HANDLE CARD FAVORITE
// ============================================
function handleCardFavorite(anime, favBtn) {
  if (isFavorite(anime.mal_id)) {
    removeFavorite(anime.mal_id);
    favBtn.textContent = "♡";
    favBtn.style.color = "#999";
  } else {
    addFavorite(anime.mal_id, anime.title);
    favBtn.textContent = "♥";
    favBtn.style.color = "red";
  }
}

// ============================================
// LOAD TRENDING
// ============================================
async function loadTrending() {
  try {
    const res = await fetch(`${BASE_URL}/anime?order_by=score&sort=desc&limit=25&sfw=true`);
    const json = await res.json();

    trendingContainer.innerHTML = "";
    // Tampilkan 12 anime dengan rating tertinggi sebagai grid card
    json.data.slice(0, 12).forEach(a => trendingContainer.appendChild(makeCard(a)));

    // Tampilkan anime top-rated di featured section
    if (json.data.length > 0) {
      allAnimeData = json.data;
      updateFeatured(json.data[0]);
    }
  } catch (error) {
    console.error("Error loading trending:", error);
    trendingContainer.innerHTML = `<p style="color: #888; padding: 20px;">Gagal memuat data. Failed to fetch</p>`;
  }
}

// ============================================
// SEARCH FUNCTIONS
// ============================================
async function searchAnime(query) {
  if (!query || query.length < 3) return;

  try {
    console.log("Searching for:", query);
    searchResults.innerHTML = '<p style="color:#fff; padding:20px;">Searching...</p>';

    const url = `${BASE_URL}/anime?q=${encodeURIComponent(query)}&limit=25&sfw=true`;
    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`API error: ${res.status}`);
    }

    const json = await res.json();
    let list = json.data;

    searchResults.innerHTML = "";

    if (!list || list.length === 0) {
      searchResults.innerHTML = `<p style="color: #888; padding: 20px;">Tidak ditemukan anime: "${query}"</p>`;
      return;
    }

    const queryLower = query.toLowerCase();

    list.sort((a, b) => {
      const titleA = (a.title || "").toLowerCase();
      const titleB = (b.title || "").toLowerCase();
      const titleEngA = (a.title_english || "").toLowerCase();
      const titleEngB = (b.title_english || "").toLowerCase();

      const aStartsWith = titleA.startsWith(queryLower) || titleEngA.startsWith(queryLower);
      const bStartsWith = titleB.startsWith(queryLower) || titleEngB.startsWith(queryLower);

      if (aStartsWith && !bStartsWith) return -1;
      if (!aStartsWith && bStartsWith) return 1;

      return (b.score || 0) - (a.score || 0);
    });

    list.forEach(anime => {
      if (!anime.images?.jpg?.image_url) return;

      const item = document.createElement("div");
      item.className = "search-result-item";
      item.innerHTML = `
        <img src="${anime.images.jpg.image_url}" alt="${anime.title}">
        <div class="search-result-info">
          <h3>${anime.title}</h3>
          <p>${anime.year || "N/A"} | ${anime.type || "TV"} | ⭐ ${anime.score || 'N/A'}</p>
        </div>
      `;

      item.addEventListener("click", () => {
        if (!isFavorite(anime.mal_id)) {
          addFavorite(anime.mal_id, anime.title);
          alert(`Added ${anime.title} to favorites!`);
        } else {
          alert(`${anime.title} is already in favorites!`);
        }
        closeSearchModal();
      });

      searchResults.appendChild(item);
    });

  } catch (error) {
    console.error("Error searching anime:", error);
    searchResults.innerHTML = `<p style="color: red; padding: 20px;">Error: ${error.message}</p>`;
  }
}

function openSearchModal() {
  searchModal.classList.add("active");
  searchInput.focus();
  searchResults.innerHTML = "";
}

function closeSearchModal() {
  searchModal.classList.remove("active");
  searchInput.value = "";
  searchResults.innerHTML = "";
}

// ============================================
// ANIME DETAIL MODAL
// ============================================
async function showAnimeDetail(animeId) {
  try {
    const res = await fetch(`${BASE_URL}/anime/${animeId}/full`);
    const json = await res.json();
    const anime = json.data;

    document.getElementById("detail-image").src = anime.images.jpg.large_image_url || anime.images.jpg.image_url;
    document.getElementById("detail-title").textContent = anime.title;
    document.getElementById("detail-synopsis").textContent = anime.synopsis || "No synopsis available";
    
    document.getElementById("detail-rating").textContent = `Rating: ${anime.score || "N/A"}/10`;
    document.getElementById("detail-episodes").textContent = `Episodes: ${anime.episodes || "N/A"}`;
    document.getElementById("detail-status").textContent = `Status: ${anime.status || "N/A"}`;

    document.getElementById("detail-type").textContent = anime.type || "N/A";
    document.getElementById("detail-episodes-info").textContent = anime.episodes || "N/A";
    document.getElementById("detail-status-info").textContent = anime.status || "N/A";
    document.getElementById("detail-aired").textContent = anime.aired?.string || "N/A";
    document.getElementById("detail-studios").textContent = anime.studios?.map(s => s.name).join(", ") || "N/A";
    document.getElementById("detail-source").textContent = anime.source || "N/A";

    const genresList = document.getElementById("detail-genres");
    genresList.innerHTML = "";
    if (anime.genres && anime.genres.length > 0) {
      anime.genres.forEach(genre => {
        const tag = document.createElement("span");
        tag.style.cssText = "display: inline-block; background: var(--accent); color: white; padding: 6px 12px; border-radius: 20px; margin: 4px; font-size: 12px;";
        tag.textContent = genre.name;
        genresList.appendChild(tag);
      });
    } else {
      genresList.textContent = "N/A";
    }

    document.getElementById("detail-score").textContent = anime.score || "N/A";
    document.getElementById("detail-ranked").textContent = anime.rank ? `#${anime.rank}` : "N/A";
    document.getElementById("detail-popularity").textContent = anime.popularity ? `#${anime.popularity}` : "N/A";

    const watchBtn = document.querySelector(".btn-watch-detail");
    watchBtn.onclick = () => {
      if (anime.url) {
        window.open(anime.url, '_blank');
      } else {
        alert("Watch page not available");
      }
    };

    // Add streaming providers info
    const streaming = anime.streaming;
    let streamingHtml = "";
    if (streaming && streaming.length > 0) {
      streamingHtml = `
        <div class="detail-section" style="margin-top: 20px;">
          <h3>Watch On</h3>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            ${streaming.map(s => `
              <a href="${s.url}" target="_blank" 
                 style="display: inline-block; background: var(--accent); color: white; 
                        padding: 8px 16px; border-radius: 5px; text-decoration: none; 
                        font-size: 13px; transition: 0.3s;">
                ${s.name}
              </a>
            `).join("")}
          </div>
        </div>
      `;
    }

    const detailInfo = document.querySelector(".anime-detail-info");
    if (streamingHtml) {
      detailInfo.insertAdjacentHTML('beforeend', streamingHtml);
    }

    const favBtn = document.querySelector(".btn-fav-detail");
    const isFav = isFavorite(animeId);
    favBtn.textContent = isFav ? "♥ Remove from Favorites" : "♡ Add to Favorites";
    favBtn.style.color = isFav ? "red" : "white";
    favBtn.onclick = () => {
      if (isFavorite(animeId)) {
        removeFavorite(animeId);
        favBtn.textContent = "♡ Add to Favorites";
        favBtn.style.color = "white";
      } else {
        addFavorite(animeId, anime.title);
        favBtn.textContent = "♥ Remove from Favorites";
        favBtn.style.color = "red";
      }
    };

    document.getElementById("anime-detail-modal").classList.add("active");
  } catch (error) {
    console.error("Error loading anime detail:", error);
    alert("Error loading anime details. Please try again.");
  }
}

function closeAnimeDetail() {
  document.getElementById("anime-detail-modal").classList.remove("active");
}

// ============================================
// EVENT LISTENERS
// ============================================
const animeDetailModal = document.getElementById("anime-detail-modal");
const animeDetailClose = document.querySelector(".anime-detail-close");

animeDetailClose.addEventListener("click", closeAnimeDetail);

animeDetailModal.addEventListener("click", (e) => {
  if (e.target === animeDetailModal) closeAnimeDetail();
});

// ============================================
// EVENT LISTENERS
// ============================================

// Featured favorite button
featuredFavBtn.addEventListener("click", () => {
  if (allAnimeData.length > 0) {
    const hero = allAnimeData[0];
    if (isFavorite(hero.mal_id)) {
      removeFavorite(hero.mal_id);
    } else {
      addFavorite(hero.mal_id, hero.title);
    }
    updateFeaturedFavBtn();
  }
});

// Featured watch button
const watchBtnFeatured = document.querySelector(".featured-buttons .btn-watch");
if (watchBtnFeatured) {
  watchBtnFeatured.addEventListener("click", () => {
    if (allAnimeData.length > 0) {
      alert(`▶ Now Playing: ${featuredTitle.textContent}\n\nEnjoy watching!`);
    }
  });
}

// Search
searchBtn.addEventListener("click", openSearchModal);
searchModalClose.addEventListener("click", closeSearchModal);

searchSubmit.addEventListener("click", () => {
  const query = searchInput.value.trim();
  if (query) {
    searchAnime(query);
  }
});

searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    const query = searchInput.value.trim();
    if (query) {
      searchAnime(query);
    }
  }
});

searchModal.addEventListener("click", (e) => {
  if (e.target === searchModal) {
    closeSearchModal();
  }
});

// Notifications
notifBtn.addEventListener("click", () => {
  alert("No new notifications");
});

// Profile
profileBtn.addEventListener("click", () => {
  alert("Profile settings coming soon!");
});

// Top menu - all link to home
topMenu.forEach(link => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    alert("Feature coming soon");
  });
});

// Sidebar menu
sidebarMenu.forEach(link => {
  link.addEventListener("click", (e) => {
    if (link.textContent.trim() === "Trending") {
      e.preventDefault();
      return;
    }
  });
});

// Sidebar footer
sidebarFooter[0].addEventListener("click", (e) => {
  e.preventDefault();
  alert("Settings coming soon!");
});

sidebarFooter[1].addEventListener("click", (e) => {
  e.preventDefault();
  if (confirm("Are you sure you want to logout?")) {
    alert("Logged out successfully!");
  }
});

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener("DOMContentLoaded", () => {
  loadTrending();
});
