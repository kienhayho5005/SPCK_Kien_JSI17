const firebaseConfig = {
  apiKey: "AIzaSyDumOMozBDVWPROTl1esUmloYGVSBH1nic",
  authDomain: "jsi17-coffee-managment-v1.firebaseapp.com",
  projectId: "jsi17-coffee-managment-v1",
  storageBucket: "jsi17-coffee-managment-v1.firebasestorage.app",
  messagingSenderId: "260404118937",
  appId: "1:260404118937:web:a5e7bf529746b590bd3f08",
  measurementId: "G-42D3Y2Z7RH",
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

console.log(auth);
