import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";
export const firebaseConfig = { apiKey:"AIzaSyDdTdwPGcmUex6nNnwwiIAeo9JzT74w5E8", authDomain:"alex-509.firebaseapp.com", projectId:"alex-509", storageBucket:"alex-509.firebasestorage.app", messagingSenderId:"155515136486", appId:"1:155515136486:web:12082627e1910957964e27", measurementId:"G-1L5M2VBFT6" };
export const app = initializeApp(firebaseConfig);
if (typeof window !== "undefined") isSupported().then(ok => { if(ok) getAnalytics(app); }).catch(()=>{});
