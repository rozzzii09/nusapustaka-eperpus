/* ==========================================================
   roziE-perpus Frontend Logic (Vanilla JS + Fetch)
   ========================================================== */
(function () {
  'use strict';

  const API_BASE = 'api';
  const THEMES = ['indigo', 'emerald', 'amber', 'rose', 'cyan', 'violet'];

  const state = {
    user: null,
    today: '',
    dendaPerHari: 1000,
    categories: [],
    stats: {},
    buku: [],
    anggota: [],
    peminjaman: [],
    activeTab: 'katalog',
    viewMode: 'grid',
    filters: {
      bookQuery: '',
      bookCategory: 'all',
      bookAvail: 'all',
      bookSort: 'terbaru',
      loanQuery: '',
      loanStatus: 'all',
      memberQuery: '',
      memberStatus: 'all',
    },
    pendingDelete: null,
    activeReturnLoan: null,
    previewObjectUrl: null,
    editingCoverUrl: '',
    reader: {
      book: null,
      data: null,
      pdf: null,
      mode: 'text',
      chapterIndex: 0,
      prefs: loadReaderPrefs(),
      progress: loadReadingProgress(),
    },
  };

  function loadReaderPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem('eperpus_reader_prefs') || '{}');
      return {
        theme: ['light', 'sepia', 'dark'].includes(saved.theme) ? saved.theme : 'light',
        fontSize: Math.min(24, Math.max(15, Number(saved.fontSize || 18))),
        fontFamily: saved.fontFamily === 'sans' ? 'sans' : 'serif',
      };
    } catch {
      return { theme: 'light', fontSize: 18, fontFamily: 'serif' };
    }
  }

  function saveReaderPrefs() {
    try {
      localStorage.setItem('eperpus_reader_prefs', JSON.stringify(state.reader.prefs));
    } catch {}
  }

  function loadReadingProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem('eperpus_reading_progress') || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  }

  function saveBookProgress(bookId, chapterIndex) {
    state.reader.progress[String(bookId)] = chapterIndex;
    try {
      localStorage.setItem('eperpus_reading_progress', JSON.stringify(state.reader.progress));
    } catch {}
  }

  /* -------------------- Helpers -------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRupiah(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
  }

  function formatDateID(isoDate) {
    if (!isoDate) return '-';
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return isoDate;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${String(d).padStart(2, '0')} ${months[m - 1] || m} ${y}`;
  }

  function daysDiff(startIso, endIso) {
    if (!startIso || !endIso) return 0;
    const d1 = new Date(startIso + 'T00:00:00');
    const d2 = new Date(endIso + 'T00:00:00');
    return Math.floor((d2 - d1) / 86400000);
  }

  function addDays(isoDate, days) {
    const dt = new Date((isoDate || state.today || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    dt.setDate(dt.getDate() + days);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getInitials(name) {
    return String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
  }

  function avatarGradient(name) {
    const palettes = [
      '#1d4e4f',
      '#243b61',
      '#752438',
      '#9a5425',
      '#52355e',
      '#1d5244',
    ];
    let sum = 0;
    const s = String(name || '');
    for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i);
    return palettes[sum % palettes.length];
  }

  function hydrateStaticIcons() {
    $$('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      const size = Number(el.getAttribute('data-size') || 18);
      el.innerHTML = window.icon(name, size);
    });
  }

  function showToast(message, type = 'success') {
    const container = $('#toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const iconName = type === 'error' ? 'alertTriangle' : type === 'info' ? 'sparkles' : 'checkCircle';
    el.innerHTML = `<span class="toast-icon">${window.icon(iconName, 18)}</span><span>${esc(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      el.style.transition = '0.22s ease';
      setTimeout(() => el.remove(), 240);
    }, 3400);
  }

  /* -------------------- Theme -------------------- */
  function syncThemeIcon() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    $('#themeIconWrap').innerHTML = window.icon(isDark ? 'sun' : 'moon', 18);
  }

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('eperpus_theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('eperpus_theme', 'dark');
    }
    syncThemeIcon();
  }

  /* -------------------- API Wrapper -------------------- */
  async function apiRequest(endpoint, options = {}) {
    const res = await fetch(`${API_BASE}${endpoint}`, options);
    let payload;
    try {
      payload = await res.json();
    } catch {
      throw new Error('Respons server tidak valid. Pastikan server Node.js & MySQL Laragon aktif.');
    }
    if (!res.ok || !payload.success) {
      throw new Error(payload?.message || 'Permintaan gagal diproses.');
    }
    return payload;
  }

  function isAdmin() {
    return state.user?.role === 'admin';
  }

  function applyRoleVisibility() {
    const admin = isAdmin();
    const user = state.user;

    $$('[data-role="admin"]').forEach((el) => {
      el.style.display = admin ? '' : 'none';
    });

    const mobileNav = $('.mobile-nav');
    if (mobileNav) {
      mobileNav.classList.toggle('cols-3', !admin);
    }

    if (user) {
      $('#btnOpenLogin').style.display = 'none';
      $('#userMenu').style.display = 'inline-flex';
      $('#userAvatar').textContent = getInitials(user.nama);
      $('#userName').textContent = user.nama;
      const tag = $('#userRoleTag');
      tag.textContent = admin ? 'Admin' : 'Anggota';
      tag.className = `role-tag ${admin ? 'role-admin' : 'role-anggota'}`;
    } else {
      $('#btnOpenLogin').style.display = 'inline-flex';
      $('#userMenu').style.display = 'none';
    }

    const loanLabel = admin ? 'Peminjaman' : 'Pinjaman Saya';
    $('#navLoanLabel').textContent = loanLabel;
    $('#mobileLoanLabel').textContent = admin ? 'Pinjam' : 'Saya';
    $('#loanSectionTitle').textContent = admin ? 'Sirkulasi Peminjaman' : 'Pinjaman Saya';
    $('#statDipinjamLabel').textContent = user && !admin ? 'Pinjaman Saya' : 'Sedang Dipinjam';

    if (!admin && state.activeTab === 'anggota') {
      switchTab('katalog');
    }
    if (!user && state.activeTab === 'peminjaman') {
      switchTab('katalog');
    }
  }

  function openAuthModal(tab = 'login') {
    switchAuthTab(tab);
    openModal('modalAuth');
    setTimeout(() => {
      if (tab === 'register') $('#regNama').focus();
      else $('#loginEmail').focus();
    }, 80);
  }

  function switchAuthTab(tab) {
    const isLogin = tab === 'login';
    $('#modalAuthTitle').textContent = isLogin ? 'Masuk ke roziE-perpus' : 'Daftar Akun Anggota';
    $$('.auth-tab').forEach((b) => b.classList.toggle('active', b.dataset.authTab === tab));
    $('#formLogin').classList.toggle('active', isLogin);
    $('#formRegister').classList.toggle('active', !isLogin);
  }

  async function loadBootstrap(showNotice = false) {
    try {
      const payload = await apiRequest('/bootstrap');
      const d = payload.data;
      state.user = d.user || null;
      state.today = d.today || new Date().toISOString().slice(0, 10);
      state.dendaPerHari = Number(d.denda_per_hari || 1000);
      state.stats = d.stats || {};
      state.buku = Array.isArray(d.buku) ? d.buku : [];
      state.anggota = Array.isArray(d.anggota) ? d.anggota : [];
      state.peminjaman = Array.isArray(d.peminjaman) ? d.peminjaman : [];

      // Gabungkan kategori default + kategori unik yang ada di DB
      const catSet = new Set(d.kategori_default || []);
      state.buku.forEach((b) => { if (b.kategori) catSet.add(b.kategori); });
      state.categories = Array.from(catSet);

      applyRoleVisibility();
      renderAll();
      if (showNotice) showToast('Data berhasil disinkronkan.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
      $('#booksContainer').innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${window.icon('alertTriangle', 26)}</div>
          <h3>Gagal terhubung ke server</h3>
          <p>${esc(err.message)}</p>
          <button type="button" class="btn btn-primary" onclick="location.reload()">Coba Lagi</button>
        </div>
      `;
    }
  }

  /* -------------------- Cover Renderer -------------------- */
  function formatFileSize(bytes) {
    const n = Number(bytes || 0);
    if (n <= 0) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function updatePdfChip(name = '', size = 0) {
    const chip = $('#bookPdfChip');
    if (name) {
      chip.style.display = 'flex';
      $('#bookPdfChipName').textContent = size > 0 ? `${name} (${formatFileSize(size)})` : name;
    } else {
      chip.style.display = 'none';
      $('#bookPdfChipName').textContent = '';
    }
  }

  function renderCoverHtml(book, sizeClass = '') {
    const theme = THEMES.includes(book.warna_sampul) ? book.warna_sampul : 'indigo';
    const isTiny = sizeClass === 'size-xs';
    const imgHtml = book.sampul_url
      ? `<img src="${esc(book.sampul_url)}" alt="${esc(book.judul)}" class="cover-img" loading="lazy" onerror="this.remove()">`
      : '';
    const textHtml = isTiny
      ? ''
      : `
        <span class="cover-cat">${esc(book.kategori)}</span>
        <span class="cover-title">${esc(book.judul)}</span>
        <span class="cover-author">${esc(book.penulis)}</span>
      `;
    return `<div class="book-cover-3d theme-${theme} ${sizeClass}">${imgHtml}${textHtml}</div>`;
  }

  /* -------------------- Rendering -------------------- */
  function renderAll() {
    renderStats();
    renderFeaturedShelf();
    renderCategoryPills();
    renderCategorySelect();
    renderBooks();
    renderLoans();
    renderMembers();
  }

  function renderFeaturedShelf() {
    const shelf = $('#heroFeaturedShelf');
    if (!shelf) return;
    const available = state.buku.filter((b) => b.stok_tersedia > 0);
    const pool = available.length >= 3 ? available : state.buku;
    const picked = [];
    const seenCat = new Set();
    for (const book of pool) {
      if (picked.length >= 3) break;
      if (!seenCat.has(book.kategori)) {
        picked.push(book);
        seenCat.add(book.kategori);
      }
    }
    for (const book of pool) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.id === book.id)) picked.push(book);
    }

    if (picked.length === 0) {
      shelf.innerHTML = '';
      return;
    }

    shelf.innerHTML = picked.map((b) => `
      <button type="button" class="shelf-item" data-action="detail-book" data-id="${b.id}" title="${esc(b.judul)}">
        ${renderCoverHtml(b, 'size-sm')}
        <span class="shelf-item-title">${esc(b.judul)}</span>
        <span class="shelf-item-author">${esc(b.penulis)}</span>
      </button>
    `).join('');
  }

  function renderStats() {
    const s = state.stats;
    $('#statTotalJudul').textContent = s.total_judul ?? 0;
    $('#statTotalEksemplar').textContent = `${s.total_eksemplar ?? 0} total eksemplar`;
    $('#statStokTersedia').textContent = s.stok_tersedia ?? 0;

    const totalEx = Number(s.total_eksemplar || 0);
    const availPct = totalEx > 0 ? Math.min(100, Math.round((Number(s.stok_tersedia || 0) / totalEx) * 100)) : 0;
    $('#statAvailBar').style.width = `${availPct}%`;

    $('#statDipinjam').textContent = s.dipinjam_aktif ?? 0;
    const lateCount = Number(s.terlambat_aktif || 0);
    if (lateCount > 0) {
      $('#statTerlambatFoot').innerHTML = `<span class="badge badge-rose badge-pulse">${lateCount} terlambat</span>`;
    } else {
      $('#statTerlambatFoot').innerHTML = `<span style="color: var(--emerald); font-weight: 600;">Semua tepat waktu</span>`;
    }

    $('#statAnggotaAktif').textContent = s.anggota_aktif ?? 0;
    $('#statTotalDenda').textContent = `Total denda: ${formatRupiah(s.total_denda || 0)}`;

    // Badges on nav
    $('#badgeKatalog').textContent = s.total_judul ?? 0;
    const loanBadge = $('#badgePeminjaman');
    loanBadge.textContent = s.dipinjam_aktif ?? 0;
    loanBadge.classList.toggle('danger', lateCount > 0);
    $('#badgeAnggota').textContent = s.total_anggota ?? 0;

    const mobBadge = $('#mobileLoanBadge');
    if (Number(s.dipinjam_aktif || 0) > 0) {
      mobBadge.style.display = 'grid';
      mobBadge.textContent = s.dipinjam_aktif;
    } else {
      mobBadge.style.display = 'none';
    }

    // Hero highlight
    $('#heroHighlightTitle').textContent = `${s.total_judul ?? 0} judul`;
    $('#heroHighlightSub').textContent = lateCount > 0
      ? `${lateCount} peminjaman melewati jatuh tempo.`
      : `${s.stok_tersedia ?? 0} eksemplar siap dipinjam.`;
  }

  function renderCategoryPills() {
    const container = $('#categoryPills');
    const counts = {};
    state.buku.forEach((b) => {
      if (b.kategori) counts[b.kategori] = (counts[b.kategori] || 0) + 1;
    });
    const items = ['all', ...state.categories];
    container.innerHTML = items.map((cat) => {
      const active = state.filters.bookCategory === cat ? 'active' : '';
      const label = cat === 'all' ? 'Semua' : cat;
      const count = cat === 'all' ? state.buku.length : (counts[cat] || 0);
      return `<button type="button" class="filter-pill ${active}" data-cat="${esc(cat)}"><span>${esc(label)}</span><span class="pill-count">${count}</span></button>`;
    }).join('');
  }

  function renderCategorySelect() {
    const select = $('#bookKategori');
    const current = select.value;
    select.innerHTML = [
      ...state.categories.map((cat) => `<option value="${esc(cat)}">${esc(cat)}</option>`),
      `<option value="__custom__">+ Tambah Kategori Baru...</option>`,
    ].join('');
    if (current && (state.categories.includes(current) || current === '__custom__')) {
      select.value = current;
    }
  }

  function syncCustomCategoryField(shouldFocus = false) {
    const isCustom = $('#bookKategori').value === '__custom__';
    const wrap = $('#bookKategoriCustomWrap');
    const input = $('#bookKategoriCustom');
    if (!wrap || !input) return;
    wrap.style.display = isCustom ? 'block' : 'none';
    input.required = isCustom;
    if (isCustom) {
      if (shouldFocus) setTimeout(() => input.focus(), 40);
    } else {
      input.value = '';
    }
  }

  function getFilteredBooks() {
    const q = state.filters.bookQuery.trim().toLowerCase();
    const cat = state.filters.bookCategory;
    const avail = state.filters.bookAvail;

    const list = state.buku.filter((b) => {
      if (cat !== 'all' && b.kategori !== cat) return false;
      if (avail === 'tersedia' && b.stok_tersedia <= 0) return false;
      if (avail === 'habis' && b.stok_tersedia > 0) return false;
      if (q) {
        const hay = `${b.judul} ${b.penulis} ${b.penerbit} ${b.kode_buku} ${b.isbn} ${b.kategori} ${b.lokasi_rak}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (state.filters.bookSort) {
      case 'judul':
        list.sort((a, b) => a.judul.localeCompare(b.judul, 'id'));
        break;
      case 'tahun':
        list.sort((a, b) => b.tahun_terbit - a.tahun_terbit || b.id - a.id);
        break;
      case 'stok':
        list.sort((a, b) => b.stok_tersedia - a.stok_tersedia || b.id - a.id);
        break;
      default:
        list.sort((a, b) => b.id - a.id);
    }

    return list;
  }

  function renderBooks() {
    const list = getFilteredBooks();
    $('#bookResultInfo').textContent = `Menampilkan ${list.length} dari ${state.buku.length} judul buku`;
    const container = $('#booksContainer');

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${window.icon('bookOpen', 26)}</div>
          <h3>Buku tidak ditemukan</h3>
          <p>Tidak ada koleksi yang cocok dengan filter pencarian saat ini. Ubah kata kunci atau tambah buku baru.</p>
          <button type="button" class="btn btn-secondary" id="btnResetBookFilter">Reset Filter</button>
        </div>
      `;
      $('#btnResetBookFilter')?.addEventListener('click', () => {
        state.filters.bookQuery = '';
        state.filters.bookCategory = 'all';
        state.filters.bookAvail = 'all';
        $('#bookSearch').value = '';
        $('#heroSearch').value = '';
        $('#bookAvailFilter').value = 'all';
        renderCategoryPills();
        renderBooks();
      });
      return;
    }

    if (state.viewMode === 'table') {
      const admin = isAdmin();
      container.innerHTML = `
        <div class="table-card">
          <table class="responsive-table">
            <thead>
              <tr>
                <th>Buku</th>
                <th>Kode &amp; Rak</th>
                <th>Kategori</th>
                <th>Tahun</th>
                <th>Stok</th>
                <th style="text-align: right;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((b) => `
                <tr>
                  <td class="cell-primary" data-label="Buku">
                    <div class="cell-book">
                      ${renderCoverHtml(b, 'size-xs')}
                      <div>
                        <div class="cell-title" style="cursor:pointer;" data-action="detail-book" data-id="${b.id}">${esc(b.judul)}</div>
                        <div class="cell-sub">${esc(b.penulis)}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Kode &amp; Rak">
                    <span class="mono-code">${esc(b.kode_buku)}</span>
                    <div class="cell-sub">${esc(b.lokasi_rak)}</div>
                  </td>
                  <td data-label="Kategori"><span class="badge badge-indigo">${esc(b.kategori)}</span></td>
                  <td data-label="Tahun">${b.tahun_terbit}</td>
                  <td data-label="Stok">
                    ${b.stok_tersedia > 0
                      ? `<span class="badge badge-emerald">${b.stok_tersedia}/${b.stok_total} Tersedia</span>`
                      : `<span class="badge badge-rose">Habis (0/${b.stok_total})</span>`}
                  </td>
                  <td data-label="Aksi">
                    <div class="cell-actions">
                      <button type="button" class="btn btn-primary btn-sm" data-action="read-book" data-id="${b.id}">${window.icon('bookOpen', 14)} Baca</button>
                      <button type="button" class="btn btn-soft btn-sm" data-action="borrow-book" data-id="${b.id}" ${b.stok_tersedia <= 0 ? 'disabled' : ''}>Pinjam</button>
                      <button type="button" class="btn btn-secondary btn-icon-sm" data-action="detail-book" data-id="${b.id}" title="Detail">${window.icon('eye', 15)}</button>
                      ${admin ? `
                        <button type="button" class="btn btn-secondary btn-icon-sm" data-action="edit-book" data-id="${b.id}" title="Edit">${window.icon('edit', 15)}</button>
                        <button type="button" class="btn btn-danger-soft btn-icon-sm" data-action="delete-book" data-id="${b.id}" title="Hapus">${window.icon('trash', 15)}</button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    const admin = isAdmin();
    container.innerHTML = `
      <div class="book-grid">
        ${list.map((b) => {
          const badgeHtml = b.stok_tersedia > 0
            ? `<span class="badge badge-emerald">${b.stok_tersedia}/${b.stok_total} Tersedia</span>`
            : `<span class="badge badge-rose">Habis</span>`;
          const savedIdx = state.reader.progress[String(b.id)];
          const hasProgress = typeof savedIdx === 'number' && savedIdx >= 0;
          const progressChip = hasProgress
            ? `<span class="book-stage-progress">Bab ${savedIdx + 1}</span>`
            : '';
          const pdfChip = b.has_pdf ? `<span class="book-stage-pdf">PDF</span>` : '';
          return `
            <article class="book-card">
              <div class="book-stage" data-action="detail-book" data-id="${b.id}">
                <span class="book-stage-code">${esc(b.kode_buku)}</span>
                <div class="book-stage-badge">${badgeHtml}</div>
                ${progressChip}
                ${pdfChip}
                ${renderCoverHtml(b)}
              </div>
              <div class="book-body">
                <div class="book-category">${esc(b.kategori)}</div>
                <h3 class="book-title" data-action="detail-book" data-id="${b.id}">${esc(b.judul)}</h3>
                <p class="book-author">${esc(b.penulis)}</p>
                <div class="book-meta">
                  <span class="meta-chip">${window.icon('calendar', 12)} ${b.tahun_terbit}</span>
                  <span class="meta-chip">${window.icon('mapPin', 12)} ${esc(b.lokasi_rak)}</span>
                </div>
              </div>
              <div class="book-footer">
                <button type="button" class="btn btn-primary btn-sm btn-read" data-action="read-book" data-id="${b.id}">
                  ${window.icon('bookOpen', 14)}
                  ${hasProgress ? 'Lanjut' : 'Baca'}
                </button>
                <button type="button" class="btn btn-soft btn-sm btn-borrow" data-action="borrow-book" data-id="${b.id}" ${b.stok_tersedia <= 0 ? 'disabled' : ''}>
                  ${window.icon('bookmark', 14)}
                  ${b.stok_tersedia > 0 ? 'Pinjam' : 'Habis'}
                </button>
                ${admin ? `
                  <button type="button" class="btn btn-secondary btn-icon-sm" data-action="edit-book" data-id="${b.id}" title="Edit Buku">${window.icon('edit', 15)}</button>
                  <button type="button" class="btn btn-danger-soft btn-icon-sm" data-action="delete-book" data-id="${b.id}" title="Hapus Buku">${window.icon('trash', 15)}</button>
                ` : `
                  <button type="button" class="btn btn-secondary btn-icon-sm" data-action="detail-book" data-id="${b.id}" title="Lihat Detail">${window.icon('eye', 15)}</button>
                `}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderLoans() {
    const q = state.filters.loanQuery.trim().toLowerCase();
    const st = state.filters.loanStatus;

    const list = state.peminjaman.filter((p) => {
      if (st === 'dipinjam' && !(p.status === 'dipinjam' && p.hari_terlambat <= 0)) return false;
      if (st === 'terlambat' && !(p.status === 'dipinjam' && p.hari_terlambat > 0)) return false;
      if (st === 'dikembalikan' && p.status !== 'dikembalikan') return false;
      if (q) {
        const hay = `${p.kode_pinjam} ${p.buku_judul} ${p.buku_kode} ${p.anggota_nama} ${p.anggota_kode} ${p.catatan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    $('#loanResultInfo').textContent = `Menampilkan ${list.length} dari ${state.peminjaman.length} transaksi peminjaman`;
    const container = $('#loansContainer');

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${window.icon('arrowLeftRight', 26)}</div>
          <h3>Tidak ada data peminjaman</h3>
          <p>Belum ada transaksi yang sesuai filter. Klik tombol di bawah untuk mencatat peminjaman baru.</p>
          <button type="button" class="btn btn-primary" id="btnEmptyAddLoan">${window.icon('plus', 16)} Catat Peminjaman</button>
        </div>
      `;
      $('#btnEmptyAddLoan')?.addEventListener('click', () => openLoanModal());
      return;
    }

    const admin = isAdmin();
    container.innerHTML = `
      <div class="table-card">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Buku &amp; Transaksi</th>
              <th>Peminjam</th>
              <th>Jadwal</th>
              <th>Status</th>
              <th>Denda</th>
              <th style="text-align: right;">${admin ? 'Aksi' : 'Keterangan'}</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((p) => {
              let statusBadge = '';
              if (p.status === 'dikembalikan') {
                statusBadge = `<span class="badge badge-emerald">Dikembalikan</span>`;
              } else if (p.hari_terlambat > 0) {
                statusBadge = `<span class="badge badge-rose badge-pulse">Terlambat ${p.hari_terlambat} Hari</span>`;
              } else {
                statusBadge = `<span class="badge badge-amber">Dipinjam</span>`;
              }

              const fineVal = p.status === 'dipinjam' ? p.estimasi_denda : p.denda;
              const fineHtml = fineVal > 0
                ? `<div><span class="fine-text">${formatRupiah(fineVal)}</span>${p.status === 'dipinjam' ? '<div class="cell-sub">estimasi</div>' : ''}</div>`
                : `<span class="cell-sub nowrap">Rp 0</span>`;

              const returnInfo = p.status === 'dikembalikan'
                ? `<div class="cell-sub nowrap" style="color: var(--emerald);">Kembali: ${formatDateID(p.tanggal_kembali)}</div>`
                : `<div class="cell-sub nowrap">Tempo: ${formatDateID(p.tanggal_jatuh_tempo)}</div>`;

              const actionHtml = admin
                ? `
                  <div class="cell-actions">
                    ${p.status === 'dipinjam'
                      ? `<button type="button" class="btn btn-success btn-sm" data-action="return-loan" data-id="${p.id}">${window.icon('checkCircle', 14)} Kembalikan</button>`
                      : ''}
                    <button type="button" class="btn btn-secondary btn-icon-sm" data-action="edit-loan" data-id="${p.id}" title="Edit Transaksi">${window.icon('edit', 15)}</button>
                    <button type="button" class="btn btn-danger-soft btn-icon-sm" data-action="delete-loan" data-id="${p.id}" title="Hapus Transaksi">${window.icon('trash', 15)}</button>
                  </div>
                `
                : `<span class="cell-sub">${p.status === 'dikembalikan' ? 'Selesai' : 'Kembalikan ke petugas'}</span>`;

              return `
                <tr>
                  <td class="cell-primary" data-label="Buku">
                    <div class="cell-book">
                      ${renderCoverHtml({ warna_sampul: p.buku_warna, sampul_url: p.buku_sampul, judul: p.buku_judul }, 'size-xs')}
                      <div>
                        <div class="cell-title">${esc(p.buku_judul)}</div>
                        <div class="cell-sub"><span class="mono-code">${esc(p.kode_pinjam)}</span></div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Peminjam">
                    <div>
                      <div class="cell-title">${esc(p.anggota_nama)}</div>
                      <div class="cell-sub">${esc(p.anggota_kode)} (${esc(p.anggota_instansi)})</div>
                    </div>
                  </td>
                  <td data-label="Jadwal">
                    <div>
                      <div class="nowrap" style="font-weight: 600;">Pinjam: ${formatDateID(p.tanggal_pinjam)}</div>
                      ${returnInfo}
                    </div>
                  </td>
                  <td data-label="Status">${statusBadge}</td>
                  <td data-label="Denda">${fineHtml}</td>
                  <td data-label="${admin ? 'Aksi' : 'Keterangan'}">${actionHtml}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMembers() {
    const q = state.filters.memberQuery.trim().toLowerCase();
    const st = state.filters.memberStatus;

    const list = state.anggota.filter((a) => {
      if (st !== 'all' && a.status !== st) return false;
      if (q) {
        const hay = `${a.nama} ${a.kode_anggota} ${a.email} ${a.telepon} ${a.instansi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    $('#memberResultInfo').textContent = `Menampilkan ${list.length} dari ${state.anggota.length} anggota terdaftar`;
    const container = $('#membersContainer');

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${window.icon('users', 26)}</div>
          <h3>Anggota tidak ditemukan</h3>
          <p>Tidak ada anggota yang cocok dengan pencarian Anda.</p>
          <button type="button" class="btn btn-primary" id="btnEmptyAddMember">${window.icon('plus', 16)} Tambah Anggota</button>
        </div>
      `;
      $('#btnEmptyAddMember')?.addEventListener('click', () => openMemberModal());
      return;
    }

    container.innerHTML = `
      <div class="table-card">
        <table class="responsive-table">
          <thead>
            <tr>
              <th>Anggota</th>
              <th>Kontak</th>
              <th>Program Studi / Instansi</th>
              <th>Pinjaman Aktif</th>
              <th>Status</th>
              <th style="text-align: right;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((a) => `
              <tr>
                <td class="cell-primary" data-label="Anggota">
                  <div class="cell-book">
                    <div class="avatar-circle" style="background: ${avatarGradient(a.nama)};">${esc(getInitials(a.nama))}</div>
                    <div>
                      <div class="cell-title">${esc(a.nama)}</div>
                      <div class="cell-sub"><span class="mono-code">${esc(a.kode_anggota)}</span></div>
                    </div>
                  </div>
                </td>
                <td data-label="Kontak">
                  <div>
                    <div style="font-weight: 600;">${esc(a.email)}</div>
                    <div class="cell-sub">${esc(a.telepon || '-')}</div>
                  </div>
                </td>
                <td data-label="Instansi">${esc(a.instansi)}</td>
                <td data-label="Pinjaman">
                  ${a.pinjaman_aktif > 0
                    ? `<span class="badge badge-indigo">${a.pinjaman_aktif} buku</span>`
                    : `<span class="badge badge-slate">0 buku</span>`}
                </td>
                <td data-label="Status">
                  ${a.status === 'aktif'
                    ? `<span class="badge badge-emerald">Aktif</span>`
                    : `<span class="badge badge-slate">Nonaktif</span>`}
                </td>
                <td data-label="Aksi">
                  <div class="cell-actions">
                    <button type="button" class="btn btn-secondary btn-icon-sm" data-action="edit-member" data-id="${a.id}" title="Edit Anggota">${window.icon('edit', 15)}</button>
                    <button type="button" class="btn btn-danger-soft btn-icon-sm" data-action="delete-member" data-id="${a.id}" title="Hapus Anggota">${window.icon('trash', 15)}</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  /* -------------------- Tabs -------------------- */
  function switchTab(tab) {
    state.activeTab = tab;
    $$('.nav-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
    $$('.mobile-nav-btn[data-tab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
    $$('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === `panel-${tab}`));

    // Sync hero search to active tab input
    const heroVal = $('#heroSearch').value;
    if (tab === 'katalog') $('#bookSearch').value = state.filters.bookQuery || heroVal;
    if (tab === 'peminjaman') $('#loanSearch').value = state.filters.loanQuery;
    if (tab === 'anggota') $('#memberSearch').value = state.filters.memberQuery;
  }

  /* -------------------- Modals -------------------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    $$('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
    document.body.style.overflow = '';
    const frame = $('#readerPdfFrame');
    if (frame && frame.getAttribute('src')) {
      frame.setAttribute('src', 'about:blank');
    }
    if (state.previewObjectUrl) {
      URL.revokeObjectURL(state.previewObjectUrl);
      state.previewObjectUrl = null;
    }
  }

  /* Book Form Modal */
  function updateCoverPreview(overrideImgUrl = null) {
    const box = $('#coverPreviewBox');
    const color = $('#bookColor').value || 'indigo';
    box.className = `book-cover-3d size-md theme-${color}`;

    const rawCat = $('#bookKategori').value;
    const cat = rawCat === '__custom__'
      ? ($('#bookKategoriCustom').value.trim() || 'Kategori Baru')
      : (rawCat || 'Kategori');
    const title = $('#bookJudul').value.trim() || 'Judul Buku';
    const author = $('#bookPenulis').value.trim() || 'Nama Penulis';

    const existingImg = box.querySelector('img.cover-img');
    if (existingImg) existingImg.remove();

    const removeFlag = $('#bookRemoveCover').value === '1';
    const urlInput = $('#bookSampulUrl').value.trim();
    const imgSrc = overrideImgUrl || (!removeFlag ? (urlInput || state.editingCoverUrl) : '');

    if (imgSrc) {
      const img = document.createElement('img');
      img.src = imgSrc;
      img.className = 'cover-img';
      img.alt = title;
      img.onerror = () => img.remove();
      box.prepend(img);
      $('#btnRemoveCover').style.display = 'inline-flex';
    } else {
      $('#btnRemoveCover').style.display = 'none';
    }

    $('#previewCat').textContent = cat;
    $('#previewTitle').textContent = title;
    $('#previewAuthor').textContent = author;

    $$('.swatch-btn').forEach((sw) => sw.classList.toggle('active', sw.dataset.color === color));
  }

  function openBookModal(book = null) {
    const form = $('#formBook');
    form.reset();
    $('#bookRemoveCover').value = '0';
    $('#bookRemovePdf').value = '0';
    $('#bookPdfFile').value = '';
    $('#bookKategoriCustom').value = '';
    updatePdfChip('');
    if (state.previewObjectUrl) {
      URL.revokeObjectURL(state.previewObjectUrl);
      state.previewObjectUrl = null;
    }

    if (book) {
      $('#modalBookTitle').textContent = 'Edit Data Buku';
      $('#btnSubmitBook').textContent = 'Simpan Perubahan';
      $('#bookId').value = book.id;
      $('#bookJudul').value = book.judul;
      $('#bookPenulis').value = book.penulis;
      $('#bookPenerbit').value = book.penerbit || '';
      $('#bookKategori').value = state.categories.includes(book.kategori) ? book.kategori : '__custom__';
      if (!state.categories.includes(book.kategori)) {
        $('#bookKategoriCustom').value = book.kategori || '';
      }
      syncCustomCategoryField(false);
      $('#bookTahun').value = book.tahun_terbit;
      $('#bookStok').value = book.stok_total;
      $('#bookRak').value = book.lokasi_rak || 'Rak A-01';
      $('#bookKode').value = book.kode_buku;
      $('#bookIsbn').value = book.isbn || '';
      state.editingCoverUrl = book.sampul_url || '';
      $('#bookSampulUrl').value = (book.sampul_url && /^https?:\/\//i.test(book.sampul_url)) ? book.sampul_url : '';
      $('#bookDeskripsi').value = book.deskripsi || '';
      $('#bookPdfUrl').value = book.pdf_url || '';
      if (book.pdf_file_name) {
        updatePdfChip(book.pdf_file_name, book.pdf_file_size || 0);
      }
      $('#bookKontenEbook').value = '';
      $('#bookColor').value = THEMES.includes(book.warna_sampul) ? book.warna_sampul : 'indigo';
      updateCoverPreview();
      if (book.has_custom_ebook) {
        $('.form-collapse')?.setAttribute('open', '');
        apiRequest(`/buku/${book.id}/read`)
          .then((res) => {
            if (Number($('#bookId').value) === book.id && typeof res.data?.raw_konten === 'string') {
              $('#bookKontenEbook').value = res.data.raw_konten;
            }
          })
          .catch(() => {});
      } else {
        $('.form-collapse')?.removeAttribute('open');
      }
    } else {
      $('#modalBookTitle').textContent = 'Tambah Buku Baru';
      $('#btnSubmitBook').textContent = 'Simpan Buku';
      $('#bookId').value = '';
      $('#bookTahun').value = new Date().getFullYear();
      $('#bookStok').value = 3;
      $('#bookRak').value = 'Rak A-01';
      $('#bookColor').value = 'indigo';
      state.editingCoverUrl = '';
      $('#bookSampulUrl').value = '';
      $('#bookPdfUrl').value = '';
      $('#bookKontenEbook').value = '';
      $('.form-collapse')?.removeAttribute('open');
      syncCustomCategoryField(false);
      updateCoverPreview();
    }

    openModal('modalBookForm');
    setTimeout(() => $('#bookJudul').focus(), 80);
  }

  /* Book Detail Modal */
  function openBookDetail(book) {
    const statusBadge = book.stok_tersedia > 0
      ? `<span class="badge badge-emerald">${book.stok_tersedia}/${book.stok_total} Tersedia</span>`
      : `<span class="badge badge-rose">Habis Dipinjam</span>`;

    $('#bookDetailBody').innerHTML = `
      <div class="detail-layout">
        <div class="detail-stage">${renderCoverHtml(book, 'size-lg')}</div>
        <div class="detail-info">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="badge badge-indigo">${esc(book.kategori)}</span>
            ${statusBadge}
          </div>
          <h2 class="detail-title">${esc(book.judul)}</h2>
          <div class="detail-author">oleh ${esc(book.penulis)}</div>
          <div class="detail-grid">
            <div class="detail-item">
              <div class="detail-item-label">Kode Buku</div>
              <div class="detail-item-val">${esc(book.kode_buku)}</div>
            </div>
            <div class="detail-item">
              <div class="detail-item-label">Lokasi Rak</div>
              <div class="detail-item-val">${esc(book.lokasi_rak)}</div>
            </div>
            <div class="detail-item">
              <div class="detail-item-label">Penerbit</div>
              <div class="detail-item-val">${esc(book.penerbit || '-')}</div>
            </div>
            <div class="detail-item">
              <div class="detail-item-label">Tahun Terbit</div>
              <div class="detail-item-val">${book.tahun_terbit}</div>
            </div>
            <div class="detail-item">
              <div class="detail-item-label">ISBN</div>
              <div class="detail-item-val">${esc(book.isbn || '-')}</div>
            </div>
            <div class="detail-item">
              <div class="detail-item-label">Sedang Dipinjam</div>
              <div class="detail-item-val">${book.sedang_dipinjam} eksemplar</div>
            </div>
          </div>
          <p class="detail-desc">${esc(book.deskripsi || 'Belum ada sinopsis untuk buku ini.')}</p>
        </div>
      </div>
    `;

    const admin = isAdmin();
    $('#bookDetailFooter').innerHTML = `
      ${admin ? `
        <button type="button" class="btn btn-danger-soft" id="detailDeleteBtn">${window.icon('trash', 15)} Hapus</button>
        <button type="button" class="btn btn-secondary" id="detailEditBtn">${window.icon('edit', 15)} Edit</button>
      ` : ''}
      <button type="button" class="btn btn-soft" id="detailBorrowBtn" ${book.stok_tersedia <= 0 ? 'disabled' : ''}>
        ${window.icon('bookmark', 15)} Pinjam Buku
      </button>
      <button type="button" class="btn btn-primary" id="detailReadBtn">
        ${window.icon('bookOpen', 15)} Baca E-Book
      </button>
    `;

    if (admin) {
      $('#detailDeleteBtn').onclick = () => {
        closeAllModals();
        openConfirmDelete('book', book.id, `Hapus buku "${book.judul}" dari katalog?`);
      };
      $('#detailEditBtn').onclick = () => {
        closeAllModals();
        openBookModal(book);
      };
    }
    $('#detailBorrowBtn').onclick = () => {
      closeAllModals();
      openLoanModal(null, book.id);
    };
    $('#detailReadBtn').onclick = () => {
      closeAllModals();
      openBookReader(book.id);
    };

    openModal('modalBookDetail');
  }

  /* -------------------- E-Book Reader -------------------- */
  function applyReaderPrefs() {
    const shell = $('#readerShell');
    const { theme, fontSize, fontFamily } = state.reader.prefs;
    shell.setAttribute('data-reader-theme', theme);
    shell.setAttribute('data-reader-font', fontFamily);
    shell.style.setProperty('--reader-font-size', `${fontSize}px`);
    $('#readerFontSizeVal').textContent = `${fontSize}px`;
    $$('.reader-theme-btn').forEach((b) => b.classList.toggle('active', b.dataset.readerTheme === theme));
    $$('.reader-font-btn').forEach((b) => b.classList.toggle('active', b.dataset.readerFont === fontFamily));
  }

  function updateReaderScrollProgress() {
    const scroller = $('#readerScroll');
    const bar = $('#readerProgressBar');
    if (!scroller || !bar || !state.reader.data) return;
    const totalBab = state.reader.data.total_bab || 1;
    const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    const localFrac = Math.min(1, Math.max(0, scroller.scrollTop / maxScroll));
    const overallPct = Math.round(((state.reader.chapterIndex + localFrac) / totalBab) * 100);
    bar.style.width = `${Math.min(100, Math.max(8, overallPct))}%`;
  }

  function renderReaderToc() {
    const listEl = $('#readerTocList');
    const data = state.reader.data;
    if (!listEl || !data) return;
    listEl.innerHTML = data.bab.map((ch, idx) => `
      <button type="button" class="reader-toc-item ${idx === state.reader.chapterIndex ? 'active' : ''}" data-chapter-index="${idx}">
        <span class="reader-toc-num">Bagian ${ch.nomor}</span>
        <span>${esc(ch.judul)}</span>
      </button>
    `).join('');
  }

  function renderReaderChapter() {
    const { book, data, chapterIndex } = state.reader;
    if (!book || !data) return;
    const ch = data.bab[chapterIndex];
    if (!ch) return;

    saveBookProgress(book.id, chapterIndex);
    $('#readerHeaderTitle').textContent = book.judul;
    $('#readerHeaderMeta').textContent = `${book.penulis} | Bab ${ch.nomor} dari ${data.total_bab}`;
    $('#readerFooterProgress').textContent = `Bab ${ch.nomor} / ${data.total_bab}`;
    $('#btnPrevChapter').disabled = chapterIndex <= 0;
    $('#btnNextChapter').disabled = chapterIndex >= data.bab.length - 1;

    const isLast = chapterIndex >= data.bab.length - 1;
    const sourceNote = data.source === 'database'
      ? 'Sumber teks: konten e-book yang diinput oleh admin perpustakaan.'
      : data.source === 'curated'
      ? 'Catatan: teks ini merupakan ringkasan bacaan edukatif roziE-perpus. Untuk membaca buku asli secara penuh, silakan pinjam versi cetak di perpustakaan.'
      : 'Menampilkan ringkasan dan informasi edisi. Admin dapat melengkapi isi bab melalui tombol Edit Buku.';

    const endBoxHtml = isLast
      ? `
        <div class="reader-end-box">
          <strong>Bagian terakhir selesai dibaca</strong>
          <p>Tertarik membaca edisi cetak "${esc(book.judul)}"? Stok tersedia saat ini: ${book.stok_tersedia} dari ${book.stok_total} eksemplar (${esc(book.lokasi_rak)}).</p>
          <div class="reader-end-actions">
            <button type="button" class="btn btn-primary btn-sm" id="readerBorrowPhysicalBtn" ${book.stok_tersedia <= 0 ? 'disabled' : ''}>
              ${window.icon('bookmark', 14)} Pinjam Buku Fisik
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="readerRestartBtn">Baca Ulang dari Bab 1</button>
          </div>
        </div>
      `
      : '';

    $('#readerArticle').innerHTML = `
      <div class="reader-eyebrow">Bagian ${ch.nomor} dari ${data.total_bab}</div>
      <h1 class="reader-chapter-title">${esc(ch.judul)}</h1>
      <div class="reader-chapter-meta">${esc(book.penulis)} | Estimasi baca total ${data.estimasi_menit} menit (${data.total_kata} kata)</div>
      ${ch.paragraf.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${endBoxHtml}
      <div class="reader-source-note">${esc(sourceNote)}</div>
    `;

    $('#readerBorrowPhysicalBtn')?.addEventListener('click', () => {
      closeAllModals();
      openLoanModal(null, book.id);
    });
    $('#readerRestartBtn')?.addEventListener('click', () => {
      state.reader.chapterIndex = 0;
      renderReaderChapter();
    });

    renderReaderToc();
    const scroller = $('#readerScroll');
    if (scroller) scroller.scrollTop = 0;
    updateReaderScrollProgress();
    renderBooks();
  }

  function setReaderMode(mode) {
    const hasPdf = Boolean(state.reader.pdf?.url);
    const activeMode = mode === 'pdf' && hasPdf ? 'pdf' : 'text';
    state.reader.mode = activeMode;

    const isPdf = activeMode === 'pdf';
    $('#readerModeBar').style.display = hasPdf ? 'flex' : 'none';
    $('#btnReaderModePdf').classList.toggle('active', isPdf);
    $('#btnReaderModeText').classList.toggle('active', !isPdf);

    $('#readerPdfWrap').style.display = isPdf ? 'flex' : 'none';
    $('#readerScroll').style.display = isPdf ? 'none' : 'block';
    $('#readerFooter').style.display = isPdf ? 'none' : 'flex';
    $('#btnReaderToc').style.display = isPdf ? 'none' : 'inline-flex';
    $('#btnReaderPrefs').style.display = isPdf ? 'none' : 'inline-flex';

    if (isPdf) {
      $('#readerTocDrawer').classList.remove('open');
      $('#readerPrefsPanel').classList.remove('open');
      $('#readerProgressBar').style.width = '100%';
      const frame = $('#readerPdfFrame');
      if (frame.getAttribute('src') !== state.reader.pdf.url) {
        frame.setAttribute('src', state.reader.pdf.url);
      }
      $('#readerPdfOpenLink').setAttribute('href', state.reader.pdf.url);
      $('#readerPdfOpenLabel').textContent = state.reader.pdf.external ? 'Buka PDF Eksternal' : 'Buka / Unduh PDF';
      $('#readerPdfName').textContent = state.reader.pdf.file_name || 'dokumen.pdf';
      $('#readerPdfSize').textContent = state.reader.pdf.file_size > 0 ? formatFileSize(state.reader.pdf.file_size) : (state.reader.pdf.external ? 'Tautan eksternal' : '');
      if (state.reader.book) {
        $('#readerHeaderTitle').textContent = state.reader.book.judul;
        $('#readerHeaderMeta').textContent = `${state.reader.book.penulis} | Mode PDF`;
      }
    } else if (state.reader.book && state.reader.data) {
      renderReaderChapter();
    }
  }

  async function openBookReader(bookId) {
    applyReaderPrefs();
    $('#readerTocDrawer').classList.remove('open');
    $('#readerPrefsPanel').classList.remove('open');
    $('#btnReaderToc').classList.remove('active');
    $('#btnReaderPrefs').classList.remove('active');
    $('#readerModeBar').style.display = 'none';
    $('#readerPdfWrap').style.display = 'none';
    $('#readerScroll').style.display = 'block';
    $('#readerFooter').style.display = 'flex';
    $('#btnReaderToc').style.display = 'inline-flex';
    $('#btnReaderPrefs').style.display = 'inline-flex';
    $('#readerHeaderTitle').textContent = 'Membuka buku...';
    $('#readerHeaderMeta').textContent = 'Mengambil konten';
    $('#readerFooterProgress').textContent = '...';
    $('#readerArticle').innerHTML = '<p class="reader-loading">Menyiapkan halaman buku...</p>';
    $('#btnPrevChapter').disabled = true;
    $('#btnNextChapter').disabled = true;
    openModal('modalReader');

    try {
      const res = await apiRequest(`/buku/${bookId}/read`);
      const book = res.data.buku;
      const readerData = res.data.reader;
      const pdf = res.data.pdf || null;
      const savedIdx = state.reader.progress[String(book.id)];
      const safeIdx = typeof savedIdx === 'number' && savedIdx >= 0 && savedIdx < readerData.bab.length
        ? savedIdx
        : 0;

      state.reader.book = book;
      state.reader.data = readerData;
      state.reader.pdf = pdf;
      state.reader.chapterIndex = safeIdx;
      if (pdf && pdf.url) {
        setReaderMode('pdf');
      } else {
        setReaderMode('text');
      }
    } catch (err) {
      $('#readerHeaderTitle').textContent = 'Gagal memuat buku';
      $('#readerHeaderMeta').textContent = '';
      $('#readerArticle').innerHTML = `
        <div class="reader-end-box">
          <strong>Konten belum bisa dibuka</strong>
          <p>${esc(err.message)}</p>
          <div class="reader-end-actions">
            <button type="button" class="btn btn-primary btn-sm" id="readerRetryBtn">Coba Lagi</button>
          </div>
        </div>
      `;
      $('#readerRetryBtn')?.addEventListener('click', () => openBookReader(bookId));
    }
  }

  /* Loan Form Modal */
  function openLoanModal(loan = null, preselectedBookId = null) {
    if (!state.user) {
      showToast('Silakan masuk terlebih dahulu untuk meminjam buku.', 'info');
      openAuthModal('login');
      return;
    }

    const form = $('#formLoan');
    form.reset();

    const admin = isAdmin();
    // Populate books dropdown
    const bookSelect = $('#loanBukuId');
    bookSelect.innerHTML = state.buku.map((b) => {
      const isCurrent = loan && loan.buku_id === b.id;
      const disabled = !isCurrent && b.stok_tersedia <= 0 ? 'disabled' : '';
      const label = `${b.judul} (${b.stok_tersedia}/${b.stok_total} tersedia)`;
      return `<option value="${b.id}" ${disabled}>${esc(label)}</option>`;
    }).join('');

    // Populate members dropdown (Admin only) vs readonly info (Anggota)
    const memberSelect = $('#loanAnggotaId');
    if (admin) {
      $('#loanMemberSelectGroup').style.display = 'flex';
      $('#loanMemberReadonly').style.display = 'none';
      memberSelect.disabled = false;
      memberSelect.required = true;
      memberSelect.innerHTML = state.anggota.map((a) => {
        const isCurrent = loan && loan.anggota_id === a.id;
        const disabled = !isCurrent && a.status !== 'aktif' ? 'disabled' : '';
        const suffix = a.status !== 'aktif' ? ' [Nonaktif]' : '';
        return `<option value="${a.id}" ${disabled}>${esc(a.nama)} (${esc(a.instansi)})${suffix}</option>`;
      }).join('');
    } else {
      $('#loanMemberSelectGroup').style.display = 'none';
      $('#loanMemberReadonly').style.display = 'flex';
      memberSelect.disabled = true;
      memberSelect.required = false;
      $('#loanMemberInfoText').innerHTML = `Peminjam: <strong>${esc(state.user.nama)}</strong> (${esc(state.user.email)})`;
    }

    const isEdit = Boolean(loan) && admin;
    $('#loanStatusGroup').style.display = isEdit ? 'flex' : 'none';
    $('#loanTglKembaliGroup').style.display = isEdit && loan.status === 'dikembalikan' ? 'flex' : 'none';
    $('#loanDendaGroup').style.display = isEdit ? 'flex' : 'none';

    if (isEdit) {
      $('#modalLoanTitle').textContent = `Edit Transaksi ${loan.kode_pinjam}`;
      $('#btnSubmitLoan').textContent = 'Simpan Perubahan';
      $('#loanId').value = loan.id;
      bookSelect.value = loan.buku_id;
      memberSelect.value = loan.anggota_id;
      $('#loanTglPinjam').value = loan.tanggal_pinjam;
      $('#loanTglJatuhTempo').value = loan.tanggal_jatuh_tempo;
      $('#loanStatus').value = loan.status;
      $('#loanTglKembali').value = loan.tanggal_kembali || state.today;
      $('#loanDenda').value = loan.denda || 0;
      $('#loanCatatan').value = loan.catatan || '';
    } else {
      $('#modalLoanTitle').textContent = admin ? 'Catat Peminjaman Buku' : 'Pinjam Buku';
      $('#btnSubmitLoan').textContent = 'Simpan Peminjaman';
      $('#loanId').value = '';
      if (preselectedBookId) {
        bookSelect.value = preselectedBookId;
      } else {
        const firstAvailable = state.buku.find((b) => b.stok_tersedia > 0);
        if (firstAvailable) bookSelect.value = firstAvailable.id;
      }
      if (admin) {
        const firstActiveMember = state.anggota.find((a) => a.status === 'aktif');
        if (firstActiveMember) memberSelect.value = firstActiveMember.id;
      }
      $('#loanTglPinjam').value = state.today;
      $('#loanTglJatuhTempo').value = addDays(state.today, 7);
      $('#loanCatatan').value = '';
    }

    openModal('modalLoanForm');
  }

  /* Return Book 1-Click Modal */
  function updateReturnPreview() {
    const loan = state.activeReturnLoan;
    if (!loan) return;
    const returnDate = $('#returnDate').value || state.today;
    const lateDays = Math.max(0, daysDiff(loan.tanggal_jatuh_tempo, returnDate));
    const fine = lateDays * state.dendaPerHari;

    $('#returnFine').value = fine;
    const summaryEl = $('#returnSummary');
    if (lateDays > 0) {
      summaryEl.className = 'callout warning';
      summaryEl.innerHTML = `
        <strong>${esc(loan.buku_judul)}</strong><br>
        Peminjam: ${esc(loan.anggota_nama)}, jatuh tempo ${formatDateID(loan.tanggal_jatuh_tempo)}.<br>
        Terlambat <strong>${lateDays} hari</strong>, estimasi denda <strong>${formatRupiah(fine)}</strong>.
      `;
    } else {
      summaryEl.className = 'callout success';
      summaryEl.innerHTML = `
        <strong>${esc(loan.buku_judul)}</strong><br>
        Peminjam: ${esc(loan.anggota_nama)}, jatuh tempo ${formatDateID(loan.tanggal_jatuh_tempo)}.<br>
        Pengembalian <strong>tepat waktu</strong>, tidak ada denda.
      `;
    }
  }

  function openReturnModal(loan) {
    state.activeReturnLoan = loan;
    $('#returnLoanId').value = loan.id;
    $('#returnDate').value = state.today;
    $('#returnNote').value = loan.catatan || '';
    updateReturnPreview();
    openModal('modalReturnLoan');
  }

  /* Member Form Modal */
  function openMemberModal(member = null) {
    const form = $('#formMember');
    form.reset();

    if (member) {
      $('#modalMemberTitle').textContent = 'Edit Data Anggota';
      $('#btnSubmitMember').textContent = 'Simpan Perubahan';
      $('#memberId').value = member.id;
      $('#memberNama').value = member.nama;
      $('#memberEmail').value = member.email;
      $('#memberTelepon').value = member.telepon || '';
      $('#memberInstansi').value = member.instansi;
      $('#memberStatus').value = member.status;
      $('#memberKode').value = member.kode_anggota;
    } else {
      $('#modalMemberTitle').textContent = 'Tambah Anggota Baru';
      $('#btnSubmitMember').textContent = 'Simpan Anggota';
      $('#memberId').value = '';
      $('#memberStatus').value = 'aktif';
    }

    openModal('modalMemberForm');
    setTimeout(() => $('#memberNama').focus(), 80);
  }

  /* Confirm Delete Modal */
  function openConfirmDelete(type, id, message) {
    state.pendingDelete = { type, id };
    $('#confirmDeleteMessage').textContent = message;
    openModal('modalConfirmDelete');
  }

  /* -------------------- Event Listeners -------------------- */
  function bindEvents() {
    // Theme toggle
    $('#btnThemeToggle').addEventListener('click', toggleTheme);
    $('#btnRefresh').addEventListener('click', () => loadBootstrap(true));

    // Brand click
    $('#brandHome').addEventListener('click', (e) => {
      e.preventDefault();
      switchTab('katalog');
    });

    // Auth controls
    $('#btnOpenLogin').addEventListener('click', () => openAuthModal('login'));
    $$('.auth-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchAuthTab(btn.dataset.authTab));
    });
    $('#btnFillAdmin').addEventListener('click', () => {
      $('#loginEmail').value = 'admin@eperpus.id';
      $('#loginPassword').value = 'admin123';
    });
    $('#btnFillMember').addEventListener('click', () => {
      $('#loginEmail').value = 'raka.pratama@kampus.ac.id';
      $('#loginPassword').value = 'anggota123';
    });
    $('#formLogin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#btnSubmitLogin');
      btn.disabled = true;
      try {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: $('#loginEmail').value.trim(),
            password: $('#loginPassword').value,
          }),
        });
        closeAllModals();
        showToast(res.message, 'success');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
    $('#formRegister').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#btnSubmitRegister');
      btn.disabled = true;
      try {
        const res = await apiRequest('/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nama: $('#regNama').value.trim(),
            email: $('#regEmail').value.trim(),
            instansi: $('#regInstansi').value.trim(),
            telepon: $('#regTelepon').value.trim(),
            password: $('#regPassword').value,
          }),
        });
        closeAllModals();
        showToast(res.message, 'success');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
    $('#btnLogout').addEventListener('click', async () => {
      try {
        const res = await apiRequest('/auth/logout', { method: 'POST' });
        showToast(res.message, 'info');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Tab navigation (desktop & mobile)
    $$('.nav-tab, .mobile-nav-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        if (tab === 'peminjaman' && !state.user) {
          showToast('Silakan masuk untuk melihat daftar pinjaman.', 'info');
          openAuthModal('login');
          return;
        }
        if (tab === 'anggota' && !isAdmin()) {
          showToast('Halaman Data Anggota khusus Admin/Pustakawan.', 'error');
          return;
        }
        switchTab(tab);
      });
    });
    $('#btnMobileQuickLoan').addEventListener('click', () => openLoanModal());

    // CTA buttons
    $('#btnAddBookTop').addEventListener('click', () => openBookModal());
    $('#btnHeroBook').addEventListener('click', () => openBookModal());
    $('#btnAddBookSection').addEventListener('click', () => openBookModal());
    $('#btnHeroLoan').addEventListener('click', () => openLoanModal());
    $('#btnAddLoanSection').addEventListener('click', () => openLoanModal());
    $('#btnAddMemberSection').addEventListener('click', () => openMemberModal());

    // Hero search
    $('#heroSearch').addEventListener('input', (e) => {
      const val = e.target.value;
      if (state.activeTab === 'peminjaman') {
        state.filters.loanQuery = val;
        $('#loanSearch').value = val;
        renderLoans();
      } else if (state.activeTab === 'anggota') {
        state.filters.memberQuery = val;
        $('#memberSearch').value = val;
        renderMembers();
      } else {
        state.filters.bookQuery = val;
        $('#bookSearch').value = val;
        renderBooks();
      }
    });

    // Book filters
    $('#bookSearch').addEventListener('input', (e) => {
      state.filters.bookQuery = e.target.value;
      $('#heroSearch').value = e.target.value;
      renderBooks();
    });
    $('#bookAvailFilter').addEventListener('change', (e) => {
      state.filters.bookAvail = e.target.value;
      renderBooks();
    });
    $('#bookSort').addEventListener('change', (e) => {
      state.filters.bookSort = e.target.value;
      renderBooks();
    });
    $('#categoryPills').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.filters.bookCategory = btn.dataset.cat;
      renderCategoryPills();
      renderBooks();
    });
    $('#btnViewGrid').addEventListener('click', () => {
      state.viewMode = 'grid';
      $('#btnViewGrid').classList.add('active');
      $('#btnViewTable').classList.remove('active');
      renderBooks();
    });
    $('#btnViewTable').addEventListener('click', () => {
      state.viewMode = 'table';
      $('#btnViewTable').classList.add('active');
      $('#btnViewGrid').classList.remove('active');
      renderBooks();
    });

    // Loan filters
    $('#loanSearch').addEventListener('input', (e) => {
      state.filters.loanQuery = e.target.value;
      renderLoans();
    });
    $('#loanStatusPills').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.filters.loanStatus = btn.dataset.loanStatus;
      $$('#loanStatusPills .filter-pill').forEach((p) => p.classList.toggle('active', p === btn));
      renderLoans();
    });

    // Member filters
    $('#memberSearch').addEventListener('input', (e) => {
      state.filters.memberQuery = e.target.value;
      renderMembers();
    });
    $('#memberStatusPills').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.filters.memberStatus = btn.dataset.memberStatus;
      $$('#memberStatusPills .filter-pill').forEach((p) => p.classList.toggle('active', p === btn));
      renderMembers();
    });

    // Delegated actions for books/loans/members
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const id = Number(target.dataset.id);

      if (action === 'read-book') {
        openBookReader(id);
      } else if (action === 'detail-book') {
        const b = state.buku.find((x) => x.id === id);
        if (b) openBookDetail(b);
      } else if (action === 'edit-book') {
        const b = state.buku.find((x) => x.id === id);
        if (b) openBookModal(b);
      } else if (action === 'delete-book') {
        const b = state.buku.find((x) => x.id === id);
        if (b) openConfirmDelete('book', b.id, `Yakin ingin menghapus buku "${b.judul}" dari katalog?`);
      } else if (action === 'borrow-book') {
        openLoanModal(null, id);
      } else if (action === 'return-loan') {
        const p = state.peminjaman.find((x) => x.id === id);
        if (p) openReturnModal(p);
      } else if (action === 'edit-loan') {
        const p = state.peminjaman.find((x) => x.id === id);
        if (p) openLoanModal(p);
      } else if (action === 'delete-loan') {
        const p = state.peminjaman.find((x) => x.id === id);
        if (p) openConfirmDelete('loan', p.id, `Yakin ingin menghapus transaksi ${p.kode_pinjam} ("${p.buku_judul}")?`);
      } else if (action === 'edit-member') {
        const a = state.anggota.find((x) => x.id === id);
        if (a) openMemberModal(a);
      } else if (action === 'delete-member') {
        const a = state.anggota.find((x) => x.id === id);
        if (a) openConfirmDelete('member', a.id, `Yakin ingin menghapus anggota "${a.nama}" (${a.kode_anggota})?`);
      }
    });

    // Modal closing
    $$('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeAllModals));
    $$('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeAllModals();
      });
    });

    // E-Book Reader controls
    $('#btnCloseReader').addEventListener('click', closeAllModals);
    $('#btnReaderModePdf').addEventListener('click', () => setReaderMode('pdf'));
    $('#btnReaderModeText').addEventListener('click', () => setReaderMode('text'));
    $('#btnReaderToc').addEventListener('click', () => {
      const open = $('#readerTocDrawer').classList.toggle('open');
      $('#btnReaderToc').classList.toggle('active', open);
      if (open) {
        $('#readerPrefsPanel').classList.remove('open');
        $('#btnReaderPrefs').classList.remove('active');
      }
    });
    $('#btnCloseReaderToc').addEventListener('click', () => {
      $('#readerTocDrawer').classList.remove('open');
      $('#btnReaderToc').classList.remove('active');
    });
    $('#btnReaderPrefs').addEventListener('click', () => {
      const open = $('#readerPrefsPanel').classList.toggle('open');
      $('#btnReaderPrefs').classList.toggle('active', open);
      if (open) {
        $('#readerTocDrawer').classList.remove('open');
        $('#btnReaderToc').classList.remove('active');
      }
    });
    $('#readerTocList').addEventListener('click', (e) => {
      const item = e.target.closest('[data-chapter-index]');
      if (!item) return;
      state.reader.chapterIndex = Number(item.dataset.chapterIndex);
      $('#readerTocDrawer').classList.remove('open');
      $('#btnReaderToc').classList.remove('active');
      renderReaderChapter();
    });
    $$('.reader-theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reader.prefs.theme = btn.dataset.readerTheme;
        saveReaderPrefs();
        applyReaderPrefs();
      });
    });
    $$('.reader-font-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reader.prefs.fontFamily = btn.dataset.readerFont;
        saveReaderPrefs();
        applyReaderPrefs();
      });
    });
    $('#btnFontDec').addEventListener('click', () => {
      state.reader.prefs.fontSize = Math.max(15, state.reader.prefs.fontSize - 1);
      saveReaderPrefs();
      applyReaderPrefs();
      updateReaderScrollProgress();
    });
    $('#btnFontInc').addEventListener('click', () => {
      state.reader.prefs.fontSize = Math.min(24, state.reader.prefs.fontSize + 1);
      saveReaderPrefs();
      applyReaderPrefs();
      updateReaderScrollProgress();
    });
    $('#btnPrevChapter').addEventListener('click', () => {
      if (state.reader.chapterIndex > 0) {
        state.reader.chapterIndex -= 1;
        renderReaderChapter();
      }
    });
    $('#btnNextChapter').addEventListener('click', () => {
      const total = state.reader.data?.bab?.length || 0;
      if (state.reader.chapterIndex < total - 1) {
        state.reader.chapterIndex += 1;
        renderReaderChapter();
      }
    });
    $('#readerScroll').addEventListener('scroll', updateReaderScrollProgress);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllModals();
        return;
      }
      if ($('#modalReader').classList.contains('open')) {
        if (state.reader.mode === 'pdf') return;
        if (e.key === 'ArrowLeft' && state.reader.chapterIndex > 0) {
          state.reader.chapterIndex -= 1;
          renderReaderChapter();
        } else if (e.key === 'ArrowRight' && state.reader.data && state.reader.chapterIndex < state.reader.data.bab.length - 1) {
          state.reader.chapterIndex += 1;
          renderReaderChapter();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        $('#heroSearch').focus();
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        $('#heroSearch').focus();
      }
    });

    // Book live cover preview inputs
    ['bookJudul', 'bookPenulis', 'bookKategori', 'bookKategoriCustom', 'bookSampulUrl'].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => {
        if (id === 'bookSampulUrl') $('#bookRemoveCover').value = '0';
        updateCoverPreview(state.previewObjectUrl);
      });
      el.addEventListener('change', () => {
        if (id === 'bookKategori') syncCustomCategoryField(true);
        updateCoverPreview(state.previewObjectUrl);
      });
    });

    $$('.swatch-btn').forEach((sw) => {
      sw.addEventListener('click', () => {
        $('#bookColor').value = sw.dataset.color;
        updateCoverPreview(state.previewObjectUrl);
      });
    });

    $('#bookCoverFile').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (state.previewObjectUrl) {
        URL.revokeObjectURL(state.previewObjectUrl);
        state.previewObjectUrl = null;
      }
      if (file) {
        if (file.size > 2 * 1024 * 1024) {
          showToast('Ukuran gambar sampul maksimal 2 MB.', 'error');
          e.target.value = '';
          return;
        }
        $('#bookRemoveCover').value = '0';
        state.previewObjectUrl = URL.createObjectURL(file);
        updateCoverPreview(state.previewObjectUrl);
      }
    });

    $('#bookPdfFile').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 3 * 1024 * 1024) {
        showToast('Ukuran PDF maksimal 3 MB. Untuk file lebih besar, pakai kolom URL PDF Eksternal.', 'error');
        e.target.value = '';
        return;
      }
      const lower = String(file.name || '').toLowerCase();
      if (file.type !== 'application/pdf' && !lower.endsWith('.pdf')) {
        showToast('File harus berformat PDF (.pdf).', 'error');
        e.target.value = '';
        return;
      }
      $('#bookRemovePdf').value = '0';
      updatePdfChip(file.name, file.size);
    });

    $('#btnRemovePdf').addEventListener('click', () => {
      $('#bookRemovePdf').value = '1';
      $('#bookPdfFile').value = '';
      updatePdfChip('');
    });

    $('#btnRemoveCover').addEventListener('click', () => {
      $('#bookRemoveCover').value = '1';
      state.editingCoverUrl = '';
      $('#bookSampulUrl').value = '';
      $('#bookCoverFile').value = '';
      if (state.previewObjectUrl) {
        URL.revokeObjectURL(state.previewObjectUrl);
        state.previewObjectUrl = null;
      }
      updateCoverPreview(null);
    });

    // Loan status toggle inside edit modal
    $('#loanStatus').addEventListener('change', (e) => {
      const returned = e.target.value === 'dikembalikan';
      $('#loanTglKembaliGroup').style.display = returned ? 'flex' : 'none';
      if (returned && !$('#loanTglKembali').value) {
        $('#loanTglKembali').value = state.today;
      }
    });

    // Return date change updates fine live
    $('#returnDate').addEventListener('change', updateReturnPreview);

    // Form Submit: Book
    $('#formBook').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#btnSubmitBook');
      const oldText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      try {
        const formData = new FormData(e.target);
        if (formData.get('kategori') === '__custom__') {
          const customCat = $('#bookKategoriCustom').value.trim();
          if (!customCat) {
            showToast('Masukkan nama kategori baru.', 'error');
            $('#bookKategoriCustom').focus();
            btn.disabled = false;
            btn.textContent = oldText;
            return;
          }
          formData.set('kategori', customCat);
        }
        const id = formData.get('id');
        const res = id
          ? await apiRequest(`/buku/${id}`, { method: 'PUT', body: formData })
          : await apiRequest('/buku', { method: 'POST', body: formData });
        closeAllModals();
        showToast(res.message, 'success');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = oldText;
      }
    });

    // Form Submit: Loan
    $('#formLoan').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#btnSubmitLoan');
      const oldText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      try {
        const data = Object.fromEntries(new FormData(e.target).entries());
        const res = data.id
          ? await apiRequest(`/peminjaman/${data.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data),
            })
          : await apiRequest('/peminjaman', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data),
            });
        closeAllModals();
        showToast(res.message, 'success');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = oldText;
      }
    });

    // Form Submit: Return Book
    $('#formReturn').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#btnConfirmReturn');
      btn.disabled = true;
      try {
        const id = Number($('#returnLoanId').value);
        const res = await apiRequest(`/peminjaman/${id}/return`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tanggal_kembali: $('#returnDate').value,
            denda: Number($('#returnFine').value || 0),
            catatan: $('#returnNote').value.trim(),
          }),
        });
        closeAllModals();
        showToast(res.message, 'success');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });

    // Form Submit: Member
    $('#formMember').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#btnSubmitMember');
      const oldText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      try {
        const data = Object.fromEntries(new FormData(e.target).entries());
        const res = data.id
          ? await apiRequest(`/anggota/${data.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data),
            })
          : await apiRequest('/anggota', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data),
            });
        closeAllModals();
        showToast(res.message, 'success');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = oldText;
      }
    });

    // Confirm Delete Execute
    $('#btnExecuteDelete').addEventListener('click', async () => {
      if (!state.pendingDelete) return;
      const { type, id } = state.pendingDelete;
      const resource = type === 'book' ? 'buku' : type === 'loan' ? 'peminjaman' : 'anggota';
      const btn = $('#btnExecuteDelete');
      btn.disabled = true;
      try {
        const res = await apiRequest(`/${resource}/${id}`, { method: 'DELETE' });
        closeAllModals();
        state.pendingDelete = null;
        showToast(res.message, 'success');
        await loadBootstrap();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* -------------------- Init -------------------- */
  hydrateStaticIcons();
  syncThemeIcon();
  bindEvents();
  loadBootstrap();
})();
