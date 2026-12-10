let currentTarget = { id: null, file: null };

function renderCards() {
  document.getElementById('modul-grid').innerHTML = FILES_CONFIG.modul.map(i => protectedCard(i, 'modul')).join('');
  document.getElementById('latsol-grid').innerHTML = FILES_CONFIG.latsol.map(i => protectedCard(i, 'latsol')).join('');
  document.getElementById('pdf-grid').innerHTML = FILES_CONFIG.pdfs.map(pdfCard).join('');
}

function protectedCard(item, type) {
  return `
    <div class="card">
      <div class="card-emoji">${item.emoji}</div>
      <h3>${item.title}</h3>
      <p>${item.subtitle}</p>
      <button class="card-btn" onclick="openModal('${item.id}', '${item.file}', '${type}')">🔒 Buka dengan Kode</button>
    </div>`;
}

function pdfCard(item) {
  return `
    <div class="card pdf-card">
      <div class="card-emoji">${item.emoji}</div>
      <h3>${item.title} <span class="badge">${item.badge}</span></h3>
      <p>${item.desc}</p>
      <a class="card-btn free" href="${item.file}" download>⬇️ Download Gratis</a>
    </div>`;
}

function openModal(id, file, type) {
  currentTarget = { id, file, type };
  document.getElementById('codeModal').classList.add('show');
  document.getElementById('codeInput').value = '';
  document.getElementById('codeError').textContent = '';
  setTimeout(() => document.getElementById('codeInput').focus(), 100);
}

function closeModal() {
  document.getElementById('codeModal').classList.remove('show');
}

async function submitCode() {
  const input = document.getElementById('codeInput');
  const errEl = document.getElementById('codeError');
  const btn = document.getElementById('submitBtn');
  const code = input.value.trim().toUpperCase().replace(/\s/g, '');
  
  errEl.textContent = '';
  if (!code) return;

  btn.disabled = true;
  btn.textContent = '⏳ Memverifikasi...';

  try {
    if (!auth.currentUser) await auth.signInAnonymously();
    const uid = auth.currentUser.uid;

    const hash = await hashCode(code);
    const docRef = db.collection('codes').doc(hash);
    const doc = await docRef.get();

    if (!doc.exists) throw new Error('❌ Kode tidak ditemukan.');

    const data = doc.data();
    const paket = data.paket;

    // === LOGIKA VALIDASI PAKET ===
    let isAllowed = false;
    const target = currentTarget.id;

    if (target === 'modul-lifeline' && (paket === 'paket-modul-lifeline' || paket === 'paket-full-lifeline')) isAllowed = true;
    if (target === 'modul-kenchiku' && (paket === 'paket-modul-kenchiku' || paket === 'paket-full-kenchiku')) isAllowed = true;
    if (target === 'latsol-lifeline' && (paket === 'paket-latsol-lifeline' || paket === 'paket-full-lifeline')) isAllowed = true;
    if (target === 'latsol-kenchiku' && (paket === 'paket-latsol-kenchiku' || paket === 'paket-full-kenchiku')) isAllowed = true;

    if (!isAllowed) throw new Error('❌ Kode ini tidak berlaku untuk paket yang Anda pilih.');

    // Cek session (1 device)
    if (data.sessionId && data.sessionId !== uid) {
      throw new Error('⚠️ Kode sudah aktif di device lain. Silakan logout dari device tersebut dulu.');
    }

    if (!data.sessionId) {
      await docRef.update({ sessionId: uid, usedAt: firebase.firestore.FieldValue.serverTimestamp() });
    }

    // Simpan paket ke localStorage
    const active = JSON.parse(localStorage.getItem('unlocked_pakets') || '[]');
    const filtered = active.filter(p => p !== paket); // Hapus jika sudah ada, lalu tambah
    filtered.push(paket);
    localStorage.setItem('unlocked_pakets', JSON.stringify(filtered));
    localStorage.setItem('active_codes', JSON.stringify([...active, { code, paket }]));

    btn.textContent = '✅ Berhasil! Membuka...';
    
    // Redirect
    setTimeout(() => {
      if (currentTarget.type === 'latsol') {
        window.location.href = `viewer.html?file=${currentTarget.file}&target=${currentTarget.id}`;
      } else {
        // UBAH BAGIAN INI:
        // Jangan buka file bab 1, tapi buka halaman Dashboard Modul
        const modulType = currentTarget.id.replace('modul-', ''); // Hasilnya 'lifeline' atau 'kenchiku'
        window.location.href = `modul-dashboard.html?type=${modulType}`;
      }
    }, 500);

  } catch (e) {
    errEl.textContent = e.message;
    btn.disabled = false;
    btn.textContent = 'Buka';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderCards();
  const inp = document.getElementById('codeInput');
  if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') submitCode(); });
  document.getElementById('codeModal').addEventListener('click', e => {
    if (e.target.id === 'codeModal') closeModal();
  });
});
