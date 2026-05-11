/* 
   Firebase Email Service (Modular Orchestrator)
   Manages sending while delegating layout to specialized templates.
*/
import { db } from "./firebase.firestore.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js";

// Templates Imports
import { getEmailWrapper } from "./templates/email-base.js";
import { getWelcomeContent } from "./templates/welcome.template.js";
import { getResetContent } from "./templates/reset-password.template.js";

const MAIL_COLLECTION = 'mail';

/**
 * Sends a modularized system email.
 * @param {string} to - Recipient
 * @param {string} subject - Subject line
 * @param {object} data - Template specific data
 * @param {string} type - Template type (welcome, reset, etc)
 */
export const sendSystemEmail = async (to, subject, data, type = 'welcome') => {
    try {
        let content = '';

        // Select the appropriate template content
        switch (type) {
            case 'welcome':
                content = getWelcomeContent(data);
                break;
            case 'reset':
                content = getResetContent(data);
                break;
            default:
                content = `<p style="text-align:center;">${data.message || 'Nova notificação Saipos.'}</p>`;
        }

        // Wrap the content in the base Saipos layout
        const fullHtml = getEmailWrapper(content);
        
        const mailRef = collection(db, MAIL_COLLECTION);
        await addDoc(mailRef, {
            to: to,
            message: {
                subject: subject,
                html: fullHtml,
            },
            delivery: {
                startTime: serverTimestamp(),
                state: 'PENDING'
            }
        });

        console.log(`✉️ E-mail Modular (${type}) enfileirado para: ${to}`);
        return true;
    } catch (error) {
        console.error("Erro no serviço de e-mail modular:", error);
        return false;
    }
};
