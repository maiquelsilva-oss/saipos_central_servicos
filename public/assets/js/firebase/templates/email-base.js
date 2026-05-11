/**
 * Saipos Email Base Layout
 * Centralizes branding, logo and common styles.
 */

const brandColor = '#f26522'; // Laranja Saipos
const darkColor = '#2d1b54';  // Roxo Saipos
// Logo Vertical + Slogan oficial hospedado
const logoUrl = 'https://i.ibb.co/Z1JZxCw8/Logo-Vertical-Slogan.png';

export const getEmailWrapper = (content) => {
    return `
        <div style="background-color: #f8fafc; padding: 40px 20px; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); border: 1px solid #eef2f7;">
                <!-- Header with Logo -->
                <div style="padding: 40px 40px 20px 40px; text-align: center;">
                    <img src="${logoUrl}" alt="Saipos" style="width: 160px; height: auto;">
                </div>
                
                <!-- Main Content Slot -->
                <div style="padding: 0 40px 40px 40px; color: #334155; line-height: 1.6;">
                    ${content}
                </div>
            </div>
            
            <!-- Minimalist Footer -->
            <div style="max-width: 600px; margin: 20px auto; text-align: center; color: #94a3b8; font-size: 11px;">
                Esta é uma mensagem automática do sistema de gestão Saipos.
            </div>
        </div>
    `;
};

export const emailStyles = {
    brandColor,
    darkColor
};
