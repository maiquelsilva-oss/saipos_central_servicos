/* 
   Classificacoes Page Orchestrator - Unified Data Intelligence (Nested Pattern)
*/
import { getAllDocuments, addDocument, updateDocument, checkDuplicate } from '../../../firebase/firebase.firestore.js';
import { observeAuthState } from '../../../firebase/firebase.auth.js';

let currentGroups = [];
let currentSubgroups = [];
let currentOtherData = [];
let activeCollection = 'grupos_subgrupos';
let activeLabel = 'Hierarquia';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('classificacao-container');
    const modal = document.getElementById('modal-classificacao');
    const form = document.getElementById('form-classificacao');
    const searchInput = document.getElementById('search-classificacao');
    const totalCountSpan = document.getElementById('total-count');
    const tabButtons = document.querySelectorAll('.tab-btn');
    const btnAdd = document.getElementById('btn-add-item');
    
    // Evento do botão principal do topo
    if (btnAdd) {
        btnAdd.addEventListener('click', () => {
            if (activeCollection === 'grupos_subgrupos' || activeCollection === 'subgrupos') {
                openModal('grupos'); // Inicia pelo grupo ou abre seleção
            } else {
                openModal(activeCollection);
            }
        });
    }

    observeAuthState(async (user) => {
        if (user) {
            loadData();
        } else {
            window.location.href = 'login.html';
        }
    });

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCollection = btn.dataset.collection;
            activeLabel = btn.dataset.label;
            searchInput.value = '';
            loadData();
        });
    });

    async function loadData() {
        container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Carregando...</p></div>`;
        try {
            // SEMPRE carregamos os grupos primeiro pois eles são a base da hierarquia
            currentGroups = await getAllDocuments('grupos', 'nome');

            // Varredura Direta de Subgrupos (Sempre necessária para Hierarquia ou Aba Subgrupos)
            const subgroupPromises = currentGroups.map(grupo => 
                getAllDocuments(`grupos/${grupo.id}/subgrupos`, 'nome').then(subs => 
                    subs.map(s => ({ 
                        ...s, 
                        grupoId: grupo.id, 
                        grupoNome: grupo.nome,
                        parentPath: `grupos/${grupo.id}/subgrupos`
                    }))
                )
            );
            const subgroupResults = await Promise.all(subgroupPromises);
            currentSubgroups = subgroupResults.flat();
            currentSubgroups.sort((a, b) => (a.nome || "").localeCompare(b.nome || ""));

            if (activeCollection === 'grupos_subgrupos') {
                renderHierarchyView(currentGroups, currentSubgroups);
            } else if (activeCollection === 'subgrupos') {
                renderSimpleList(currentSubgroups);
            } else {
                // Outras coleções planas (Tipos, Unidades)
                currentOtherData = await getAllDocuments(activeCollection, 'nome');
                renderSimpleList(currentOtherData);
            }
        } catch (error) {
            console.error("Erro ao carregar dados:", error);
            container.innerHTML = `<div style="text-align: center; padding: 3rem; color: var(--accent-error);"><p>Erro de conexão.</p></div>`;
        }
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            if (activeCollection === 'grupos_subgrupos') {
                const filteredGroups = currentGroups.filter(g => g.nome.toLowerCase().includes(term));
                const filteredSubgroups = currentSubgroups.filter(s => 
                    s.nome.toLowerCase().includes(term) || 
                    (s.grupoNome && s.grupoNome.toLowerCase().includes(term))
                );
                renderHierarchyView(filteredGroups, filteredSubgroups);
            } else if (activeCollection === 'subgrupos') {
                const filtered = currentSubgroups.filter(s => 
                    s.nome.toLowerCase().includes(term) || 
                    (s.grupoNome && s.grupoNome.toLowerCase().includes(term))
                );
                renderSimpleList(filtered);
            } else {
                const filtered = currentOtherData.filter(item => item.nome.toLowerCase().includes(term));
                renderSimpleList(filtered);
            }
        });
    }

    function renderHierarchyView(groups, subgroups) {
        if (totalCountSpan) totalCountSpan.textContent = groups.length + subgroups.length;
        container.innerHTML = `
            <div style="display: grid; gap: var(--space-8);">
                <section>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
                        <h3 style="font-size: var(--font-size-lg); color: var(--accent-primary);">1. Grupos Mestres</h3>
                        <button onclick="openModal('grupos')" class="btn-edit-action" style="border-color: var(--accent-primary); color: var(--accent-primary);">+ Novo Grupo</button>
                    </div>
                    ${renderTable(groups, 'grupos')}
                </section>
                <hr style="border: 0; border-top: 1px solid var(--border-glass); margin: var(--space-4) 0;">
                <section>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
                        <h3 style="font-size: var(--font-size-lg); color: var(--accent-secondary);">2. Subgrupos Aninhados</h3>
                        <button onclick="openModal('subgrupos')" class="btn-edit-action" style="border-color: var(--accent-secondary); color: var(--accent-secondary);">+ Novo Subgrupo</button>
                    </div>
                    ${renderTable(subgroups, 'subgrupos', true)}
                </section>
            </div>
        `;
    }

    function renderSimpleList(data) {
        if (totalCountSpan) totalCountSpan.textContent = data.length;
        container.innerHTML = data.length > 0 ? renderTable(data, activeCollection, activeCollection === 'subgrupos') : `<p style="text-align:center; padding:3rem;">Nenhum item encontrado.</p>`;
    }

    window.openModal = (typeOrId, id = null) => {
        const title = document.getElementById('modal-title');
        const idInput = document.getElementById('item-id');
        const nomeInput = document.getElementById('item-nome');
        const groupSelectContainer = document.getElementById('group-select-container');
        const groupSelect = document.getElementById('item-grupo-pai');
        
        form.reset();
        clearError();
        groupSelectContainer.style.display = 'none';

        if (id) {
            const dataSet = typeOrId === 'grupos' ? currentGroups : (typeOrId === 'subgrupos' ? currentSubgroups : currentOtherData);
            const item = dataSet.find(d => d.id === id);
            title.textContent = `Editar ${typeOrId.slice(0, -1)}`;
            idInput.value = id;
            idInput.dataset.type = typeOrId;
            if (item) {
                nomeInput.value = item.nome;
                if (typeOrId === 'subgrupos') {
                    showGroupSelect(groupSelect, item.parentId || item.grupoId);
                    idInput.dataset.parentPath = item.parentPath;
                }
            }
        } else {
            title.textContent = `Novo ${typeOrId.slice(0, -1)}`;
            idInput.value = '';
            idInput.dataset.type = typeOrId;
            if (typeOrId === 'subgrupos') showGroupSelect(groupSelect);
        }

        modal.style.display = 'flex';
        nomeInput.focus();
    };

    function showGroupSelect(selectElement, selectedId = null) {
        const container = document.getElementById('group-select-container');
        container.style.display = 'block';
        selectElement.innerHTML = '<option value="">Selecione um Grupo...</option>' + 
            currentGroups.map(g => `<option value="${g.id}" ${selectedId === g.id ? 'selected' : ''}>${g.nome}</option>`).join('');
    }

    window.closeModal = () => {
        modal.style.display = 'none';
        form.reset();
    };

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = form.querySelector('button[type="submit"]');
            const id = document.getElementById('item-id').value;
            const type = document.getElementById('item-id').dataset.type;
            const parentPath = document.getElementById('item-id').dataset.parentPath;
            const nome = document.getElementById('item-nome').value.trim();
            const grupoId = document.getElementById('item-grupo-pai').value;

            if (!nome) return;
            setLoading(btnSave, true);

            try {
                let collectionPath = type;
                const data = { nome, status: 'ativo' };

                if (type === 'subgrupos') {
                    if (!grupoId) {
                        alert("Selecione um Grupo Pai.");
                        setLoading(btnSave, false);
                        return;
                    }
                    const grupo = currentGroups.find(g => g.id === grupoId);
                    data.grupoId = grupoId;
                    data.grupoNome = grupo ? grupo.nome : 'Sem Grupo';
                    collectionPath = `grupos/${grupoId}/subgrupos`;
                }

                if (!id) {
                    let exists = false;
                    if (type === 'subgrupos') {
                        exists = currentSubgroups.some(s => s.nome.toLowerCase() === nome.toLowerCase());
                    } else {
                        exists = await checkDuplicate(type, 'nome', nome);
                    }

                    if (exists) {
                        alert("Este item já existe.");
                        setLoading(btnSave, false);
                        return;
                    }
                    await addDocument(collectionPath, data);
                } else {
                    const finalPath = type === 'subgrupos' ? parentPath : type;
                    await updateDocument(finalPath, id, data);
                }
                
                closeModal();
                loadData();
            } catch (error) {
                console.error("Erro ao salvar:", error);
            } finally {
                setLoading(btnSave, false);
            }
        });
    }

    window.toggleStatus = async (type, id, currentStatus, parentPath = null) => {
        const newStatus = currentStatus === 'ativo' ? 'inativo' : 'ativo';
        const finalPath = type === 'subgrupos' ? parentPath : type;
        try {
            await updateDocument(finalPath, id, { status: newStatus });
            loadData();
        } catch (error) {
            console.error("Erro ao mudar status:", error);
        }
    };

    function renderTable(data, type, isSubgroup = false) {
        const headers = isSubgroup ? ['nome', 'grupoNome', 'status', 'criadoEm', 'modificadoEm'] : ['nome', 'status', 'criadoEm', 'modificadoEm'];
        const labels = { 'nome': 'NOME', 'status': 'STATUS', 'grupoNome': 'GRUPO PAI', 'criadoEm': 'CRIADO EM', 'modificadoEm': 'MODIFICADO EM' };

        return `
            <table class="premium-table">
                <thead>
                    <tr>
                        ${headers.map(h => `<th>${labels[h]}</th>`).join('')}
                        <th style="text-align: right;">AÇÕES</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(row => `
                        <tr>
                            <td style="font-weight: 500;">${row.nome}</td>
                            ${isSubgroup ? `<td style="color: var(--accent-primary); font-size: 0.75rem;">${row.grupoNome || '-'}</td>` : ''}
                            <td>
                                <button onclick="toggleStatus('${type}', '${row.id}', '${row.status}', '${row.parentPath || ''}')" 
                                        class="status-badge-btn ${row.status === 'ativo' ? 'status-active' : 'status-inactive'}">
                                    ${(row.status || 'ativo').toUpperCase()}
                                </button>
                            </td>
                            <td style="color: var(--text-secondary); font-size: 0.7rem; font-family: monospace; white-space: nowrap;">
                                ${formatDate(row.criadoEm)}
                            </td>
                            <td style="color: var(--text-secondary); font-size: 0.7rem; font-family: monospace; white-space: nowrap;">
                                ${formatDate(row.modificadoEm)}
                            </td>
                            <td style="text-align: right;">
                                <button onclick="openModal('${type}', '${row.id}')" class="btn-edit-action">Editar</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    function setLoading(btn, isLoading) {
        if (isLoading) {
            btn.disabled = true;
            btn.classList.add('btn-loading');
        } else {
            btn.disabled = false;
            btn.classList.remove('btn-loading');
        }
    }

    function clearError() {
        const input = document.getElementById('item-nome');
        input.style.borderColor = '';
    }
});

function formatDate(value) {
    if (!value) return '-';
    let dateObj = null;
    if (typeof value.toDate === 'function') dateObj = value.toDate();
    else if (value.seconds) dateObj = new Date(value.seconds * 1000);
    else if (value instanceof Date) dateObj = value;
    return dateObj ? dateObj.toLocaleDateString('pt-BR') + ' ' + dateObj.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : '-';
}
