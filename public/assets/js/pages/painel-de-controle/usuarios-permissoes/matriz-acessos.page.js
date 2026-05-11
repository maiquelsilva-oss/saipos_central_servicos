/* 
   Matriz de Acessos Page Orchestrator - Direct Permissions Management
*/
import { getAllDocuments, updateDocument } from '../../../firebase/firebase.firestore.js';
import { observeAuthState } from '../../../firebase/firebase.auth.js';

const PERMISSIONS_COLLECTION = 'permissoes_de_acessos'; 

const MODULES = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'solicitacoes', label: 'Solicitações' },
    { id: 'aprovacoes', label: 'Aprovações' },
    { id: 'fornecedores', label: 'Fornecedores' },
    { id: 'configuracoes', label: 'Configurações' }
];

let permissions = [];
let localChanges = {}; 

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('matrix-container');
    const btnSave = document.getElementById('btn-save-all');

    observeAuthState(async (user) => {
        if (user) {
            loadMatrixData();
        } else {
            window.location.href = '../../login.html';
        }
    });

    async function loadMatrixData() {
        container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Sincronizando perfis de acesso...</p></div>`;
        try {
            // Busca apenas a coleção de permissões
            permissions = await getAllDocuments(PERMISSIONS_COLLECTION);
            
            // Ordena alfabeticamente pelo ID (ou nome)
            permissions.sort((a, b) => a.id.localeCompare(b.id));

            renderMatrix(container, permissions);
        } catch (error) {
            console.error("Matriz: Erro no carregamento:", error);
            container.innerHTML = `<div style="text-align: center; padding: 3rem; color: var(--accent-error);"><p>Erro ao conectar ao banco.</p></div>`;
        }
    }

    function renderMatrix(target, permissionsData) {
        if (!permissionsData.length) {
            target.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Nenhum perfil de acesso encontrado no banco.</p></div>`;
            return;
        }

        let html = `
            <table class="premium-table matrix-table" style="margin-bottom: 0;">
                <thead>
                    <tr>
                        <th rowspan="2" class="role-name">PERFIL DE ACESSO</th>
                        ${MODULES.map(m => `
                            <th colspan="2" class="module-group-header">${m.label}</th>
                        `).join('')}
                    </tr>
                    <tr>
                        ${MODULES.map(m => `
                            <th class="sub-header">👁️ Vis.</th>
                            <th class="sub-header">✏️ Edi.</th>
                        `).join('')}
                    </tr>
                </thead>
                <tbody>
        `;

        permissionsData.forEach(entry => {
            // Prioriza alterações locais (pendentes) sobre os dados do banco
            const roleState = localChanges[entry.id] || entry;
            const modulos = roleState.modulos || {};
            const displayName = entry.nome || entry.id.charAt(0).toUpperCase() + entry.id.slice(1);
            
            html += `
                <tr>
                    <td class="role-name">${displayName}</td>
                    ${MODULES.map(mod => {
                        const config = modulos[mod.id] || { visualizar: false, editar: false };
                        return `
                            <td>
                                <label class="switch">
                                    <input type="checkbox" 
                                           onchange="handleToggle('${entry.id}', '${mod.id}', 'visualizar', this.checked)"
                                           ${config.visualizar ? 'checked' : ''}>
                                    <span class="slider"></span>
                                </label>
                            </td>
                            <td>
                                <label class="switch">
                                    <input type="checkbox" 
                                           onchange="handleToggle('${entry.id}', '${mod.id}', 'editar', this.checked)"
                                           ${config.editar ? 'checked' : ''}>
                                    <span class="slider"></span>
                                </label>
                            </td>
                        `;
                    }).join('')}
                </tr>
            `;
        });

        html += `</tbody></table>`;
        target.innerHTML = html;
    }

    window.handleToggle = (roleId, moduleId, action, isChecked) => {
        // Inicializa o estado local para este perfil se não existir
        if (!localChanges[roleId]) {
            const dbEntry = permissions.find(p => p.id === roleId);
            localChanges[roleId] = JSON.parse(JSON.stringify(dbEntry)); // Deep clone
            delete localChanges[roleId].id;
        }

        if (!localChanges[roleId].modulos[moduleId]) {
            localChanges[roleId].modulos[moduleId] = { visualizar: false, editar: false };
        }

        localChanges[roleId].modulos[moduleId][action] = isChecked;
        console.log(`Update: ${roleId} -> ${moduleId}.${action} = ${isChecked}`);
    };

    if (btnSave) {
        btnSave.addEventListener('click', async () => {
            const keys = Object.keys(localChanges);
            if (keys.length === 0) {
                alert("Nenhuma alteração pendente.");
                return;
            }

            btnSave.disabled = true;
            btnSave.textContent = "Gravando...";

            try {
                const savePromises = keys.map(roleId => {
                    const data = localChanges[roleId];
                    return updateDocument(PERMISSIONS_COLLECTION, roleId, data);
                });

                await Promise.all(savePromises);
                alert("Perfis de acesso atualizados com sucesso!");
                localChanges = {};
                loadMatrixData(); 
            } catch (error) {
                console.error("Matriz: Erro ao salvar:", error);
                alert("Erro ao gravar alterações. Verifique o console.");
            } finally {
                btnSave.disabled = false;
                btnSave.textContent = "Salvar Matriz";
            }
        });
    }
});
