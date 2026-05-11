import { observeAuthState } from '../../firebase/firebase.auth.js';
import { getAllDocuments } from '../../firebase/firebase.firestore.js';

// Elementos da UI
const statsValues = document.querySelectorAll('.stat-value');

async function init() {
    try {
        console.log("🚀 [Compras] Inicializando Central...");
        
        // No futuro, buscaremos os contadores reais das coleções:
        // 'requisicoes', 'cotacoes', 'pedidos'
        
        // Exemplo de como carregaremos os dados:
        // const requisicoes = await getAllDocuments('requisicoes');
        // updateStats(requisicoes);

    } catch (error) {
        console.error("❌ [Compras] Erro ao carregar central:", error);
    }
}

function updateStats(data) {
    // Lógica para atualizar os números no topo da página
}

// Proteção de Rota
observeAuthState((user) => {
    if (user) {
        init();
    } else {
        window.location.href = '../login.html';
    }
});
