/* 
   Serviços Page Orchestrator - Relational Data & Hybrid Scan
*/
import { getAllDocuments, addDocument, updateDocument, checkDuplicate } from '../../../firebase/firebase.firestore.js';
import { observeAuthState } from '../../../firebase/firebase.auth.js';

let currentData = [];
let categories = [];
let units = [];

const COLLECTION_NAME = 'servicos';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('servicos-container');
    const modal = document.getElementById('modal-item');
    const form = document.getElementById('form-item');
    const btnAdd = document.getElementById('btn-add-item');
    const searchInput = document.getElementById('search-servico');
    const totalCountSpan = document.getElementById('total-count');
    
    const catSelect = document.getElementById('item-categoria');
    const subSelect = document.getElementById('item-subcategoria');
    const unidadeSelect = document.getElementById('item-unidade');

    observeAuthState(async (user) => {
        if (user) {
            loadInitialData();
        } else {
            window.location.href = 'login.html';
        }
    });

    async function loadInitialData() {
        try {
            const [data, cats, us] = await Promise.all([
                getAllDocuments(COLLECTION_NAME, 'nome'),
                getAllDocuments('categorias_itens', 'nome'),
                getAllDocuments('unidades', 'nome')
            ]);

            currentData = data;
            // FILTRO INTELIGENTE: Apenas categorias marcadas como 'Serviço'
            categories = cats.filter(c => c.tipo === 'Serviço');
            units = us;

            renderList(currentData);
        } catch (error) {
            console.error("Serviços: Erro no carregamento inicial:", error);
        }
    }

    // Lógica de Cascata Híbrida (Suporta legado e novo formato)
    if (catSelect) {
        catSelect.addEventListener('change', async (e) => {
            const catId = e.target.value;
            if (!catId) {
                subSelect.innerHTML = '<option value="">Selecione a Categoria primeiro...</option>';
                subSelect.disabled = true;
                return;
            }

            subSelect.innerHTML = '<option value="">Carregando subcategorias...</option>';
            subSelect.disabled = false;

            try {
                // 1. Busca na subcoleção (formato novo)
                const subDocs = await getAllDocuments(`categorias_itens/${catId}/subcategorias`, 'nome');
                let allSubcats = subDocs.map(s => ({ id: s.id, nome: s.nome }));

                // 2. Busca no Array legado
                const catObj = categories.find(c => c.id === catId);
                if (catObj && Array.isArray(catObj.subcategorias)) {
                    catObj.subcategorias.forEach(name => {
                        if (!allSubcats.some(s => s.nome === name)) {
                            allSubcats.push({ id: name, nome: name });
                        }
                    });
                }

                if (allSubcats.length > 0) {
                    subSelect.innerHTML = '<option value="">Selecione a Subcategoria...</option>' + 
                        allSubcats.map(s => `<option value="${s.id}">${s.nome}</option>`).join('');
                } else {
                    subSelect.innerHTML = '<option value="">Nenhuma subcategoria encontrada.</option>';
                }
            } catch (error) {
                console.error("Erro ao carregar subcategorias:", error);
                subSelect.innerHTML = '<option value="">Erro ao carregar.</option>';
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const filtered = currentData.filter(item => 
                item.nome.toLowerCase().includes(term) || 
                (item.categoriaNome && item.categoriaNome.toLowerCase().includes(term))
            );
            renderList(filtered);
        });
    }

    function renderList(data) {
        if (totalCountSpan) totalCountSpan.textContent = data.length;
        if (data && data.length > 0) {
            renderDynamicTable(container, data);
        } else {
            container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Nenhum serviço encontrado.</p></div>`;
        }
    }

    if (btnAdd) {
        btnAdd.addEventListener('click', () => openModal());
    }

    window.openModal = async (id = null) => {
        const title = document.getElementById('modal-title');
        const idInput = document.getElementById('item-id');
        const nomeInput = document.getElementById('item-nome');
        const precoInput = document.getElementById('item-preco');
        
        form.reset();
        subSelect.disabled = true;

        populateSelect(catSelect, categories, 'Selecione a Categoria...');
        populateSelect(unidadeSelect, units, 'Selecione a Unidade...');

        if (id) {
            title.textContent = 'Editar Serviço';
            idInput.value = id;
            const item = currentData.find(d => d.id === id);
            if (item) {
                nomeInput.value = item.nome;
                precoInput.value = item.preco || 0;
                catSelect.value = item.categoriaId || '';
                unidadeSelect.value = item.unidade || '';

                if (item.categoriaId) {
                    catSelect.dispatchEvent(new Event('change'));
                    setTimeout(() => {
                        subSelect.value = item.subcategoriaId || '';
                    }, 800);
                }
            }
        } else {
            title.textContent = 'Novo Serviço';
            idInput.value = '';
        }

        modal.style.display = 'flex';
        nomeInput.focus();
    };

    function populateSelect(select, data, placeholder) {
        select.innerHTML = `<option value="">${placeholder}</option>` + 
            data.map(d => `<option value="${d.id || d.nome}">${d.nome}</option>`).join('');
    }

    window.toggleStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'ativo' ? 'inativo' : 'ativo';
        try {
            await updateDocument(COLLECTION_NAME, id, { status: newStatus });
            loadInitialData();
        } catch (error) {
            console.error("Serviços: Erro ao mudar status:", error);
        }
    };

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = form.querySelector('button[type="submit"]');
            const id = document.getElementById('item-id').value;
            const nome = document.getElementById('item-nome').value.trim();
            const categoriaId = catSelect.value;
            const categoriaNome = catSelect.options[catSelect.selectedIndex]?.text;
            const subcategoriaId = subSelect.value;
            const subcategoriaNome = subSelect.options[subSelect.selectedIndex]?.text;
            const unidade = unidadeSelect.value;
            const preco = parseFloat(document.getElementById('item-preco').value);

            if (!nome) return;
            setLoading(btnSave, true);

            try {
                const dataToSave = { 
                    nome, categoriaId, categoriaNome, subcategoriaId, subcategoriaNome,
                    unidade, preco, status: 'ativo' 
                };

                if (!id) {
                    const exists = await checkDuplicate(COLLECTION_NAME, 'nome', nome);
                    if (exists) {
                        alert(`O serviço "${nome}" já existe.`);
                        setLoading(btnSave, false);
                        return;
                    }
                    await addDocument(COLLECTION_NAME, dataToSave);
                } else {
                    await updateDocument(COLLECTION_NAME, id, dataToSave);
                }
                
                closeModal();
                loadInitialData();
            } catch (error) {
                console.error("Serviços: Erro ao salvar:", error);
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

function renderDynamicTable(container, data) {
    const headers = ['nome', 'categoriaNome', 'subcategoriaNome', 'unidade', 'preco', 'status'];
    const friendlyHeaders = { 
        'nome': 'SERVIÇO', 
        'categoriaNome': 'CATEGORIA',
        'subcategoriaNome': 'SUBCATEGORIA',
        'unidade': 'UN',
        'preco': 'PREÇO REF.',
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
                    const precoFormatted = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(row.preco || 0);
                    
                    return `
                    <tr>
                        <td style="font-weight: 500;">${row.nome}</td>
                        <td style="font-size: 0.75rem; color: var(--text-secondary);">${row.categoriaNome || '-'}</td>
                        <td style="font-size: 0.75rem; color: var(--accent-primary);">${row.subcategoriaNome || '-'}</td>
                        <td><span class="status-badge-btn" style="background: rgba(255,255,255,0.05); color: var(--text-primary); border: none;">${row.unidade || '-'}</span></td>
                        <td style="font-family: monospace; font-weight: 600;">${precoFormatted}</td>
                        <td>
                            <button onclick="toggleStatus('${row.id}', '${status}')" 
                                    class="status-badge-btn ${isAtivo ? 'status-active' : 'status-inactive'}">
                                ${status.toUpperCase()}
                            </button>
                        </td>
                        <td style="text-align: right;">
                            <button onclick="openModal('${row.id}')" class="btn-edit-action">📝 Editar</button>
                        </td>
                    </tr>`;
                }).join('')}
            </tbody>
        </table>
    `;
}
