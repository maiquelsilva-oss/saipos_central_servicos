/**
 * Theme Loader - Saipos
 * Responsibility: Apply saved theme immediately to prevent FOUC.
 * This script should be loaded in the <head> of all pages.
 */

(function() {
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
            '--bg-primary': '#020617',
            '--bg-glass': 'rgba(15, 23, 42, 0.8)',
            '--text-primary': '#f1f5f9',
            '--text-secondary': '#94a3b8',
            '--accent-primary': '#f26522',
            '--accent-secondary': '#0ea5e9',
            '--border-glass': 'rgba(242, 101, 34, 0.1)',
            '--card-bg': '#0f172a'
        }
    };

    const savedTheme = localStorage.getItem('saipos_theme') || 'saipos';
    const theme = themes[savedTheme];

    if (theme) {
        const root = document.documentElement;
        for (const [variable, value] of Object.entries(theme)) {
            root.style.setProperty(variable, value);
        }
    }
})();
