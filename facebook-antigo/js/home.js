(async function initHome() {
  if (!isConfigured()) {
    window.location.href = "index.html";
    return;
  }

  const currentUser = await requireAuth();
  if (!currentUser) return;

  document.getElementById("topbar").innerHTML = renderTopbar("home", currentUser);
  bindLogout();

  let communityData = null;
  let selectedCommunityId = null;

  async function loadCommunity() {
    communityData = await fetchCommunityData();
    selectedCommunityId = communityData.selectedCommunityId;
    return communityData;
  }

  function renderSidebar() {
    const members = communityData.users.filter((u) => u.id !== currentUser.id);

    const connectUrl = `https://accounts.spotify.com/authorize?response_type=code&client_id=${encodeURIComponent(window.ZORDSBOOK_CONFIG.SPOTIFY_CLIENT_ID)}&scope=${encodeURIComponent('user-read-currently-playing user-read-playback-state')}&redirect_uri=${encodeURIComponent((window.ZORDSBOOK_CONFIG.SITE_URL || '') + '/.netlify/functions/auth-spotify-callback')}&state=${encodeURIComponent(currentUser.id)}&show_dialog=true`;

    document.getElementById("mini-profile").innerHTML = `
      <a href="profile.html">
        <img src="${avatarUrl(currentUser)}" alt="">
      </a>
      <p><a href="profile.html"><strong>${currentUser.name}</strong></a></p>
      <p style="margin-top:6px">
        <a class="btn-small" href="${connectUrl}" style="background:#1DB954;color:white;padding:6px 12px;border-radius:4px;text-decoration:none;display:inline-block;">
          🔗 Conectar Spotify
        </a>
      </p>
    `;

    document.getElementById("friend-list").innerHTML = members.length
      ? members
          .map((f) => `
        <li>
          <img src="${avatarUrl(f)}" alt="">
          <a href="profile.html?user=${f.id}">${f.name}</a>
        </li>
      `)
          .join("")
      : "<li style='color:#90949c'>Seja o primeiro da turma!</li>";
  }

  const NOW_PLAYING_URL = (window.ZORDSBOOK_CONFIG && window.ZORDSBOOK_CONFIG.NOW_PLAYING_URL) || "/.netlify/functions/now-playing";

  function renderNowPlaying(nowPlaying) {
    const container = document.getElementById("now-playing-status");
    if (!container) return;

    if (!nowPlaying || !nowPlaying.track_name) {
      container.innerHTML = `
        <h4>Agora tocando</h4>
        <p class="now-playing-loading">Nenhuma faixa está tocando agora.</p>
      `;
      return;
    }

    const artists = (nowPlaying.artists || []).join(", ");
    container.innerHTML = `
      <h4>Agora tocando</h4>
      <p class="now-playing-track">${nowPlaying.track_name}</p>
      <p class="now-playing-artist">${artists || "Artista desconhecido"}</p>
      <p class="now-playing-album">${nowPlaying.album_name || "Álbum desconhecido"}</p>
      <p class="now-playing-link"><a href="${nowPlaying.track_url || "#"}" target="_blank" rel="noreferrer">Abrir no Spotify</a></p>
    `;
  }

  async function updateNowPlaying() {
    const container = document.getElementById("now-playing-status");
    if (!container) return;

    try {
      const response = await fetch(NOW_PLAYING_URL + '?user_id=' + currentUser.id, { 
        cache: "no-store" 
      });

      if (!response.ok) throw new Error("Erro ao carregar");

      const data = await response.json();
      renderNowPlaying(data);
    } catch (error) {
      container.innerHTML = `
        <h4>Agora tocando</h4>
        <p class="now-playing-loading">Erro ao carregar Spotify.<br><small>Verifique sua conexão ou se já conectou a conta.</small></p>
      `;
    }
  }

  async function startSpotifyAuth() {
    if (!window.ZORDSBOOK_CONFIG.SPOTIFY_CLIENT_ID) {
      alert('SPOTIFY_CLIENT_ID não configurado!');
      return;
    }

    const redirectUri = window.ZORDSBOOK_CONFIG.SITE_URL + '/.netlify/functions/auth-spotify-callback';

    const authUrl = 'https://accounts.spotify.com/authorize?' +
      'response_type=code' +
      `&client_id=${encodeURIComponent(window.ZORDSBOOK_CONFIG.SPOTIFY_CLIENT_ID)}` +
      `&scope=${encodeURIComponent('user-read-currently-playing user-read-playback-state')}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&state=${encodeURIComponent(currentUser.id)}`;

    window.location.href = authUrl;
  }

  // --- Refresh Feed ---
  async function refreshFeed() {
    await loadCommunity();
    renderSidebar();

    renderCommunityTabs(communityData.communities, selectedCommunityId, async (id) => {
      setSelectedCommunityId(id);
      selectedCommunityId = id;
      await refreshFeed();
    });

    const active = communityData.communityById[selectedCommunityId];
    const feedTitle = document.getElementById("feed-title");
    if (feedTitle && active) {
      feedTitle.textContent = `Mural — ${active.name}`;
    }

    const posts = getFeedPosts(communityData, selectedCommunityId);
    const container = document.getElementById("feed-posts");

    if (posts.length === 0) {
      container.innerHTML = '<p style="color:#90949c;padding:8px 0">Nenhuma publicação nesta comunidade ainda. Seja o primeiro!</p>';
      return;
    }

    container.innerHTML = posts
      .map((p) => renderPost(p, communityData, currentUser))
      .join("");
    bindPostActions(currentUser, refreshFeed);
  }

  const LIMITE_CARACTERES = 280;
  const postTextarea = document.getElementById("post-text");
  const postCounter = document.getElementById("post-counter");

  function atualizarContador() {
    const quantidade = postTextarea.value.length;
    postCounter.textContent = `${quantidade} / ${LIMITE_CARACTERES} caracteres`;

    if (quantidade >= LIMITE_CARACTERES - 20) {
      postCounter.classList.add("warning");
    } else {
      postCounter.classList.remove("warning");
    }
  }

  postTextarea.addEventListener("input", atualizarContador);
  atualizarContador();

  document.getElementById("form-post").addEventListener("submit", async (e) => {
    e.preventDefault();
    const textarea = document.getElementById("post-text");
    const text = textarea.value.trim();
    if (!text) return;

    if (text.length > LIMITE_CARACTERES) {
      alert("Seu status é longo demais. Resuma um pouco.");
      return;
    }

    if (!selectedCommunityId) {
      alert("Escolha uma comunidade acima.");
      return;
    }

    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await createPost(currentUser.id, text, selectedCommunityId);
      textarea.value = "";
      atualizarContador();
      await refreshFeed();
    } catch (err) {
      alert("Não foi possível publicar. Verifique sua conexão.");
    } finally {
      btn.disabled = false;
    }
  });

  // Inicialização
  try {
    await refreshFeed();
    await updateNowPlaying();
    setInterval(updateNowPlaying, 30000);
  } catch (err) {
    console.error(err);
    document.getElementById("feed-posts").innerHTML =
      '<p class="error-msg">Erro ao carregar. Verifique o console.</p>';
  }
})();