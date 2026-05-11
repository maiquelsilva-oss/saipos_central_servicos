/**
 * Password Recovery (OTP Code) Template - Saipos
 */
import { emailStyles } from './email-base.js';

export const getResetContent = (data) => {
    return `
        <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: ${emailStyles.darkColor}; font-size: 24px; margin-bottom: 8px; font-weight: 700;">Código de Acesso</h2>
            <p style="font-size: 16px; color: #64748b; margin: 0;">Olá. Use o código abaixo para acessar sua conta Saipos com segurança.</p>
        </div>

        <div style="background-color: #f8fafc; border: 2px dashed ${emailStyles.brandColor}; border-radius: 12px; padding: 30px; margin-bottom: 30px; text-align: center;">
            <span style="font-family: monospace; font-size: 42px; font-weight: bold; letter-spacing: 10px; color: ${emailStyles.darkColor};">
                ${data.code}
            </span>
        </div>

        <p style="font-size: 14px; color: #475569; margin-bottom: 30px; text-align: center;">
            Este código é temporário e expira em 15 minutos. <br>
            <strong>Não compartilhe este código com ninguém.</strong>
        </p>

        <div style="text-align: center; margin-bottom: 20px;">
            <p style="font-size: 13px; color: #94a3b8;">
                Se você não solicitou este código, pode ignorar este e-mail.
            </p>
        </div>
    `;
};
