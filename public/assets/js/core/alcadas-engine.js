import { getDocument } from '../firebase/firebase.firestore.js';

/**
 * Define quem são os aprovadores necessários para uma requisição
 * @param {number} valor Total da requisição
 * @param {string} moeda Moeda da operação (BRL, USD, EUR)
 * @returns {Promise<Array>} Lista de IDs de aprovadores
 */
export async function getAprovadoresNecessarios(valor, moeda) {
    try {
        const config = await getDocument('/matriz_alcadas', 'config');
        if (!config) return [];

        const campoMoeda = `niveis_${moeda.toLowerCase()}`;
        const niveis = config[campoMoeda] || [];

        // Filtra o nível que engloba o valor solicitado
        const nivelApropriado = niveis.find(n => valor >= n.min && valor <= n.max);

        if (nivelApropriado && nivelApropriado.aprovadores) {
            return nivelApropriado.aprovadores;
        }

        return [];
    } catch (error) {
        console.error("❌ [Engine Alçadas] Erro ao calcular aprovadores:", error);
        return [];
    }
}
