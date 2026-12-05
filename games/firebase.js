// VitalStar Games - shared Firebase setup (project: vitalstargames)
// Load the Firebase "compat" scripts BEFORE this file.
const firebaseConfig = {
  apiKey: "AIzaSyAvkpeMcgoJ6k7n_VergJnqvDNjgi681lc",
  authDomain: "vitalstargames.firebaseapp.com",
  databaseURL: "https://vitalstargames-default-rtdb.firebaseio.com",
  projectId: "vitalstargames",
  storageBucket: "vitalstargames.firebasestorage.app",
  messagingSenderId: "969606402370",
  appId: "1:969606402370:web:503ca884ac1b01f355b8db",
  measurementId: "G-K976QZ264N"
};

// Start Firebase only once
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
