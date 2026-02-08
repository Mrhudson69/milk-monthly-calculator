// ============================================================
// IMPORTANT: Replace this config with YOUR Firebase project config
// Get it from: Firebase Console > Project Settings > General > Your apps > Web app
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyB3ELpzgvrCx5UpCZFt4zKlIZKQ-9Uz2eQ",
  authDomain: "milk-app-cd4c3.firebaseapp.com",
  projectId: "milk-app-cd4c3",
  storageBucket: "milk-app-cd4c3.firebasestorage.app",
  messagingSenderId: "884567944779",
  appId: "1:884567944779:web:e146bbe7916d8360f5a7ce"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

// Use device language for OTP SMS
auth.useDeviceLanguage();
