// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyBlnYU50VMEbO6NyxPbyvoG0H5CciCxLI4",
    authDomain: "ludomania-1a0d2.firebaseapp.com",
    projectId: "ludomania-1a0d2",
    storageBucket: "ludomania-1a0d2.firebasestorage.app",
    messagingSenderId: "148402974884",
    appId: "1:148402974884:web:b19738b1aa7e0074fbf631",
    measurementId: "G-DLVBGCVZLH"
};

// Telegram-пользователь Mini App; вне Telegram — null
const webApp = window.Telegram?.WebApp;
export const telegramUserId = (webApp?.initData && webApp.initDataUnsafe?.user?.id) || null;

// Инициализация Firebase. Имя приложения входит в ключ сохранённой сессии:
// у каждого Telegram-аккаунта на устройстве она своя и чужую не перетирает.
const app = telegramUserId
    ? initializeApp(firebaseConfig, `tg_${telegramUserId}`)
    : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db   = getFirestore(app);
// analytics пока не нужен — можно добавить потом
