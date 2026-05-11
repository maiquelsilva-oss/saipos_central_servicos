/* 
   Firebase App Initializer
   Responsibility: Initialize the core Firebase application instance.
*/
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
import { firebaseConfig } from "../config/firebase.config.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);

console.log("Firebase App Initialized.");

export { app };
