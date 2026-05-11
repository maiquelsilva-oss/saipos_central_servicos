import { getAllDocuments } from '../firebase/firebase.firestore.js';

/**
 * Busca itens no catálogo global (Firestore) com diagnóstico de caminho
 * @param {string} query Texto da busca
 * @param {string} tipoSolicitado 'material' ou 'servico'
 * @returns {Promise<Array>} Lista de objetos encontrados
 */
export async function searchCatalog(query, tipoSolicitado) {
    try {
        console.log(`🔍 [Catalog] Buscando: "${query}" | Categoria: ${tipoSolicitado}`);
        
        // Tentamos o caminho estruturado primeiro
        let allItems = await getAllDocuments('cadastros_global/produtos_servicos/itens');
        
        // Se não encontrar nada, tentamos um caminho mais simples (comum em migrações)
        if (allItems.length === 0) {
            console.warn("⚠️ [Catalog] Caminho estruturado vazio. Tentando 'produtos'...");
            allItems = await getAllDocuments('produtos');
        }

        console.log(`📊 [Catalog] Total de itens recuperados do banco: ${allItems.length}`);

        if (allItems.length === 0) {
            console.error("❌ [Catalog] NENHUM item encontrado em nenhuma coleção. Verifique o nome da coleção no Firestore.");
            return getMockData(query, tipoSolicitado); // Retorna mock para não travar a UI
        }

        const filtered = allItems.filter(item => {
            // Normaliza o tipo para comparação
            const itemTipo = (item.tipo || '').toLowerCase();
            const alvo = tipoSolicitado === 'material' ? 'produto' : 'servico';
            
            const matchTipo = (itemTipo === alvo || itemTipo === 'material' || itemTipo === tipoSolicitado);
            const matchNome = (item.nome || '').toLowerCase().includes(query.toLowerCase());
            
            return matchTipo && matchNome;
        });

        console.log(`✅ [Catalog] Filtro aplicado. Itens encontrados: ${filtered.length}`);
        return filtered.slice(0, 10);

    } catch (error) {
        console.error("❌ [Catalog] Erro crítico na busca:", error);
        return getMockData(query, tipoSolicitado);
    }
}

function getMockData(query, tipo) {
    // Mantenho o mock para que o usuário consiga testar a interface mesmo com erro de banco
    const mocks = {
        material: [
            { nome: "01 Caixa Organizadora Transparente 30L", unidade: "UN", id: "m1", grupo: "Suprimentos", tipo: "produto", ncm: "39249000" },
            { nome: "Notebook Dell Vostro", unidade: "UN", id: "m2", grupo: "Hardware", tipo: "produto" }
        ],
        servico: [
            { nome: "Manutenção de Ar Condicionado", unidade: "SV", id: "s1", grupo: "Manutenção", tipo: "servico" }
        ]
    };
    return (mocks[tipo] || []).filter(i => i.nome.toLowerCase().includes(query.toLowerCase()));
}
