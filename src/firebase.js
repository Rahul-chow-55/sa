import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Valid key check
const isKeyValid = (key) => key && key !== 'your_actual_api_key_here';

if (!isKeyValid(firebaseConfig.apiKey)) {
  console.warn("⚠️ Firebase API Key is missing or invalid. Please update your .env file.");
}

// Initialize Firebase
const app = isKeyValid(firebaseConfig.apiKey) 
  ? initializeApp(firebaseConfig) 
  : { 
      // dummy app object to avoid crashing but still show warnings
      options: {}, 
      name: '[DEFAULT]-Fallback' 
    };

// Initialize Services
const db = isKeyValid(firebaseConfig.apiKey) ? getFirestore(app) : null;
const auth = isKeyValid(firebaseConfig.apiKey) ? getAuth(app) : null;
const storage = isKeyValid(firebaseConfig.apiKey) ? getStorage(app) : null;

export { db, auth, storage };
