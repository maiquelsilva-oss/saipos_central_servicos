/**
 * Script de Migração de Dados - Saipos
 * Objetivo: Mover dados de 'configuracoes/matriz_de_alcadas' para a nova coleção 'matriz_de_alcadas'.
 */

import { getDocument, addDocument } from '../assets/js/firebase/firebase.firestore.js';

async function migrar() {
    console.log("🎬 Iniciando migração de alçadas...");

    try {
        // 1. Busca os dados no local antigo
        const docAntigo = await getDocument('configuracoes', 'matriz_de_alcadas');

        if (!docAntigo || !docAntigo.configuracoes_por_cargo) {
            console.log("❌ Nenhum dado antigo encontrado para migrar.");
            return;
        }

        const dados = docAntigo.configuracoes_por_cargo;
        const cargoIds = Object.keys(dados);

        console.log(`📦 Encontrados ${cargoIds.length} cargos para migrar.`);

        // 2. Loop para salvar na nova coleção
        for (const cargoId of cargoIds) {
            const payload = dados[cargoId];
            console.log(`⏳ Migrando cargo: ${payload.nomeCargo || cargoId}...`);

            await addDocument('matriz_de_alcadas', {
                ...payload,
                modificadoEm: new Date().toISOString()
            }, cargoId);
        }

        console.log("✅ MIGRAÇÃO CONCLUÍDA COM SUCESSO!");
        console.log("Agora você pode remover o documento 'matriz_de_alcadas' da coleção 'configuracoes' manualmente no console do Firebase.");

    } catch (error) {
        console.error("🚨 Erro durante a migração:", error);
    }
}

// Para rodar, basta chamar migrar() no console do navegador estando na página de matriz de alçadas
window.runMigration = migrar;
console.log("👉 Digite 'runMigration()' no console para iniciar a migração.");
