import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js";
import { auth } from "./firebase.js";

if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
  const nextUrl = new URL(window.location.href);
  nextUrl.hostname = 'localhost';
  window.location.replace(nextUrl.toString());
}

const authReady = setPersistence(auth, browserLocalPersistence).catch(() => null);

function syncAuthShell(user) {
  const isSignedIn = Boolean(user);
  const profileLink = document.querySelector('.toolbar-right a[href="profile.html"], .toolbar-right a[href="auth.html"]');
  const tokenBalance = document.querySelector('.token-balance');
  const premiumBadge = document.querySelector('.premium-badge');

  if (profileLink) {
    profileLink.href = isSignedIn ? 'profile.html' : 'auth.html';
    profileLink.setAttribute('aria-label', isSignedIn ? 'Open profile' : 'Log in or sign up');
    profileLink.title = isSignedIn ? 'Open profile' : 'Log in';
    profileLink.classList.toggle('auth-link', !isSignedIn);
    profileLink.classList.toggle('is-signed-in', isSignedIn);

    if (isSignedIn) {
      if (!profileLink.querySelector('.pfp')) {
        profileLink.innerHTML = '<img src="assets/images/pfp.svg" alt="Account" class="pfp">';
      }
    } else {
      profileLink.innerHTML = 'Log in';
    }
  }

  if (tokenBalance) {
    tokenBalance.hidden = !isSignedIn;
  }

  if (premiumBadge) {
    premiumBadge.hidden = !isSignedIn;
  }

  const profileLinks = document.querySelectorAll('.toolbar-right a[href="profile.html"], .toolbar-right a[href="auth.html"]');
  profileLinks.forEach((link) => {
    link.href = isSignedIn ? 'profile.html' : 'auth.html';
    link.setAttribute('aria-label', isSignedIn ? 'Open profile' : 'Log in or sign up');
    link.title = isSignedIn ? 'Open profile' : 'Log in';
  });

  document.documentElement.dataset.authState = isSignedIn ? 'signed-in' : 'signed-out';
}

async function syncAnonymousSession() {
  await authReady;
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }
  return auth.currentUser;
}

async function ensureAnonymousSession() {
  await authReady;
  if (auth.currentUser) {
    return auth.currentUser;
  }

  return signInAnonymously(auth);
}

onAuthStateChanged(auth, (user) => {
  syncAuthShell(user);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('wordpuzz-auth-changed', { detail: { user } }));
  }
});

if (typeof window !== "undefined") {
  window.wordPuzzFirebaseAuth = {
    auth,
    authReady,
    ensureAnonymousSession,
    syncAnonymousSession,
    syncAuthShell,
    onAuthStateChanged,
    signOut
  };

  window.dispatchEvent(new Event('wordpuzz-auth-ready'));
}

export {
  auth,
  authReady,
  browserLocalPersistence,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  ensureAnonymousSession,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  syncAnonymousSession,
  syncAuthShell,
  setPersistence,
  updateProfile
};