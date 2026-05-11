/* 
   Categorias de Itens Page Orchestrator - Dynamic Types & Hybrid Scan
*/
import { getAllDocuments, addDocument, updateDocument, checkDuplicate } from '../../../firebase/firebase.firestore.js';
import { observeAuthState } from '../../../firebase/firebase.auth.js';

let currentCategories = [];
let currentSubcategories = [];
let currentTypes = []; // Nova lista dinâmica de tipos
let activeView = 'categorias';

const COLLECTION_NAME = 'categorias_itens';

function slugify(text) {
    return text.toString().toLowerCase().trim()
        .replace(/\s+/g, '_')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '_')
        .replace(/^-+/, '')
        .replace(/-+$/, '');
}

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('categorias-container');
    const modal = document.getElementById('modal-item');
    const form = document.getElementById('form-item');
    const btnAdd = document.getElementById('btn-add-item');
    const searchInput = document.getElementById('search-input');
    const totalCountSpan = document.getElementById('total-count');
    const tabButtons = document.querySelectorAll('.tab-btn');
    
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
            activeView = btn.dataset.view;
            searchInput.value = '';
            renderView();
        });
    });

    async function loadData() {
        container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Carregando dados...</p></div>`;
        try {
            // 1. Carrega as Categorias, Subcategorias e os TIPOS (Dinâmico)
            currentCategories = await getAllDocuments(COLLECTION_NAME, 'nome');
            currentTypes = await getAllDocuments('tipos', 'nome');
            
            const subgroupPromises = currentCategories.map(async (cat) => {
                const subs = await getAllDocuments(`${COLLECTION_NAME}/${cat.id}/subcategorias`, 'nome');
                let subItems = subs.map(s => ({ 
                    ...s, 
                    parentId: cat.id, 
                    parentNome: cat.nome,
                    parentPath: `${COLLECTION_NAME}/${cat.id}/subcategorias`
                }));

                if (Array.isArray(cat.subcategorias)) {
                    cat.subcategorias.forEach(legacyName => {
                        const alreadyExists = subItems.some(s => s.nome === legacyName);
                        if (!alreadyExists) {
                            subItems.push({
                                id: slugify(legacyName),
                                nome: legacyName,
                                status: 'ativo',
                                parentId: cat.id,
                                parentNome: cat.nome,
                                parentPath: `${COLLECTION_NAME}/${cat.id}/subcategorias`,
                                isLegacy: true
                            });
                        }
                    });
                }
                return subItems;
            });

            const subgroupResults = await Promise.all(subgroupPromises);
            currentSubcategories = subgroupResults.flat();
            currentSubcategories.sort((a, b) => (a.nome || "").localeCompare(b.nome || ""));

            renderView();
        } catch (error) {
            console.error("Categorias: Erro ao carregar:", error);
            container.innerHTML = `<div style="text-align: center; padding: 3rem; color: var(--accent-error);"><p>Erro de conexão.</p></div>`;
        }
    }

    function renderView() {
        const term = searchInput.value.toLowerCase().trim();
        if (activeView === 'categorias') {
            const filtered = currentCategories.filter(c => c.nome.toLowerCase().includes(term));
            renderList(filtered, 'categorias');
        } else {
            const filtered = currentSubcategories.filter(s => 
                s.nome.toLowerCase().includes(term) || 
                (s.parentNome && s.parentNome.toLowerCase().includes(term))
            );
            renderList(filtered, 'subcategorias');
        }
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => renderView());
    }

    function renderList(data, type) {
        if (totalCountSpan) totalCountSpan.textContent = data.length;
        if (data && data.length > 0) {
            renderDynamicTable(container, data, type);
        } else {
            container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Nenhum item encontrado.</p></div>`;
        }
    }

    if (btnAdd) {
        btnAdd.addEventListener('click', () => openModal());
    }

    window.openModal = (id = null, type = activeView) => {
        const title = document.getElementById('modal-title');
        const idInput = document.getElementById('item-id');
        const typeInput = document.getElementById('item-type');
        const nomeInput = document.getElementById('item-nome');
        const fieldsCat = document.getElementById('fields-categoria');
        const fieldsSub = document.getElementById('fields-subcategoria');
        const catPaiSelect = document.getElementById('item-categoria-pai');
        const tipoSelect = document.getElementById('item-tipo');
        
        form.reset();
        fieldsCat.style.display = 'none';
        fieldsSub.style.display = 'none';

        typeInput.value = type;

        if (id) {
            title.textContent = `Editar ${type === 'categorias' ? 'Categoria' : 'Subcategoria'}`;
            idInput.value = id;
            const dataSet = type === 'categorias' ? currentCategories : currentSubcategories;
            const item = dataSet.find(d => d.id === id);
            if (item) {
                nomeInput.value = item.nome;
                if (type === 'categorias') {
                    fieldsCat.style.display = 'block';
                    showTypesSelect(tipoSelect, item.tipo);
                } else {
                    fieldsSub.style.display = 'block';
                    showCategorySelect(catPaiSelect, item.parentId);
                    idInput.dataset.parentPath = item.parentPath;
                }
            }
        } else {
            title.textContent = `Novo ${type === 'categorias' ? 'Categoria' : 'Subcategoria'}`;
            idInput.value = '';
            if (type === 'categorias') {
                fieldsCat.style.display = 'block';
                showTypesSelect(tipoSelect);
            } else {
                fieldsSub.style.display = 'block';
                showCategorySelect(catPaiSelect);
            }
        }

        modal.style.display = 'flex';
        nomeInput.focus();
    };

    function showTypesSelect(selectElement, selectedValue = null) {
        selectElement.innerHTML = '<option value="">Selecione o Tipo...</option>' + 
            currentTypes.map(t => `<option value="${t.nome}" ${selectedValue === t.nome ? 'selected' : ''}>${t.nome}</option>`).join('');
    }

    function showCategorySelect(selectElement, selectedId = null) {
        selectElement.innerHTML = '<option value="">Selecione uma Categoria Pai...</option>' + 
            currentCategories.map(c => `<option value="${c.id}" ${selectedId === c.id ? 'selected' : ''}>${c.nome}</option>`).join('');
    }

    window.toggleStatus = async (type, id, currentStatus, parentPath = null) => {
        const newStatus = currentStatus === 'ativo' ? 'inativo' : 'ativo';
        const finalPath = type === 'subcategorias' ? parentPath : COLLECTION_NAME;
        try {
            await updateDocument(finalPath, id, { status: newStatus });
            loadData();
        } catch (error) {
            console.error("Erro ao mudar status:", error);
        }
    };

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = form.querySelector('button[type="submit"]');
            const id = document.getElementById('item-id').value;
            const type = document.getElementById('item-type').value;
            const nome = document.getElementById('item-nome').value.trim();
            const tipo = document.getElementById('item-tipo').value;
            const parentId = document.getElementById('item-categoria-pai').value;
            const parentPathFromData = document.getElementById('item-id').dataset.parentPath;

            if (!nome) return;
            setLoading(btnSave, true);

            try {
                let finalPath = COLLECTION_NAME;
                const data = { nome, status: 'ativo' };

                if (type === 'categorias') {
                    data.tipo = tipo;
                } else {
                    if (!parentId) {
                        alert("Selecione uma Categoria Pai.");
                        setLoading(btnSave, false);
                        return;
                    }
                    finalPath = `${COLLECTION_NAME}/${parentId}/subcategorias`;
                }

                if (!id) {
                    const docId = slugify(nome);
                    let exists = false;

                    if (type === 'categorias') {
                        // Categorias: Unicidade Global
                        exists = currentCategories.some(i => i.nome.toLowerCase() === nome.toLowerCase());
                    } else {
                        // Subcategorias: Unicidade por Categoria Pai
                        exists = currentSubcategories.some(i => 
                            i.nome.toLowerCase() === nome.toLowerCase() && i.parentId === parentId
                        );
                    }
                    
                    if (exists) {
                        alert(`Este item "${nome}" já existe ${type === 'categorias' ? 'no sistema' : 'nesta categoria pai'}.`);
                        setLoading(btnSave, false);
                        return;
                    }
                    await addDocument(finalPath, data, docId);
                } else {
                    const pathUpdate = type === 'subcategorias' ? parentPathFromData : COLLECTION_NAME;
                    await updateDocument(pathUpdate, id, data);
                }
                
                closeModal();
                loadData();
            } catch (error) {
                console.error("Erro ao salvar:", error);
                alert("Erro ao salvar no banco.");
            } finally {
                setLoading(btnSave, false);
            }
        });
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
});

function renderDynamicTable(container, data, type) {
    const isSub = type === 'subcategorias';
    const headers = isSub ? ['nome', 'parentNome', 'status'] : ['nome', 'tipo', 'status'];
    const friendlyHeaders = { 
        'nome': isSub ? 'SUBCATEGORIA' : 'CATEGORIA', 
        'tipo': 'TIPO',
        'parentNome': 'CATEGORIA PAI',
        'status': 'STATUS'
    };
    
    container.innerHTML = `
        <table class="premium-table">
            <thead>
                <tr>
                    ${headers.map(h => `<th>${friendlyHeaders[h]}</th>`).join('')}
                    <th style="text-align: right;">AÇÕES</th>
                </tr>
            </thead>
            <tbody>
                ${data.map(row => {
                    const status = row.status || 'ativo';
                    const isAtivo = status === 'ativo';
                    return `
                    <tr>
                        <td style="font-weight: 500;">${row.nome}</td>
                        ${!isSub ? `<td style="color: var(--accent-secondary); font-size: 0.75rem;">${row.tipo || '-'}</td>` : `<td style="color: var(--accent-primary); font-size: 0.75rem;">${row.parentNome || '-'}</td>`}
                        <td>
                            <button onclick="toggleStatus('${type}', '${row.id}', '${status}', '${row.parentPath || ''}')" 
                                    class="status-badge-btn ${isAtivo ? 'status-active' : 'status-inactive'}">
                                ${status.toUpperCase()}
                            </button>
                        </td>
                        <td style="text-align: right;">
                            <button onclick="openModal('${row.id}', '${type}')" class="btn-edit-action">📝 Editar</button>
                        </td>
                    </tr>`;
                }).join('')}
            </tbody>
        </table>
    `;
}
