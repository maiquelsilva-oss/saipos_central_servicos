/**
 * Welcome Email Template - Saipos
 */
import { emailStyles } from './email-base.js';

export const getWelcomeContent = (data) => {
    return `
        <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: ${emailStyles.darkColor}; font-size: 24px; margin-bottom: 8px; font-weight: 700;">Bem-vindo ao Time!</h2>
            <p style="font-size: 16px; color: #64748b; margin: 0;">Olá, ${data.nome}. Seu acesso ao portal Saipos foi criado.</p>
        </div>

        <div style="background-color: #fcfcfd; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 25px; margin-bottom: 30px;">
            <h3 style="margin-top: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: #94a3b8; margin-bottom: 15px; text-align: center;">Credenciais de Acesso</h3>
            
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Perfil:</td>
                    <td style="padding: 8px 0; color: ${emailStyles.darkColor}; font-weight: 600; text-align: right;">${data.nivel}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Área:</td>
                    <td style="padding: 8px 0; color: ${emailStyles.darkColor}; font-weight: 600; text-align: right;">${data.area || '-'}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Gestor:</td>
                    <td style="padding: 8px 0; color: ${emailStyles.brandColor}; font-weight: 600; text-align: right;">${data.gestorNome || 'Gestor Master'}</td>
                </tr>
            </table>
        </div>

        <p style="font-size: 15px; color: #475569; margin-bottom: 30px; text-align: center;">
            Para realizar seu primeiro acesso e configurar sua senha, clique no botão seguro abaixo:
        </p>

        <div style="text-align: center; margin-bottom: 20px;">
            <a href="${window.location.origin}/projeto_compras/public/login.html" 
               style="background-color: ${emailStyles.brandColor}; color: #ffffff; padding: 18px 45px; text-decoration: none; border-radius: 10px; font-weight: bold; font-size: 16px; display: inline-block;">
                Ativar Minha Conta
            </a>
        </div>
    `;
};
