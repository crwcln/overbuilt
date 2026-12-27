// npm install && npm run vendor  →  rebuilds vendor/firebase.js with only the parts the app uses
export { initializeApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, deleteUser, EmailAuthProvider, reauthenticateWithCredential, getIdToken, reload } from 'firebase/auth';
export { initializeFirestore, doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore/lite';
