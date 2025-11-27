// --- KONFIGURASI ---
const BASE_URL = "https://api.jikan.moe/v4";

// --- UTILITY FUNCTIONS ---
function logout(e) {
    if (e) e.preventDefault();
    if (confirm("Are you sure you want to logout?")) {
        localStorage.clear();
        alert("Logged out successfully!");
        window.location.href = "index.html";
    }
}

// --- DOM ELEMENTS ---
const TRENDING = document.getElementById("trending-container");
const CONTINUE = document.getElementById("continue-container");
const HERO_TITLE = document.getElementById("hero-title");
const HERO_SUB = document.getElementById("hero-sub");
const HERO_BG = document.querySelector(".hero-bg");

// Sidebar & Navigation
const sidebarMenu = document.querySelectorAll(".sidebar-menu a");
const sidebarFooter = document.querySelectorAll(".sidebar-footer a");
const topMenu = document.querySelectorAll(".top .menu a");
const searchBtn = document.querySelector(".icon-search");
const notifBtn = document.querySelector(".icon-notif");
const profileBtn = document.querySelector(".profile");
const watchNowBtn = document.querySelector(".btn-watch");
const heroFavBtn = document.querySelector(".btn-fav");

// Search Modal
const searchModal = document.getElementById("search-modal");
const searchInput = document.getElementById("search-input");
const searchSubmit = document.getElementById("search-submit");
const searchResults = document.getElementById("search-results");
const searchModalClose = document.querySelector(".search-modal-close");

// State
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let allAnimeData = [];

// --- HELPER FUNCTIONS ---

// Delay helper untuk menghindari Rate Limit Jikan API
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Storage Functions
function saveFavorites() {
    localStorage.setItem("favorites", JSON.stringify(favorites));
}

function addFavorite(animeId, title) {
    if (!favorites.find(fav => fav.id === animeId)) {
        favorites.push({ id: animeId, title: title });
        saveFavorites();
        console.log(`Added to favorites: ${title}`);
    }
}

function removeFavorite(animeId) {
    favorites = favorites.filter(fav => fav.id !== animeId);
    saveFavorites();
}

function isFavorite(animeId) {
    return favorites.some(fav => fav.id === animeId);
}

// --- UI CREATION ---

function makeCard(anime, large = false) {
    const card = document.createElement("div");
    card.className = "card";
    card.style.cursor = "pointer";
    if (large) card.style.minWidth = "320px";

    const isFav = isFavorite(anime.mal_id);
    const heartColor = isFav ? "red" : "rgba(0,0,0,0.5)"; 
    const heartSymbol = isFav ? "♥" : "♡"; 

    card.innerHTML = `
        <img src="${anime.images.jpg.image_url}" alt="${anime.title}" loading="lazy" style="min-height: 150px; background: #333;">
        <button class="fav-btn" data-anime-id="${anime.mal_id}" data-title="${anime.title}" style="color: ${heartColor}; font-size: 1.2rem;">
            ${heartSymbol}
        </button>
        <div class="card-info">
            <h3>${anime.title}</h3>
            <p>${anime.year || "N/A"} | ${anime.type || "TV"}</p>
        </div>
    `;

    const favBtn = card.querySelector(".fav-btn");
    favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        handleCardFavorite(anime.mal_id, anime.title, favBtn);
    });

    card.addEventListener("click", () => {
        showAnimeDetail(anime.mal_id);
    });

    return card;
}

// --- HANDLERS ---

function handleCardFavorite(animeId, title, btn) {
    if (isFavorite(animeId)) {
        removeFavorite(animeId);
        btn.textContent = "♡";
        btn.style.color = "rgba(0,0,0,0.5)";
    } else {
        addFavorite(animeId, title);
        btn.textContent = "♥";
        btn.style.color = "red";
    }
}

function handleHeroFavorite() {
    // Ambil data dari elemen Hero saat ini (lebih aman daripada array global)
    // Atau gunakan global state 'currentHeroAnime' jika ada.
    // Di sini kita pakai logika yang ada: allAnimeData[0] (hati-hati, ini bisa tidak akurat jika user klik card lain)
    
    // Saran perbaikan: Simpan data hero saat ini di variabel terpisah
    const title = HERO_TITLE.textContent;
    // Fallback logic kamu yang lama:
    const animeId = allAnimeData[0] ? allAnimeData[0].mal_id : null; 
    
    if (animeId) {
        if (isFavorite(animeId)) {
            removeFavorite(animeId);
            heroFavBtn.style.color = "white"; // Sesuaikan dengan desain
            heroFavBtn.innerHTML = '<i class="fas fa-heart" style="color: grey;"></i> Add to Fav'; // Contoh markup
        } else {
            addFavorite(animeId, title);
            heroFavBtn.style.color = "red";
            heroFavBtn.innerHTML = '<i class="fas fa-heart"></i> Favorited';
        }
    }
}

function updateHero(anime) {
    // Update Text
    HERO_TITLE.textContent = anime.title;
    HERO_SUB.textContent = `${anime.year || 'Unknown'} | ${anime.type || 'TV'} | ${anime.episodes || '?'} eps`;
    
    // Update Button State
    const isFav = isFavorite(anime.mal_id);
    heroFavBtn.style.color = isFav ? "red" : "white";
    // Sesuaikan teks tombol hero kamu di sini
    
    // Update Image dengan Loading State
    HERO_BG.classList.add("loading");
    
    const newImg = new Image();
    newImg.src = anime.images.jpg.large_image_url || anime.images.jpg.image_url;

    newImg.onload = () => {
        HERO_BG.src = newImg.src;
        HERO_BG.classList.remove("loading");
    };

    newImg.onerror = () => {
        // Fallback jika gambar large rusak
        if(anime.images.jpg.image_url !== newImg.src) {
             HERO_BG.src = anime.images.jpg.image_url;
        }
        HERO_BG.classList.remove("loading");
    };
}

// --- API FUNCTIONS ---

async function loadTrending() {
    try {
        const res = await fetch(`${BASE_URL}/top/anime?filter=bypopularity&limit=10`);
        const json = await res.json();
        allAnimeData = json.data;

        TRENDING.innerHTML = "";
        // Tampilkan 8 anime trending pertama sebagai card grid
        json.data.slice(0, 8).forEach(a => TRENDING.appendChild(makeCard(a)));

        // Tampilkan anime paling populer di hero section
        if (json.data.length > 0) {
            updateHero(json.data[0]);
        }
    } catch (error) {
        console.error("Error loading trending:", error);
        TRENDING.innerHTML = `<p class="error-msg">Gagal memuat data. ${error.message}</p>`;
    }
}

async function loadContinue() {
    try {
        // Fetch anime yang sedang tayang (airing) untuk section "Continue Watching"
        const res = await fetch(`${BASE_URL}/top/anime?filter=airing&limit=10`);
        const json = await res.json();
        
        CONTINUE.innerHTML = "";
        // Tampilkan 4 anime airing terbaru sebagai horizontal carousel
        json.data.slice(0, 4).forEach(a => CONTINUE.appendChild(makeCard(a, true)));
    } catch (error) {
        console.error("Error loading continue:", error);
    }
}

async function loadCategory(type, container) {
    try {
        // Fetch anime berdasarkan tipe (Movie atau TV Series)
        let url = `${BASE_URL}/anime?order_by=score&sort=desc&limit=24&sfw=true`;
        
        // Filter berdasarkan tipe yang dipilih
        if (type === 'Movie') url += '&type=Movie';
        if (type === 'TV') url += '&type=TV';
        
        const res = await fetch(url);
        const json = await res.json();
        
        container.innerHTML = "";
        // Tampilkan 8 anime terbaik dari kategori yang dipilih
        json.data.slice(0, 8).forEach(a => container.appendChild(makeCard(a)));
        
        // Update hero dengan anime terbaik dari kategori
        if (json.data.length > 0) {
            allAnimeData = json.data;
            updateHero(json.data[0]);
        }
    } catch (error) {
        console.error(`Error loading ${type}:`, error);
    }
}

// --- SEARCH FUNCTIONS ---

async function searchAnime(query) {
    // Validasi: minimal 3 karakter untuk search
    if (!query || query.length < 3) return; 

    try {
        console.log("Searching for:", query);
        searchResults.innerHTML = '<p style="color:#fff; padding:20px;">Searching...</p>';
        
        // Kita tidak pakai 'order_by' yang ketat di sini, biar Jikan mengembalikan
        // hasil pencarian teks murni (default relevance), lalu kita urutkan sendiri.
        // limit=25 agar kita punya cukup opsi untuk diurutkan.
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

        // --- INI LOGIKA PENGURUTAN PINTARNYA ---
        const queryLower = query.toLowerCase();

        list.sort((a, b) => {
            // Smart sorting: prioritas pada judul yang dimulai dengan query
            const titleA = (a.title || "").toLowerCase();
            const titleB = (b.title || "").toLowerCase();
            const titleEngA = (a.title_english || "").toLowerCase();
            const titleEngB = (b.title_english || "").toLowerCase();

            // Cek judul yang dimulai dengan query (contoh: "Naruto" -> "Naruto Shippuden")
            const aStartsWith = titleA.startsWith(queryLower) || titleEngA.startsWith(queryLower);
            const bStartsWith = titleB.startsWith(queryLower) || titleEngB.startsWith(queryLower);

            // Hasil yang judul awalnya cocok, prioritas tertinggi
            if (aStartsWith && !bStartsWith) return -1;
            if (!aStartsWith && bStartsWith) return 1;

            // Jika sama, urutkan berdasarkan rating (score) tertinggi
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
                selectSearchResult(anime);
            });
            
            searchResults.appendChild(item);
        });

    } catch (error) {
        console.error("Error searching anime:", error);
        searchResults.innerHTML = `<p style="color: red; padding: 20px;">Error: ${error.message}</p>`;
    }
}

function selectSearchResult(anime) {
    closeSearchModal(); // Tutup modal dulu
    
    // Update global data agar tombol fav bekerja
    allAnimeData = [anime];
    
    // Update Hero
    updateHero(anime);

    // Load related (opsional, berdasarkan genre atau rekomendasi)
    // loadSearchRelated(anime.mal_id);
}

function openSearchModal() {
    searchModal.classList.add("active");
    // Fokus ke input setelah modal muncul (perlu sedikit delay untuk transisi CSS)
    setTimeout(() => searchInput.focus(), 100);
}

function closeSearchModal() {
    searchModal.classList.remove("active");
    searchInput.value = "";
    searchResults.innerHTML = "";
}

// --- ANIME DETAIL MODAL ---
async function showAnimeDetail(animeId) {
    try {
        const res = await fetch(`${BASE_URL}/anime/${animeId}/full`);
        const json = await res.json();
        const anime = json.data;

        // Populate detail modal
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

        // Genres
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

        // Statistics
        document.getElementById("detail-score").textContent = anime.score || "N/A";
        document.getElementById("detail-ranked").textContent = anime.rank ? `#${anime.rank}` : "N/A";
        document.getElementById("detail-popularity").textContent = anime.popularity ? `#${anime.popularity}` : "N/A";

        // Setup watch button - link ke MyAnimeList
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

        // Insert streaming providers before closing the detail section
        const detailInfo = document.querySelector(".anime-detail-info");
        if (streamingHtml) {
            detailInfo.insertAdjacentHTML('beforeend', streamingHtml);
        }

        // Setup favorite button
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

        // Show modal
        document.getElementById("anime-detail-modal").classList.add("active");
    } catch (error) {
        console.error("Error loading anime detail:", error);
        alert("Error loading anime details. Please try again.");
    }
}

function closeAnimeDetail() {
    document.getElementById("anime-detail-modal").classList.remove("active");
}

// --- EVENT LISTENERS ---

// Anime Detail Modal
const animeDetailModal = document.getElementById("anime-detail-modal");
const animeDetailClose = document.querySelector(".anime-detail-close");

animeDetailClose.addEventListener("click", closeAnimeDetail);

animeDetailModal.addEventListener("click", (e) => {
    if (e.target === animeDetailModal) closeAnimeDetail();
});

// Search
searchBtn.addEventListener("click", openSearchModal);
searchModalClose.addEventListener("click", closeSearchModal);

searchSubmit.addEventListener("click", () => {
    const query = searchInput.value.trim();
    if (query) searchAnime(query);
});

searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        const query = searchInput.value.trim();
        if (query) searchAnime(query);
    }
});

// Close modal when clicking outside
searchModal.addEventListener("click", (e) => {
    if (e.target === searchModal) closeSearchModal();
});

// Sidebar Navigation
// sidebarMenu.forEach(link => {
//     link.addEventListener("click", (e) => {
//         e.preventDefault();
//         sidebarMenu.forEach(l => l.classList.remove("active"));
//         link.classList.add("active");
        
//         const text = link.textContent.trim().toLowerCase();
        
//         if (text.includes("home")) loadTrending();
//         else if (text.includes("favourite")) window.location.href = "favorite.html";
//         else if (text.includes("trending")) window.location.href = "trending.html";
//     });
// });

// Top Menu Navigation
topMenu.forEach(link => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        // Hapus active class dari semua, tambah ke yang diklik
        topMenu.forEach(l => l.classList.remove("active")); // Asumsi ada class active
        link.classList.add("active");

        const text = link.textContent.trim().toLowerCase();
        
        if (text === "movies") loadCategory('Movie', TRENDING);
        else if (text === "series") loadCategory('TV', TRENDING);
        else if (text === "documentaries") alert("Documentaries category not available yet in API filter");
    });
});

// Buttons
heroFavBtn.addEventListener("click", handleHeroFavorite);

watchNowBtn.addEventListener("click", () => {
    if (allAnimeData.length > 0 && allAnimeData[0].url) {
        window.open(allAnimeData[0].url, '_blank');
    } else {
        alert("Watch page not available");
    }
});

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", async () => {
    // Muat Trending dulu
    await loadTrending();
    
    // Beri jeda 1 detik sebelum memuat 'Continue' agar tidak kena Rate Limit API
    // (Jikan membatasi request per detik)
    setTimeout(() => {
        loadContinue();
    }, 1000);
});
