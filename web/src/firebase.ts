import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAXo3HZUkwwT9wwIQBaOaeXrwkikkLzTgM",
  authDomain: "idkmedia-4553d.firebaseapp.com",
  projectId: "idkmedia-4553d",
  storageBucket: "idkmedia-4553d.firebasestorage.app",
  messagingSenderId: "66841360084",
  appId: "1:66841360084:web:52b99230aaa27dd4176d41",
  measurementId: "G-MPPFJ3J2YT"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// 🔥 PROXY PARA CUBA: Redirigir tráfico de Firebase a Render
auth.config.apiHost = 'idkfree.onrender.com/api/proxy/firebase';
auth.config.tokenApiHost = 'idkfree.onrender.com/api/proxy/firebase-token';
auth.config.secureTokenApiHost = 'idkfree.onrender.com/api/proxy/firebase-token';

export const googleProvider = new GoogleAuthProvider();
