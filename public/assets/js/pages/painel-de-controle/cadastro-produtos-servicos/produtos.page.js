/* 
   Produtos Page Orchestrator - Relational Data & Cascading Selects
*/
import { getAllDocuments, addDocument, updateDocument, checkDuplicate } from '../../../firebase/firebase.firestore.js';
import { observeAuthState } from '../../../firebase/firebase.auth.js';

let currentData = [];
let categories = [];
let types = [];
let units = [];

const COLLECTION_NAME = 'produtos';

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('produtos-container');
    const modal = document.getElementById('modal-item');
    const form = document.getElementById('form-item');
    const btnAdd = document.getElementById('btn-add-item');
    const searchInput = document.getElementById('search-produto');
    const totalCountSpan = document.getElementById('total-count');
    
    // Elementos do Modal
    const catSelect = document.getElementById('item-categoria');
    const subSelect = document.getElementById('item-subcategoria');
    const tipoSelect = document.getElementById('item-tipo');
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
            // Carrega dependências em paralelo
            const [data, cats, ts, us] = await Promise.all([
                getAllDocuments(COLLECTION_NAME, 'nome'),
                getAllDocuments('categorias_itens', 'nome'),
                getAllDocuments('tipos', 'nome'),
                getAllDocuments('unidades', 'nome')
            ]);

            currentData = data;
            categories = cats;
            types = ts;
            units = us;

            renderList(currentData);
        } catch (error) {
            console.error("Produtos: Erro no carregamento inicial:", error);
        }
    }

    // Lógica de Cascata Híbrida: Categoria -> Subcategoria (Suporta Array e Subcoleção)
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
                // 1. Busca na nova estrutura (Subcoleção)
                const subDocs = await getAllDocuments(`categorias_itens/${catId}/subcategorias`, 'nome');
                let allSubcats = subDocs.map(s => ({ id: s.id, nome: s.nome }));

                // 2. Busca na estrutura legada (Array no documento pai)
                // Precisamos encontrar o objeto da categoria no nosso array local 'categories'
                const catObj = categories.find(c => c.id === catId);
                if (catObj && Array.isArray(catObj.subcategorias)) {
                    catObj.subcategorias.forEach(name => {
                        const exists = allSubcats.some(s => s.nome === name);
                        if (!exists) {
                            allSubcats.push({ id: name, nome: name }); // No legado, ID e Nome são iguais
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
                (item.categoriaNome && item.categoriaNome.toLowerCase().includes(term)) ||
                (item.tipo && item.tipo.toLowerCase().includes(term))
            );
            renderList(filtered);
        });
    }

    function renderList(data) {
        if (totalCountSpan) totalCountSpan.textContent = data.length;
        if (data && data.length > 0) {
            renderDynamicTable(container, data);
        } else {
            container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Nenhum produto encontrado.</p></div>`;
        }
    }

    if (btnAdd) {
        btnAdd.addEventListener('click', () => openModal());
    }

    window.openModal = async (id = null) => {
        const title = document.getElementById('modal-title');
        const idInput = document.getElementById('item-id');
        const nomeInput = document.getElementById('item-nome');
        const precoInput = document.getElementById('item-ultimo-preco');
        
        form.reset();
        subSelect.disabled = true;
        subSelect.innerHTML = '<option value="">Selecione a Categoria primeiro...</option>';

        // Popula os selects básicos
        populateSelect(catSelect, categories, 'Selecione a Categoria...');
        populateSelect(tipoSelect, types, 'Selecione o Tipo...');
        populateSelect(unidadeSelect, units, 'Selecione a Unidade...');

        if (id) {
            title.textContent = 'Editar Produto';
            idInput.value = id;
            const item = currentData.find(d => d.id === id);
            if (item) {
                nomeInput.value = item.nome;
                precoInput.value = item.ultimoPreco || 0;
                catSelect.value = item.categoriaId || '';
                tipoSelect.value = item.tipo || '';
                unidadeSelect.value = item.unidade || '';

                // Dispara o carregamento das subcategorias para edição
                if (item.categoriaId) {
                    catSelect.dispatchEvent(new Event('change'));
                    // Aguarda um pouco o carregamento das subcategorias para setar o valor
                    setTimeout(() => {
                        subSelect.value = item.subcategoriaId || '';
                    }, 800);
                }
            }
        } else {
            title.textContent = 'Novo Produto';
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
            console.error("Produtos: Erro ao mudar status:", error);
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
            const tipo = tipoSelect.value;
            const unidade = unidadeSelect.value;
            const ultimoPreco = parseFloat(document.getElementById('item-ultimo-preco').value);

            if (!nome) return;

            setLoading(btnSave, true);

            try {
                const dataToSave = { 
                    nome, 
                    categoriaId, 
                    categoriaNome,
                    subcategoriaId, 
                    subcategoriaNome,
                    tipo, 
                    unidade, 
                    ultimoPreco,
                    status: 'ativo' 
                };

                if (!id) {
                    const exists = await checkDuplicate(COLLECTION_NAME, 'nome', nome);
                    if (exists) {
                        alert(`O produto "${nome}" já existe.`);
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
                console.error("Produtos: Erro ao salvar:", error);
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
    const headers = ['nome', 'categoriaNome', 'subcategoriaNome', 'tipo', 'unidade', 'ultimoPreco', 'status'];
    const friendlyHeaders = { 
        'nome': 'PRODUTO', 
        'categoriaNome': 'CATEGORIA',
        'subcategoriaNome': 'SUBCATEGORIA',
        'tipo': 'TIPO',
        'unidade': 'UN',
        'ultimoPreco': 'ÚLT. PREÇO',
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
                    const precoFormatted = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(row.ultimoPreco || 0);
                    
                    return `
                    <tr>
                        <td style="font-weight: 500;">${row.nome}</td>
                        <td style="font-size: 0.75rem; color: var(--text-secondary);">${row.categoriaNome || '-'}</td>
                        <td style="font-size: 0.75rem; color: var(--accent-primary);">${row.subcategoriaNome || '-'}</td>
                        <td style="font-size: 0.75rem;">${row.tipo || '-'}</td>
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

function formatDate(value) {
    if (!value) return '-';
    let dateObj = null;
    if (typeof value.toDate === 'function') dateObj = value.toDate();
    else if (value.seconds) dateObj = new Date(value.seconds * 1000);
    else if (value instanceof Date) dateObj = value;
    return dateObj ? dateObj.toLocaleDateString('pt-BR') + ' ' + dateObj.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}) : '-';
}
