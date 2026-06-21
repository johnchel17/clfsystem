import { initializeApp } from "firebase/app";
import {
  getDatabase,
  ref,
  set,
  get,
  onValue,
  query,
  orderByKey,
  limitToFirst,
  startAt,
  endAt,
  remove,
  push,
  update,
} from "firebase/database";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";

import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC3YsN6tP2GBIq-x324hCHcdYkPQ7vv-9A",
  authDomain: "christ-life-academy-foundation.firebaseapp.com",
  databaseURL: "https://christ-life-academy-foundation-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "christ-life-academy-foundation",
  storageBucket: "christ-life-academy-foundation.appspot.com",
  messagingSenderId: "493529987317",
  appId: "1:493529987317:web:b8cc42e73b78627df06dbc",
  measurementId: "G-02QCE7CYGY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const database = getDatabase(app);
const storage = getStorage();

export {
  auth,
  provider,
  onValue,
  signInWithPopup,
  signOut,
  database,
  set,
  get,
  query,
  orderByKey,
  limitToFirst,
  startAt,
  endAt,
  remove,
  getAuth,
  push,
  update,

  ref,
  

};