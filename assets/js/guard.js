(async () => {
  const FILE = window.location.pathname.split('/').pop();
  const m = FILE.match(/^(lifeline|kenchiku)-bab(\d+)\.html$/);

  if (!m) return; // Bukan file modul, biarkan

  const [ , fileType ] = m;
  const unlocked = JSON.parse(localStorage.getItem('unlocked_pakets') || '[]');
  
  let isAllowed = false;
  if (fileType === 'lifeline' && (unlocked.includes('paket-modul-lifeline') || unlocked.includes('paket-full-lifeline'))) isAllowed = true;
  if (fileType === 'kenchiku' && (unlocked.includes('paket-modul-kenchiku') || unlocked.includes('paket-full-kenchiku'))) isAllowed = true;

  if (!isAllowed) { redirectToIndex('Anda belum membeli akses modul ini.'); return; }

  // Validasi ke server (untuk memastikan device masih sama)
  try {
    if (!auth.currentUser) await auth.signInAnonymously();
    const uid = auth.currentUser.uid;
    
    // Ambil kode aktif dari localStorage
    const activeCodes = JSON.parse(localStorage.getItem('active_codes') || '[]');
    const matched = activeCodes.find(c => 
      (fileType === 'lifeline' && (c.paket === 'paket-modul-lifeline' || c.paket === 'paket-full-lifeline')) ||
      (fileType === 'kenchiku' && (c.paket === 'paket-modul-kenchiku' || c.paket === 'paket-full-kenchiku'))
    );

    if (!matched) { redirectToIndex('Sesi tidak ditemukan.'); return; }

    const hash = await hashCode(matched.code);
    const doc = await db.collection('codes').doc(hash).get();

    if (!doc.exists || doc.data().sessionId !== uid) {
      redirectToIndex('Sesi berakhir. Silakan login ulang.');
      return;
    }

    injectLogoutButton(matched);
  } catch (e) {
    redirectToIndex('Error verifikasi.');
  }
})();

function redirectToIndex(msg) {
  document.body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;background:#0f172a;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:20px">
      <div>
        <div style="font-size:60px">🔒</div>
        <h2 style="margin:20px 0">${msg}</h2>
        <p style="color:#94a3b8;margin-bottom:20px">Anda akan diarahkan ke halaman utama...</p>
        <a href="index.html" style="background:#3b82f6;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700">← Kembali ke Beranda</a>
      </div>
    </div>`;
  setTimeout(() => location.href = 'index.html', 2000);
}

function injectLogoutButton(matched) {
  const btn = document.createElement('button');
  
  // Tentukan tipe dari URL
  const isLifeline = window.location.pathname.includes('lifeline');
  const dashUrl = isLifeline ? 'modul-dashboard.html?type=lifeline' : 'modul-dashboard.html?type=kenchiku';
  
  btn.textContent = '⬅️ Kembali ke Menu Modul';
  btn.style.cssText = `
    position:fixed; bottom:20px; left:20px; z-index:99999;
    background:#3b82f6; color:#fff; border:none;
    padding:12px 22px; border-radius:30px;
    font-weight:700; cursor:pointer; box-shadow:0 4px 16px rgba(59,130,246,0.5);
    font-family:system-ui,sans-serif; font-size:14px;
    text-decoration: none;
  `;
  btn.onclick = () => {
    window.location.href = dashUrl;
  };
  document.body.appendChild(btn);
}

/*function injectLogoutButton(matched) {
  const btn = document.createElement('button');
  btn.textContent = '🚪 Logout';
  btn.style.cssText = `
    position:fixed; bottom:20px; left:20px; z-index:99999;
    background:#ef4444; color:#fff; border:none;
    padding:12px 22px; border-radius:30px;
    font-weight:700; cursor:pointer; box-shadow:0 4px 16px rgba(239,68,68,0.5);
    font-family:system-ui,sans-serif; font-size:14px;
  `;
  btn.onclick = async () => {
    if (!confirm('Logout sekarang? Kode akan dilepas & bisa dipakai di device lain.')) return;
    try {
      const hash = await hashCode(matched.code);
      await db.collection('codes').doc(hash).update({ sessionId: null });
    } catch(e) {}
    
    // Hapus dari localStorage
    const active = JSON.parse(localStorage.getItem('active_codes') || '[]');
    localStorage.setItem('active_codes', JSON.stringify(active.filter(c => c.code !== matched.code)));
    
    // Bersihkan paket yang terbuka (sederhananya hapus semua)
    localStorage.removeItem('unlocked_pakets');
    location.href = 'index.html';
  };
  document.body.appendChild(btn);
}*/
