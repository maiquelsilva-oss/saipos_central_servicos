/* 
   Centros de Custo Page Orchestrator - Full CRUD & Search Logic
*/
console.log("🚀 Script Centros de Custo carregado!");

import { getAllDocuments, addDocument, updateDocument, checkDuplicate } from '/projeto_compras/public/assets/js/firebase/firebase.firestore.js';
import { observeAuthState } from '/projeto_compras/public/assets/js/firebase/firebase.auth.js';

let currentData = [];

const COLLECTION_NAME = 'centros_de_custo';

document.addEventListener('DOMContentLoaded', () => {
    console.log("📂 DOM carregado em Centros de Custo");
    const container = document.getElementById('cc-container');
    const modal = document.getElementById('modal-item');
    const form = document.getElementById('form-item');
    const btnAdd = document.getElementById('btn-add-item');
    const searchInput = document.getElementById('search-input');
    const totalCountSpan = document.getElementById('total-count');

    observeAuthState(async (user) => {
        console.log("🔑 Estado de Auth verificado:", user ? "Logado" : "Deslogado");
        if (user) {
            loadInitialData();
        } else {
            console.warn("⚠️ Usuário não autenticado, redirecionando...");
            window.location.href = '../../login.html';
        }
    });

    async function loadInitialData() {
        console.log("📡 Buscando dados no Firestore...");
        container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Carregando centros de custo...</p></div>`;
        try {
            currentData = await getAllDocuments(COLLECTION_NAME, 'nome');
            console.log("✅ Dados recebidos:", currentData.length, "itens");
            renderList(currentData);
        } catch (error) {
            console.error("Centros de Custo: Erro no carregamento:", error);
            container.innerHTML = `<div style="text-align: center; padding: 3rem; color: var(--accent-error);"><p>Erro ao conectar ao banco.</p></div>`;
        }
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const filtered = currentData.filter(item => 
                item.nome.toLowerCase().includes(term)
            );
            renderList(filtered);
        });
    }

    function renderList(data) {
        if (totalCountSpan) totalCountSpan.textContent = data.length;
        if (data && data.length > 0) {
            renderDynamicTable(container, data);
        } else {
            container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Nenhum centro de custo encontrado.</p></div>`;
        }
    }

    if (btnAdd) {
        btnAdd.addEventListener('click', () => openModal());
    }

    window.openModal = (id = null) => {
        const title = document.getElementById('modal-title');
        const idInput = document.getElementById('item-id');
        const nomeInput = document.getElementById('item-nome');
        
        form.reset();

        if (id) {
            title.textContent = 'Editar Centro de Custo';
            idInput.value = id;
            const item = currentData.find(d => d.id === id);
            if (item) {
                nomeInput.value = item.nome;
            }
        } else {
            title.textContent = 'Novo Centro de Custo';
            idInput.value = '';
        }

        modal.style.display = 'flex';
        nomeInput.focus();
    };

    window.toggleStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'ativo' ? 'inativo' : 'ativo';
        try {
            await updateDocument(COLLECTION_NAME, id, { status: newStatus });
            loadInitialData();
        } catch (error) {
            console.error("Centros de Custo: Erro ao mudar status:", error);
        }
    };

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = form.querySelector('button[type="submit"]');
            const id = document.getElementById('item-id').value;
            const nome = document.getElementById('item-nome').value.trim();

            if (!nome) return;

            setLoading(btnSave, true);

            try {
                const dataToSave = { nome, status: 'ativo' };

                if (!id) {
                    const exists = await checkDuplicate(COLLECTION_NAME, 'nome', nome);
                    if (exists) {
                        alert(`O Centro de Custo "${nome}" já está cadastrado.`);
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
                console.error("Centros de Custo: Erro ao salvar:", error);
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
    container.innerHTML = `
        <table class="premium-table">
            <thead>
                <tr>
                    <th>NOME / DEPARTAMENTO</th>
                    <th>STATUS</th>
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
