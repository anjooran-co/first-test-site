import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

// DOM elements
const configBanner = document.getElementById("config-banner");
const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");

const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authSubtitle = document.getElementById("auth-subtitle");
const nameGroup = document.getElementById("name-group");
const displayNameInput = document.getElementById("display-name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authError = document.getElementById("auth-error");
const submitBtn = document.getElementById("submit-btn");
const toggleText = document.getElementById("toggle-text");
const toggleModeBtn = document.getElementById("toggle-mode-btn");

const userGreeting = document.getElementById("user-greeting");
const userEmail = document.getElementById("user-email");
const userUid = document.getElementById("user-uid");
const noteForm = document.getElementById("note-form");
const userNoteInput = document.getElementById("user-note");
const noteStatus = document.getElementById("note-status");
const logoutBtn = document.getElementById("logout-btn");

let isSignUpMode = false;
let auth = null;
let db = null;

function showError(message) {
  authError.textContent = message;
  authError.classList.remove("hidden");
}

function clearError() {
  authError.textContent = "";
  authError.classList.add("hidden");
}

function setAuthMode(signUp) {
  isSignUpMode = signUp;
  clearError();

  if (signUp) {
    authTitle.textContent = "Create an account";
    authSubtitle.textContent = "Sign up with your email and password";
    nameGroup.classList.remove("hidden");
    submitBtn.textContent = "Sign Up";
    toggleText.textContent = "Already have an account?";
    toggleModeBtn.textContent = "Sign In";
    passwordInput.autocomplete = "new-password";
  } else {
    authTitle.textContent = "Welcome back";
    authSubtitle.textContent = "Sign in to your account";
    nameGroup.classList.add("hidden");
    submitBtn.textContent = "Sign In";
    toggleText.textContent = "Don't have an account?";
    toggleModeBtn.textContent = "Sign Up";
    passwordInput.autocomplete = "current-password";
  }
}

toggleModeBtn.addEventListener("click", () => {
  setAuthMode(!isSignUpMode);
});

// Initialize Firebase only if configured
if (!isFirebaseConfigured()) {
  configBanner.classList.remove("hidden");
  submitBtn.disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      authSection.classList.add("hidden");
      dashboardSection.classList.remove("hidden");
      userGreeting.textContent = user.displayName
        ? `Hello, ${user.displayName}`
        : "Signed in";
      userEmail.textContent = user.email;
      userUid.textContent = user.uid;

      // Load user's saved note from Firestore
      try {
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists() && snap.data().note) {
          userNoteInput.value = snap.data().note;
        } else {
          userNoteInput.value = "";
        }
      } catch (err) {
        console.error("Failed to load user document:", err);
      }
    } else {
      dashboardSection.classList.add("hidden");
      authSection.classList.remove("hidden");
      authForm.reset();
      clearError();
    }
  });
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!auth) return;

  clearError();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const displayName = displayNameInput.value.trim();

  if (!email || !password) {
    showError("Please enter both email and password.");
    return;
  }

  submitBtn.disabled = true;

  try {
    if (isSignUpMode) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName) {
        await updateProfile(cred.user, { displayName });
      }
      // Create initial user document in Firestore
      await setDoc(doc(db, "users", cred.user.uid), {
        email: cred.user.email,
        displayName: displayName || "",
        note: "",
        createdAt: serverTimestamp()
      });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
  } catch (err) {
    showError(err.message.replace("Firebase: ", ""));
  } finally {
    submitBtn.disabled = false;
  }
});

noteForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!auth?.currentUser || !db) return;

  noteStatus.classList.add("hidden");
  const note = userNoteInput.value;

  try {
    await setDoc(
      doc(db, "users", auth.currentUser.uid),
      {
        email: auth.currentUser.email,
        note,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    noteStatus.textContent = "Saved to Firestore!";
    noteStatus.classList.remove("hidden");
  } catch (err) {
    console.error("Failed to save note:", err);
  }
});

logoutBtn.addEventListener("click", async () => {
  if (!auth) return;
  await signOut(auth);
});
