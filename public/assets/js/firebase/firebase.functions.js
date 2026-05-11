/* 
   Firebase Functions Service
   Responsibility: Call backend cloud functions.
*/
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-functions.js";
import { app } from "./firebase.app.js";

const functions = getFunctions(app, "us-central1");

/**
 * Call the reset password cloud function
 * @param {string} email 
 * @param {string} token 
 * @param {string} newPassword 
 */
export const resetUserPassword = async (email, token, newPassword) => {
    const resetFn = httpsCallable(functions, 'resetUserPassword');
    try {
        const result = await resetFn({ email, token, newPassword });
        return result.data;
    } catch (error) {
        console.error("Functions: Erro ao chamar resetPassword:", error);
        throw error;
    }
};
