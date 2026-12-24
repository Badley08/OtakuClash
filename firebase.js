// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDWgZcFD0zgAClhegrmJ4inLE_Esx04lu0",
  authDomain: "otakuclash-7c495.firebaseapp.com",
  projectId: "otakuclash-7c495",
  storageBucket: "otakuclash-7c495.firebasestorage.app",
  messagingSenderId: "860769634118",
  appId: "1:860769634118:web:588d4beeed5a219f3b8747",
  measurementId: "G-2SZ5JVQ3T5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);