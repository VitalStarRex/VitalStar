import { auth, setBusy } from "./helpers.js";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { app } from "./core.js";

/* =========================================
   PAGE: auth
========================================= */

/* =========================================
   VITALTASKS: SIGN IN / CREATE ACCOUNT
   Shown whenever nobody is signed in. After a successful sign-in the
   router notices on its own and opens the tasks page.
========================================= */


export function authMessage(error) {
  switch (error && error.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Wrong email or password.";
    case "auth/invalid-email":
      return "That email does not look right.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in.";
    case "auth/weak-password":
      return "Choose a password with at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Cannot reach the server. Check your internet.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export async function renderAuth(ctx) {
  const { app } = ctx;
  let mode = "signin";

  function draw() {
    const isSignIn = mode === "signin";

    app.innerHTML = `
      <div class="vt-card">
        <h1 class="vt-h1">${isSignIn ? "Welcome back" : "Create your account"}</h1>
        <p class="vt-muted">Post small tasks, complete them and get paid.</p>

        <form id="auth-form" novalidate>
          <label class="vt-label" for="auth-email">Email</label>
          <input class="vt-input" id="auth-email" type="email" autocomplete="email" inputmode="email" required>

          <label class="vt-label" for="auth-pass">Password</label>
          <input class="vt-input" id="auth-pass" type="password"
                 autocomplete="${isSignIn ? "current-password" : "new-password"}" required>

          <div class="vt-error" id="auth-error" role="alert"></div>

          <button class="vt-btn vt-block" type="submit">${isSignIn ? "Sign in" : "Create account"}</button>
        </form>

        <div class="vt-actions">
          <button class="vt-link" type="button" id="auth-switch">
            ${isSignIn ? "New here? Create an account" : "Have an account? Sign in"}
          </button>
          ${isSignIn ? `<button class="vt-link" type="button" id="auth-reset">Forgot password?</button>` : ""}
        </div>
      </div>`;

    const form = app.querySelector("#auth-form");
    const email = app.querySelector("#auth-email");
    const pass = app.querySelector("#auth-pass");
    const error = app.querySelector("#auth-error");
    const button = form.querySelector("button[type=submit]");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      error.textContent = "";

      const emailValue = email.value.trim();

      if (!emailValue || !pass.value) {
        error.textContent = "Enter your email and password.";
        return;
      }

      setBusy(button, true, isSignIn ? "Signing in..." : "Creating...");

      try {
        if (isSignIn) {
          await signInWithEmailAndPassword(auth, emailValue, pass.value);
        } else {
          await createUserWithEmailAndPassword(auth, emailValue, pass.value);
        }
        // The router reacts to the new sign-in by itself.
      } catch (err) {
        error.textContent = authMessage(err);
        setBusy(button, false);
      }
    });

    app.querySelector("#auth-switch").addEventListener("click", () => {
      mode = isSignIn ? "signup" : "signin";
      draw();
    });

    const reset = app.querySelector("#auth-reset");

    if (reset) {
      reset.addEventListener("click", async () => {
        const emailValue = email.value.trim();
        error.style.color = "";

        if (!emailValue) {
          error.textContent = "Type your email above first.";
          return;
        }

        try {
          await sendPasswordResetEmail(auth, emailValue);
          error.style.color = "var(--green)";
          error.textContent = `If ${emailValue} has an account, a reset link is on its way.`;
        } catch (err) {
          error.textContent = authMessage(err);
        }
      });
    }
  }

  draw();
}

/* =========================================
   TASK TYPES, PROOF TYPES AND SMALL EXTRAS
   Rewards come from your price list. Edit the numbers here.
   (Snapchat "Story View" had no price, so it is set to 20.)
========================================= */
