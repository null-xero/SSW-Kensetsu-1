// ============ LANDING PAGE LOGIC ============
let currentTarget = { type: null, bab: null };

function renderCards() {
  document.getElementById('lifeline-grid').innerHTML =
    FILES_CONFIG.lifeline.map(i => protectedCard(i, 'lifeline')).join('');
  document.getElementById('kenchiku-grid').innerHTML =
    FILES_CONFIG.kenchiku.map(i => protectedCard(i, 'kenchiku')).join('');
  document.getElementById('pdf-grid').innerHTML =
    FILES_CONFIG.pdfs.map(pdfCard).join('');
}

function protectedCard(item, type) {
  return `
    <div class="card">
      <div class="card-emoji">${item.emoji}</div>
      <h3>${item.title}</h3>
      <p>${item.subtitle}</p>
      <button class="card-btn" onclick="openModal('${type}', ${item.bab})">🔒 Buka dengan Kode</button>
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

function openModal(type, bab) {
  currentTarget = { type, bab };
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

    if (!doc.exists) throw new Error('❌ Kode tidak ditemukan. Periksa kembali.');

    const data = doc.data();
    if (data.type !== currentTarget.type)
      throw new Error(`❌ Kode ini untuk "${data.type}", bukan "${currentTarget.type}".`);
    if (data.bab !== 'all' && data.bab !== currentTarget.bab)
      throw new Error(`❌ Kode ini tidak berlaku untuk Bab ${currentTarget.bab}.`);
    if (data.sessionId && data.sessionId !== uid)
      throw new Error('⚠️ Kode sudah aktif di device lain. Silakan logout dari device tersebut dulu.');

    if (!data.sessionId) {
      await docRef.update({ sessionId: uid, usedAt: firebase.firestore.FieldValue.serverTimestamp() });
    }

    const active = JSON.parse(localStorage.getItem('active_codes') || '[]');
    const filtered = active.filter(c => c.code !== code);
    filtered.push({ code, type: data.type, bab: data.bab });
    localStorage.setItem('active_codes', JSON.stringify(filtered));

    btn.textContent = '✅ Berhasil! Membuka...';
    const file = currentTarget.bab === 'all'
      ? `${currentTarget.type}-bab1.html`
      : `${currentTarget.type}-bab${currentTarget.bab}.html`;
    setTimeout(() => window.location.href = file, 400);

  } catch (e) {
    errEl.textContent = e.message;
    btn.disabled = false;
    btn.textContent = 'Buka';
  }
}

// Enter key support
document.addEventListener('DOMContentLoaded', () => {
  renderCards();
  const inp = document.getElementById('codeInput');
  if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') submitCode(); });
  document.getElementById('codeModal').addEventListener('click', e => {
    if (e.target.id === 'codeModal') closeModal();
  });
});