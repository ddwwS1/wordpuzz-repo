import {
  GoogleAuthProvider,
  auth,
  createUserWithEmailAndPassword,
  ensureAnonymousSession,
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile
} from './firebase-auth.js';

const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const signupForm = document.getElementById('signup-form');
const signupName = document.getElementById('signup-name');
const signupEmail = document.getElementById('signup-email');
const signupPassword = document.getElementById('signup-password');
const googleButton = document.getElementById('google-login');
const anonButton = document.getElementById('anon-login');
const resetButton = document.getElementById('auth-reset-password');
const currentUserEl = document.getElementById('auth-current-user');
const statusEl = document.getElementById('auth-status');

if (!loginForm || !loginEmail || !loginPassword || !signupForm || !signupName || !signupEmail || !signupPassword || !googleButton || !anonButton || !resetButton || !currentUserEl || !statusEl) {
  throw new Error('Auth page is missing required elements.');
}

function setStatus(message) {
  statusEl.textContent = message;
}

function updateCurrentUser(user) {
  if (!user) {
    currentUserEl.textContent = 'No user signed in yet.';
    return;
  }

  currentUserEl.textContent = user.displayName
    ? `Signed in as ${user.displayName}${user.email ? ` (${user.email})` : ''}`
    : user.email
      ? `Signed in as ${user.email}`
      : 'Signed in anonymously.';
}

async function handleLogin(event) {
  event.preventDefault();

  try {
    await signInWithEmailAndPassword(auth, loginEmail.value.trim(), loginPassword.value);
    setStatus('Logged in successfully. Redirecting...');
    window.setTimeout(() => {
      window.location.href = 'profile.html';
    }, 500);
  } catch (error) {
    setStatus(error?.message || 'Could not log in.');
  }
}

async function handleSignup(event) {
  event.preventDefault();

  try {
    const credential = await createUserWithEmailAndPassword(auth, signupEmail.value.trim(), signupPassword.value);
    if (signupName.value.trim()) {
      await updateProfile(credential.user, { displayName: signupName.value.trim().slice(0, 28) });
    }
    setStatus('Account created. Redirecting...');
    window.setTimeout(() => {
      window.location.href = 'profile.html';
    }, 500);
  } catch (error) {
    setStatus(error?.message || 'Could not create account.');
  }
}

googleButton.addEventListener('click', async () => {
  try {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    setStatus('Signed in with Google. Redirecting...');
    window.setTimeout(() => {
      window.location.href = 'profile.html';
    }, 500);
  } catch (error) {
    if (error?.code === 'auth/popup-blocked' || error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/unauthorized-domain' || error?.code === 'auth/operation-not-supported-in-this-environment') {
      try {
        const provider = new GoogleAuthProvider();
        setStatus('Opening Google sign-in...');
        await signInWithRedirect(auth, provider);
        return;
      } catch (redirectError) {
        setStatus(redirectError?.message || 'Google redirect sign-in failed.');
        return;
      }
    }

    setStatus(error?.message || 'Google sign-in failed. Check that Google is enabled in Firebase Auth and open the site on localhost.');
  }
});

anonButton.addEventListener('click', async () => {
  try {
    await ensureAnonymousSession();
    setStatus('Continuing anonymously. Redirecting...');
    window.setTimeout(() => {
      window.location.href = 'index.html';
    }, 500);
  } catch (error) {
    setStatus(error?.message || 'Could not continue anonymously.');
  }
});

resetButton.addEventListener('click', async () => {
  const email = loginEmail.value.trim() || signupEmail.value.trim();

  if (!email) {
    setStatus('Enter an email address first.');
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    setStatus(`Password reset email sent to ${email}.`);
  } catch (error) {
    setStatus(error?.message || 'Could not send password reset email.');
  }
});

loginForm.addEventListener('submit', handleLogin);
signupForm.addEventListener('submit', handleSignup);

onAuthStateChanged(auth, (user) => {
  updateCurrentUser(user);
  if (user) {
    setStatus('Already signed in.');
  }
});

getRedirectResult(auth)
  .then((result) => {
    if (result?.user) {
      setStatus('Signed in with Google. Redirecting...');
      window.setTimeout(() => {
        window.location.href = 'profile.html';
      }, 500);
    }
  })
  .catch((error) => {
    if (error?.code && error.code !== 'auth/no-auth-event') {
      setStatus(error.message || 'Google sign-in failed after redirect.');
    }
  });

window.addEventListener('wordpuzz-auth-changed', (event) => {
  updateCurrentUser(event.detail?.user || null);
});

updateCurrentUser(auth.currentUser);