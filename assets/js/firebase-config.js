// GANTI dengan config dari Firebase Console Anda (Project settings → Your apps)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAwInX6Xy0cPy0-q7PgsNv4e4h2L3aJARE",
  authDomain: "PASTE.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  storageBucket: "PASTE.appspot.com",
  messagingSenderId: "PASTE_SENDER",
  appId: "PASTE_APP_ID"
};

if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
const auth = firebase.auth();
const db   = firebase.firestore();

// Helper: hash SHA-256 (kode tidak disimpan plain di DB publik)
async function hashCode(code) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
}
