/* 
   Cargos Page Orchestrator - Full CRUD, Search & Counter
*/
import { getAllDocuments, addDocument, updateDocument, checkDuplicate } from '../../../firebase/firebase.firestore.js';
import { observeAuthState } from '../../../firebase/firebase.auth.js';

let currentData = [];

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('cargos-container');
    const modal = document.getElementById('modal-cargo');
    const form = document.getElementById('form-cargo');
    const btnOpenModal = document.querySelector('.btn-premium');
    const searchInput = document.getElementById('search-cargo');
    const totalCountSpan = document.getElementById('total-count');
    
    observeAuthState(async (user) => {
        if (user) {
            console.log("Cargos: Autenticado como", user.email);
            loadCargos();
        } else {
            window.location.href = 'login.html';
        }
    });

    async function loadCargos() {
        container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Carregando...</p></div>`;
        try {
            currentData = await getAllDocuments('cargos', 'nome');
            renderList(currentData);
        } catch (error) {
            console.error("Cargos: Erro ao carregar:", error);
            container.innerHTML = `<div style="text-align: center; padding: 3rem; color: var(--accent-error);"><p>Erro de conexão.</p></div>`;
        }
    }

    // Busca em tempo real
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
            container.innerHTML = `<div style="text-align: center; padding: 3rem;"><p color="var(--text-secondary)">Nenhum cargo encontrado.</p></div>`;
        }
    }

    if (btnOpenModal) {
        btnOpenModal.addEventListener('click', () => openModal());
    }

    window.openModal = (id = null) => {
        const title = document.getElementById('modal-title');
        const idInput = document.getElementById('cargo-id');
        const nomeInput = document.getElementById('cargo-nome');
        
        clearError();
        form.reset();

        if (id) {
            title.textContent = 'Editar Cargo';
            idInput.value = id;
            const item = currentData.find(d => d.id === id);
            if (item) nomeInput.value = item.nome;
        } else {
            title.textContent = 'Novo Cargo';
            idInput.value = '';
        }

        modal.style.display = 'flex';
        nomeInput.focus();
    };

    window.closeModal = () => {
        modal.style.display = 'none';
        form.reset();
        clearError();
    };

    window.toggleStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'ativo' ? 'inativo' : 'ativo';
        try {
            await updateDocument('cargos', id, { status: newStatus });
            loadCargos();
        } catch (error) {
            console.error("Cargos: Erro ao mudar status:", error);
        }
    };

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = form.querySelector('button[type="submit"]');
            const id = document.getElementById('cargo-id').value;
            const nome = document.getElementById('cargo-nome').value.trim();

            if (!nome) return;

            setLoading(btnSave, true);
            clearError();

            try {
                if (!id) {
                    const exists = await checkDuplicate('cargos', 'nome', nome);
                    if (exists) {
                        showError(`O cargo "${nome}" já existe.`);
                        setLoading(btnSave, false);
                        return;
                    }
                    await addDocument('cargos', { nome, status: 'ativo' });
                } else {
                    await updateDocument('cargos', id, { nome });
                }
                
                closeModal();
                loadCargos();

            } catch (error) {
                console.error("Cargos: Erro ao salvar:", error);
                alert("Erro ao salvar no banco: " + error.message);
            } finally {
                setLoading(btnSave, false);
            }
        });
    }

    function showError(msg) {
        const input = document.getElementById('cargo-nome');
        input.style.borderColor = 'var(--accent-error)';
        let errorSpan = document.getElementById('error-msg');
        if (!errorSpan) {
            errorSpan = document.createElement('span');
            errorSpan.id = 'error-msg';
            errorSpan.style.color = 'var(--accent-error)';
            errorSpan.style.fontSize = 'var(--font-size-xs)';
            errorSpan.style.marginTop = 'var(--space-2)';
            input.parentNode.appendChild(errorSpan);
        }
        errorSpan.textContent = msg;
    }

    function clearError() {
        const input = document.getElementById('cargo-nome');
        input.style.borderColor = '';
        const errorSpan = document.getElementById('error-msg');
        if (errorSpan) errorSpan.remove();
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
    const headers = ['nome', 'status', 'criadoEm', 'modificadoEm'];
    const friendlyHeaders = { 'nome': 'NOME DO CARGO', 'status': 'STATUS', 'criadoEm': 'CRIADO EM', 'modificadoEm': 'MODIFICADO EM' };
    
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
                        <td>
                            <button onclick="toggleStatus('${row.id}', '${status}')" 
                                    class="status-badge-btn ${isAtivo ? 'status-active' : 'status-inactive'}">
                                ${status.toUpperCase()}
                            </button>
                        </td>
                        <td style="color: var(--text-secondary); font-size: 0.7rem; font-family: monospace; white-space: nowrap;">
                            ${formatDate(row.criadoEm)}
                        </td>
                        <td style="color: var(--text-secondary); font-size: 0.7rem; font-family: monospace; white-space: nowrap;">
                            ${formatDate(row.modificadoEm)}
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
