// Top1Game Portal Logic — Tải động danh mục game từ games.json

let portalData = { games: [] };
let activeGenre = 'Tất Cả';
let searchTerm = '';

// Khi test local (localhost/127.0.0.1), tự động trỏ nút chơi nếu có local server song song hoặc giữ link production
function resolvePlayUrl(game) {
  if (game.status !== 'live') return '#';
  // Cho phép test local dễ dàng bằng query ?localPort=4173 nếu muốn, mặc định dùng URL GitHub Pages
  const params = new URLSearchParams(window.location.search);
  const localPort = params.get('gamePort');
  if (localPort && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    return `http://${location.hostname}:${localPort}/`;
  }
  return game.url;
}

async function initPortal() {
  try {
    const res = await fetch('./games.json');
    portalData = await res.json();
  } catch (err) {
    console.error('Không tải được games.json:', err);
    return;
  }

  renderFeatured();
  renderGenreFilters();
  renderGrid();

  document.getElementById('search-input')?.addEventListener('input', (e) => {
    searchTerm = e.target.value.trim().toLowerCase();
    renderGrid();
  });

  document.getElementById('modal-close')?.addEventListener('click', () => {
    document.getElementById('detail-modal').classList.add('hidden');
  });

  document.getElementById('detail-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'detail-modal') {
      e.target.classList.add('hidden');
    }
  });
}

function renderFeatured() {
  const featured = portalData.games.find((g) => g.featured) || portalData.games[0];
  if (!featured) return;

  document.getElementById('hero-title').textContent = featured.title;
  document.getElementById('hero-desc').textContent = featured.description;
  document.getElementById('hero-cover').src = featured.cover;
  document.getElementById('hero-play-btn').href = resolvePlayUrl(featured);
  document.getElementById('hero-detail-btn').onclick = () => openModal(featured);
}

function renderGenreFilters() {
  const host = document.getElementById('genre-filters');
  const genres = new Set(['Tất Cả']);
  portalData.games.forEach((g) => (g.genres || []).forEach((t) => genres.add(t)));

  host.innerHTML = '';
  genres.forEach((genre) => {
    const btn = document.createElement('button');
    btn.className = `filter-pill ${genre === activeGenre ? 'active' : ''}`;
    btn.textContent = genre;
    btn.addEventListener('click', () => {
      activeGenre = genre;
      renderGenreFilters();
      renderGrid();
    });
    host.appendChild(btn);
  });
}

function renderGrid() {
  const grid = document.getElementById('games-grid');
  const list = portalData.games.filter((g) => {
    const matchGenre = activeGenre === 'Tất Cả' || (g.genres || []).includes(activeGenre);
    const q = searchTerm;
    const matchQuery =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.subtitle.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q);
    return matchGenre && matchQuery;
  });

  if (list.length === 0) {
    grid.innerHTML = `<div class="muted">Không tìm thấy tựa game phù hợp với "${searchTerm}".</div>`;
    return;
  }

  grid.innerHTML = list
    .map((g) => {
      const isLive = g.status === 'live';
      const playUrl = resolvePlayUrl(g);
      return `
      <article class="game-card ${isLive ? '' : 'coming-soon'}">
        <img src="${g.cover}" alt="${g.title}" class="card-cover" />
        <div class="card-body">
          <div class="card-tags">
            <span class="status-chip ${isLive ? 'status-live' : 'status-soon'}">
              ${isLive ? '● Đang Hoạt Động' : '◷ Sắp Ra Mắt'}
            </span>
            ${(g.genres || []).map((t) => `<span class="tag-chip">${t}</span>`).join('')}
          </div>
          <div>
            <h3>${g.title}</h3>
            <div class="card-sub">${g.subtitle}</div>
          </div>
          <p class="card-desc">${g.description}</p>
          <div class="card-actions">
            ${
              isLive
                ? `<a href="${playUrl}" class="btn-primary">▶ Chơi Ngay</a>
                   <button class="btn-secondary" data-detail="${g.id}">Chi Tiết</button>`
                : `<button class="btn-secondary" disabled>Đang Phát Triển</button>`
            }
          </div>
        </div>
      </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = portalData.games.find((x) => x.id === btn.dataset.detail);
      if (g) openModal(g);
    });
  });
}

function openModal(game) {
  document.getElementById('modal-title').textContent = game.title;
  document.getElementById('modal-cover').src = game.cover;
  document.getElementById('modal-desc').textContent = game.description;
  document.getElementById('modal-play').href = resolvePlayUrl(game);
  document.getElementById('modal-repo').href = game.repo;
  document.getElementById('modal-specs').innerHTML = `
    <div><b>Công nghệ:</b> ${(game.tech || []).join(', ')}</div>
    <div><b>Số người chơi:</b> ${game.players}</div>
    <div><b>Nội dung:</b> ${game.chapters}</div>
    <div><b>Điều khiển PC:</b> WASD, Chuột, Space, 1-3, Q/E/R, H</div>
  `;
  document.getElementById('detail-modal').classList.remove('hidden');
}

// Chặn zoom trên Safari iPhone
['gesturestart', 'gesturechange', 'gestureend'].forEach((evt) => {
  document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
});

initPortal();
