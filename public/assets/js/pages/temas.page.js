/**
 * Themes Manager - Saipos
 * Responsibility: Apply presets and manage CSS Variables.
 */

const themes = {
    light: {
        '--bg-primary': '#ffffff',
        '--bg-glass': 'rgba(255, 255, 255, 0.7)',
        '--text-primary': '#1e293b',
        '--text-secondary': '#64748b',
        '--accent-primary': '#3b82f6',
        '--border-glass': 'rgba(0, 0, 0, 0.05)',
        '--card-bg': '#ffffff'
    },
    dark: {
        '--bg-primary': '#0f172a',
        '--bg-glass': 'rgba(30, 41, 59, 0.7)',
        '--text-primary': '#f8fafc',
        '--text-secondary': '#94a3b8',
        '--accent-primary': '#38bdf8',
        '--border-glass': 'rgba(255, 255, 255, 0.05)',
        '--card-bg': '#1e293b'
    },
    saipos: {
        '--bg-primary': '#020617', // Base Mirtilo Escura
        '--bg-glass': 'rgba(15, 23, 42, 0.8)',
        '--text-primary': '#f1f5f9', // Vanilla
        '--text-secondary': '#94a3b8',
        '--accent-primary': '#f26522', // Tangerina Saipos
        '--accent-secondary': '#0ea5e9', // Curaçao
        '--border-glass': 'rgba(242, 101, 34, 0.1)',
        '--card-bg': '#0f172a'
    }
};

export const applyTheme = (themeName) => {
    const theme = themes[themeName];
    if (!theme) return;

    const root = document.documentElement;
    Object.entries(theme).forEach(([variable, value]) => {
        root.style.setProperty(variable, value);
    });

    localStorage.setItem('saipos_theme', themeName);
    console.log(`🎨 Tema aplicado: ${themeName}`);
};

// Auto-load theme
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('saipos_theme') || 'saipos';
    applyTheme(savedTheme);
});
