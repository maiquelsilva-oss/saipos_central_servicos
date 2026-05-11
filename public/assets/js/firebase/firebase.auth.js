/* 
   Firebase Auth Service
   Responsibility: Manage authentication processes (login, logout, state).
*/
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    onAuthStateChanged, 
    signOut,
    sendPasswordResetEmail,
    signInAnonymously,
    deleteUser,
    createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
import { app } from "./firebase.app.js";
import { firebaseConfig } from "../config/firebase.config.js";

const auth = getAuth(app);

// Secondary app instance for management (prevents admin logout)
const managementApp = initializeApp(firebaseConfig, "ManagementApp");
const managementAuth = getAuth(managementApp);

/**
 * Register a new user without affecting the current session
 */
export const registerNewUser = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(managementAuth, email, password);
        // Desloga o usuário da instância de gerenciamento imediatamente
        await signOut(managementAuth);
        return userCredential.user;
    } catch (error) {
        console.error("Auth: Erro ao registrar usuário:", error);
        throw error;
    }
};

/**
 * Login function for Administrators
 */
export const loginAdmin = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
};

/**
 * Reset password function
 */
export const resetPassword = (email) => {
    return sendPasswordResetEmail(auth, email);
};

/**
 * Anonymous login for guest actions (like reset password)
 */
export const loginAnonymously = () => {
    return signInAnonymously(auth);
};

/**
 * Delete the current authenticated user (useful for cleaning up anonymous accounts)
 */
export const deleteCurrentUser = () => {
    if (auth.currentUser) {
        return deleteUser(auth.currentUser);
    }
    return Promise.resolve();
};

/**
 * Global Auth State Observer
 */
export const observeAuthState = (callback) => {
    onAuthStateChanged(auth, callback);
};

/**
 * Logout function
 */
export const logout = () => {
    return signOut(auth);
};

export { auth };

