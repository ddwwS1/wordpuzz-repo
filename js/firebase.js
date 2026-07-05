import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDZ0-dd3ukrLUhG-xFKXJUqserblDFnXgs",
  authDomain: "word-puzz-online.firebaseapp.com",
  projectId: "word-puzz-online",
  storageBucket: "word-puzz-online.firebasestorage.app",
  messagingSenderId: "122559231427",
  appId: "1:122559231427:web:49a1f1516dd4d2a838f976",
  measurementId: "G-SLV66KJQ8J"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

let analytics = null;
if (await isSupported().catch(() => false)) {
  analytics = getAnalytics(app);
}

if (typeof window !== "undefined") {
  window.wordPuzzFirebase = {
    firebaseConfig,
    app,
    auth,
    analytics
  };
}

export { firebaseConfig, app, auth, analytics };