// 1. DEFINISI KONFIGURASI (Jangan hapus tulisan var FIREBASE_CONFIG)
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyAwInX6Xy0cPy0-q7PgsNv4e4h2L3aJARE",
  authDomain: "ssw-kensetsu-portal.firebaseapp.com",
  projectId: "ssw-kensetsu-portal",
  storageBucket: "ssw-kensetsu-portal.firebasestorage.app",
  messagingSenderId: "315138646925",
  appId: "1:315138646925:web:91e14ac15e3dcd30a213c4"
};

// 2. INISIALISASI FIREBASE
if (!firebase.apps.length) {
  firebase.initializeApp(FIREBASE_CONFIG);
}

// 3. JADIKAN GLOBAL (Agar bisa dibaca admin.js dan guard.js)
window.auth = firebase.auth();
window.db = firebase.firestore();

// 4. FUNGSI HASH (Jangan diubah)
async function hashCode(code) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
}

console.log("✅ Firebase berhasil diinisialisasi!");
