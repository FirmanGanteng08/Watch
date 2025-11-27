// DOM ELEMENTS
const favoritesContainer = document.getElementById("favorites-container");
const favoritesCount = document.getElementById("favorites-count");
const emptyState = document.getElementById("empty-state");

// --- UTILITY FUNCTIONS ---
function logout(e) {
    if (e) e.preventDefault();
    if (confirm("Are you sure you want to logout?")) {
        localStorage.clear();
        alert("Logged out successfully!");
        window.location.href = "index.html";
    }
}

// Sidebar
const sidebarMenu = document.querySelectorAll(".sidebar-menu a");
const sidebarFooter = document.querySelectorAll(".sidebar-footer a");
const searchBtn = document.querySelector(".icon-search");
const notifBtn = document.querySelector(".icon-notif");
const profileBtn = document.querySelector(".profile");

// Search Modal
const searchModal = document.getElementById("search-modal");
const searchInput = document.getElementById("search-input");
const searchSubmit = document.getElementById("search-submit");
const searchResults = document.getElementById("search-results");
const searchModalClose = document.querySelector(".search-modal-close");

let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

// ============================================
// LOCAL STORAGE FUNCTIONS
// ============================================
function saveFavorites() {
  localStorage.setItem("favorites", JSON.stringify(favorites));
}

function removeFavorite(animeId) {
  favorites = favorites.filter(fav => fav.id !== animeId);
  saveFavorites();
  loadFavorites();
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

  card.innerHTML = "<img src=\"" + anime.images.jpg.image_url + "\" alt=\"" + anime.title + "\" style=\"min-height: 150px; background: #333;\">" +
    "<button class=\"fav-btn\" data-anime-id=\"" + anime.mal_id + "\" style=\"color: red;\">♥</button>" +
    "<div class=\"card-info\">" +
    "<h3>" + anime.title + "</h3>" +
    "<p>" + (anime.year || "N/A") + " | " + (anime.type || "N/A") + "</p>" +
    "</div>";

  const favBtn = card.querySelector(".fav-btn");
  favBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (confirm("Remove from favorites?")) {
      removeFavorite(anime.mal_id);
    }
  });

  card.addEventListener("click", () => {
    showAnimeDetail(anime.mal_id);
  });

  return card;
}

// ============================================
// LOAD FAVORITES
// ============================================
async function loadFavorites() {
  favoritesContainer.innerHTML = "";
  
  // Cek jika belum ada anime favorit
  if (favorites.length === 0) {
    emptyState.style.display = "block";
    favoritesCount.innerHTML = "";
    return;
  }
  
  // Tampilkan jumlah total favorit
  emptyState.style.display = "none";
  favoritesCount.innerHTML = "Total Favorites: " + favorites.length;
  
  // Fetch dan tampilkan setiap anime favorit dari localStorage
  for (let fav of favorites) {
    try {
      const res = await fetch("https://api.jikan.moe/v4/anime/" + fav.id);
      const json = await res.json();
      if (json.data) {
        favoritesContainer.appendChild(makeCard(json.data));
      }
    } catch (error) {
      console.error("Error loading favorite:", error);
    }
  }
}

// ============================================
// SEARCH FUNCTIONS
// ============================================
async function searchAnime(query) {
  // 1. Validasi Input
  if (!query || query.length < 3) return; 

  try {
    console.log("Searching for:", query);
    searchResults.innerHTML = '<p style="color:#fff; padding:20px;">Searching...</p>';
    
    // Kita tidak pakai 'order_by' yang ketat di sini, biar Jikan mengembalikan
    // hasil pencarian teks murni (default relevance), lalu kita urutkan sendiri.
    // limit=25 agar kita punya cukup opsi untuk diurutkan.
    const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=25&sfw=true`;
    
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

    // --- INI LOGIKA PENGURUTAN PINTARNYA ---
    const queryLower = query.toLowerCase();

    list.sort((a, b) => {
      // Ambil judul utama dan judul inggris (jika ada)
      const titleA = (a.title || "").toLowerCase();
      const titleB = (b.title || "").toLowerCase();
      const titleEngA = (a.title_english || "").toLowerCase();
      const titleEngB = (b.title_english || "").toLowerCase();

      // Cek apakah judul DIAWALI dengan query (Misal: "Naruto Shi" -> "Naruto Shippuden")
      const aStartsWith = titleA.startsWith(queryLower) || titleEngA.startsWith(queryLower);
      const bStartsWith = titleB.startsWith(queryLower) || titleEngB.startsWith(queryLower);

      // Jika A diawali query, tapi B tidak -> A menang (return -1)
      if (aStartsWith && !bStartsWith) return -1;
      // Jika B diawali query, tapi A tidak -> B menang (return 1)
      if (!aStartsWith && bStartsWith) return 1;

      // Jika keduanya sama-sama diawali (atau sama-sama tidak), 
      // kita adu berdasarkan Score atau Popularitas sebagai Tie-Breaker
      return (b.score || 0) - (a.score || 0);
    });
    // ----------------------------------------
    
    // Render hasil yang sudah diurutkan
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
        addToFavorites(anime);
      });
      
      searchResults.appendChild(item);
    });

  } catch (error) {
    console.error("Error searching anime:", error);
    searchResults.innerHTML = `<p style="color: red; padding: 20px;">Error: ${error.message}</p>`;
  }
}

function addToFavorites(anime) {
  if (!isFavorite(anime.mal_id)) {
    favorites.push({ id: anime.mal_id, title: anime.title });
    saveFavorites();
    alert("Added " + anime.title + " to favorites!");
    closeSearchModal();
    loadFavorites();
  } else {
    alert(anime.title + " is already in favorites!");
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
    const res = await fetch(`https://api.jikan.moe/v4/anime/${animeId}/full`);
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
        favorites.push({ id: animeId, title: anime.title });
        saveFavorites();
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

notifBtn.addEventListener("click", () => {
  alert("No new notifications");
});

profileBtn.addEventListener("click", () => {
  alert("Profile settings coming soon!");
});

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
  loadFavorites();
});
