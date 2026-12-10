function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) out += '-';
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function login() {
  const email = document.getElementById('adminEmail').value.trim();
  const pw = document.getElementById('adminPass').value;
  // Menggunakan firebase.auth() langsung, bukan variabel 'auth'
  firebase.auth().signInWithEmailAndPassword(email, pw)
    .catch(e => {
      document.getElementById('loginError').textContent = '❌ ' + e.message;
    });
}

function logoutAdmin() {
  firebase.auth().signOut().then(() => location.reload());
}

// Pantau status login
firebase.auth().onAuthStateChanged(user => {
  if (user && user.email) {
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('panelView').style.display = 'block';
    loadCodes();
  } else {
    document.getElementById('loginView').style.display = 'block';
    document.getElementById('panelView').style.display = 'none';
  }
});

async function createCodes() {
  const type = document.getElementById('genType').value;
  const babVal = document.getElementById('genBab').value;
  const bab = babVal === 'all' ? 'all' : parseInt(babVal);
  const qty = parseInt(document.getElementById('genQty').value) || 1;
  const ownerName = document.getElementById('genName').value.trim() || '-'; // Ambil nama
  const output = document.getElementById('genOutput');
  
  if (qty > 50) { alert("Maksimal 50 kode sekali generate ya!"); return; }
  output.innerHTML = '<p>⏳ Generating...</p>';

  try {
    const generated = [];
    const db = firebase.firestore();
    const batch = db.batch(); 

    for (let i = 0; i < qty; i++) {
      const code = generateCode();
      const hash = await hashCode(code);
      
      const docRef1 = db.collection('codes').doc(hash);
      const docRef2 = db.collection('codes_admin').doc(hash);

      // Simpan nama pemilik (ownerName) ke database
      batch.set(docRef1, { type, bab, ownerName, sessionId: null, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      batch.set(docRef2, { code, type, bab, ownerName, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      
      generated.push({ code, type, bab });
    }

    await batch.commit();

    output.innerHTML = `
      <div class="success-box">
        <h4>✅ ${qty} kode berhasil dibuat untuk: <span style="color:#60a5fa">${ownerName}</span></h4>
        <p style="color:#991b1b;font-weight:700">⚠️ SIMPAN KODE DI BAWAH.</p>
        <ul class="code-list">
          ${generated.map(g => `<li><code>${g.code}</code> <span class="tag">${g.type}/bab${g.bab}</span></li>`).join('')}
        </ul>
        <button class="btn" onclick="copyAll()">📋 Copy Semua</button>
      </div>`;
    window._lastGenerated = generated.map(g => g.code).join('\n');
    loadCodes();
  } catch (error) {
    output.innerHTML = `<p style="color:#ef4444;font-weight:700">❌ Gagal Generate: ${error.message}</p>`;
  }
}

async function loadCodes() {
  const list = document.getElementById('codesList');
  list.innerHTML = '<p>⏳ Memuat...</p>';
  try {
    const db = firebase.firestore();
    const snap = await db.collection('codes_admin').orderBy('createdAt', 'desc').limit(200).get();
    if (snap.empty) { list.innerHTML = '<p>Belum ada kode.</p>'; return; }

    const statusMap = {};
    const codesSnap = await db.collection('codes').get();
    codesSnap.forEach(d => { statusMap[d.id] = d.data().sessionId; });

    // Tambahkan kolom "Nama" di tabel
    list.innerHTML = '<table><thead><tr><th>Nama</th><th>Kode</th><th>Tipe</th><th>Bab</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      snap.docs.map(d => {
        const data = d.data();
        const sess = statusMap[d.id];
        const status = sess ? '<span style="color:#dc2626">🔴 Aktif</span>' : '<span style="color:#16a34a">🟢 Tersedia</span>';
        return `<tr>
          <td style="font-weight:700;color:#93c5fd">${data.ownerName || '-'}</td>
          <td><code>${data.code}</code></td>
          <td>${data.type}</td>
          <td>${data.bab}</td>
          <td>${status}</td>
          <td>
            <button class="mini-btn" onclick="copyCode('${data.code}')">📋</button>
            ${sess ? `<button class="mini-btn red" onclick="unlock('${d.id}')">🔓</button>` : ''}
            <button class="mini-btn red" onclick="deleteCode('${d.id}')">🗑️</button>
          </td>
        </tr>`;
      }).join('') + '</tbody></table>';
  } catch (e) {
    list.innerHTML = '<p style="color:red">Error: ' + e.message + '</p>';
  }
}

function copyAll() {
  navigator.clipboard.writeText(window._lastGenerated || '');
  alert('✅ Kode tercopy ke clipboard!');
}

function copyCode(c) { navigator.clipboard.writeText(c); alert('✅ ' + c); }

async function unlock(hash) {
  if (!confirm('Unlock kode ini? Device lama akan logout otomatis.')) return;
  await firebase.firestore().collection('codes').doc(hash).update({ sessionId: null });
  loadCodes();
}

async function deleteCode(hash) {
  if (!confirm('Hapus kode ini permanen?')) return;
  const db = firebase.firestore();
  await db.collection('codes').doc(hash).delete();
  await db.collection('codes_admin').doc(hash).delete();
  loadCodes();
}
