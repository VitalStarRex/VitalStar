import { auth } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

onAuthStateChanged(auth, (user) => {

  // Add data-no-redirect to a page's <body> to let visitors stay on it
  if (!user && !document.body.hasAttribute("data-no-redirect")) {
    window.location.href = "login.html";
  }

});