/* 
   Usuarios Page Orchestrator - Full Schema, Hierarchy & Friendly IDs
*/
import { getAllDocuments, addDocument, updateDocument, setDocument } from '../../../firebase/firebase.firestore.js';
import { observeAuthState, registerNewUser } from '../../../firebase/firebase.auth.js';
import { sendSystemEmail } from '../../../firebase/firebase.email.js';

// ... (rest of imports remains the same)


let currentData = [];
let perfis = [];
let centros = [];
let listaCargos = [];

const COLLECTION_NAME = 'usuarios';
const PERMISSIONS_COLLECTION = 'permissoes_de_acessos';
const CENTROS_COLLECTION = 'centros_de_custo';
const CARGOS_COLLECTION = 'cargos';
const logoName = 'Procure ai';

document.addEventListener('DOMContentLoaded', () => {
    const tbody = document.getElementById('usuarios-tbody');
    const modal = document.getElementById('modal-item');
    const form = document.getElementById('form-item');
    const btnAdd = document.getElementById('btn-add-item');
    const searchInput = document.getElementById('search-input');
    const totalCountSpan = document.getElementById('total-count');
    
    // Form Inputs
    const roleSelect = document.getElementById('item-role');
    const centroSelect = document.getElementById('item-centroCusto');
    const cargoSelect = document.getElementById('item-cargo');
    const gestorSearch = document.getElementById('gestor-search');
    const gestorHidden = document.getElementById('item-gestor');
    const gestorResults = document.getElementById('gestor-results');

    observeAuthState(async (user) => {
        if (user) {
            loadInitialData();
        } else {
            window.location.href = '../../login.html';
        }
    });

    async function loadInitialData() {
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 3rem; color: var(--text-secondary);">Carregando usuários...</td></tr>';
        
        try {
            const [users, accessProfiles, costCenters, roles] = await Promise.all([
                getAllDocuments(COLLECTION_NAME, 'nome'),
                getAllDocuments(PERMISSIONS_COLLECTION),
                getAllDocuments(CENTROS_COLLECTION, 'nome'),
                getAllDocuments(CARGOS_COLLECTION, 'nome')
            ]);

            currentData = users;
            perfis = accessProfiles;
            centros = costCenters;
            listaCargos = roles;

            renderList(currentData);
            populateDropdowns();
        } catch (error) {
            console.error("Usuários: Erro no carregamento:", error);
            if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 3rem; color: var(--accent-error);">Erro ao conectar ao banco.</td></tr>';
        }
    }

    function populateDropdowns() {
        if (roleSelect) {
            roleSelect.innerHTML = '<option value="">Selecione um perfil...</option>' + 
                perfis.map(p => {
                    const name = p.nome || p.id.charAt(0).toUpperCase() + p.id.slice(1);
                    return `<option value="${p.id}" data-nivel="${name}">${name}</option>`;
                }).join('');
        }
        if (centroSelect) {
            centroSelect.innerHTML = '<option value="">Selecione um centro...</option>' + 
                centros.map(c => `<option value="${c.nome}">${c.nome}</option>`).join('');
        }
        if (cargoSelect) {
            cargoSelect.innerHTML = '<option value="">Selecione um cargo...</option>' + 
                listaCargos.map(c => `<option value="${c.nome}">${c.nome}</option>`).join('');
        }
    }

    if (gestorSearch) {
        gestorSearch.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const currentUserId = document.getElementById('item-id').value;

            if (term.length < 1) {
                gestorResults.style.display = 'none';
                return;
            }

            const filtered = currentData.filter(u => 
                u.id !== currentUserId && 
                u.isManager === true &&
                (u.nome.toLowerCase().includes(term) || u.email.toLowerCase().includes(term))
            );

            if (filtered.length > 0) {
                gestorResults.innerHTML = filtered.map(u => `
                    <div class="result-item" onclick="selectGestor('${u.id}', '${u.nome}')">
                        ${u.nome} <span style="font-size: 10px; opacity: 0.5; display: block;">${u.email}</span>
                    </div>
                `).join('');
                gestorResults.style.display = 'block';
            } else {
                gestorResults.innerHTML = '<div class="result-item" style="cursor: default; opacity: 0.5;">Nenhum gestor encontrado</div>';
                gestorResults.style.display = 'block';
            }
        });

        document.addEventListener('click', (e) => {
            if (!gestorSearch.contains(e.target) && !gestorResults.contains(e.target)) {
                gestorResults.style.display = 'none';
            }
        });
    }

    window.selectGestor = (id, nome) => {
        gestorSearch.value = nome;
        gestorHidden.value = id;
        gestorResults.style.display = 'none';
    };

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const filtered = currentData.filter(u => 
                u.nome.toLowerCase().includes(term) || 
                u.email.toLowerCase().includes(term) ||
                (u.cargo && u.cargo.toLowerCase().includes(term))
            );
            renderList(filtered);
        });
    }

    function renderList(data) {
        if (totalCountSpan) totalCountSpan.textContent = data.length;
        if (!tbody) return;

        if (data && data.length > 0) {
            tbody.innerHTML = data.map(user => {
                const status = user.status || 'ativo';
                const isAtivo = status === 'ativo';
                const iniciais = user.nome ? user.nome.split(' ').map(n => n[0]).join('').substring(0,2) : '??';
                
                return `
                <tr>
                    <td>
                        <div class="user-info">
                            <div class="user-avatar">${iniciais}</div>
                            <div>
                                <span style="font-weight: 500; display: block;">${user.nome}</span>
                                <span class="user-email">${user.email}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div style="font-size: 0.8rem;">
                            <span style="display: block; font-weight: 500;">${user.cargo || '-'}</span>
                            <span style="color: var(--text-secondary); font-size: 0.7rem;">${user.area || '-'}</span>
                        </div>
                    </td>
                    <td><span style="font-size: 0.75rem; opacity: 0.8;">${user.centroCusto || '-'}</span></td>
                    <td>
                        <span style="font-size: 0.7rem; color: var(--accent-primary); font-weight: 700;">
                            ${(user.nivel || user.role || '-').toUpperCase()}
                        </span>
                    </td>
                    <td>
                        <button onclick="toggleStatus('${user.id}', '${status}')" 
                                class="status-badge-btn ${isAtivo ? 'status-active' : 'status-inactive'}">
                            ${status.toUpperCase()}
                        </button>
                    </td>
                    <td style="text-align: right;">
                        <button onclick="openModal('${user.id}')" class="btn-edit-action">📝 Editar</button>
                    </td>
                </tr>`;
            }).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 3rem; color: var(--text-secondary);">Nenhum usuário encontrado.</td></tr>';
        }
    }

    if (btnAdd) {
        btnAdd.addEventListener('click', () => openModal());
    }

    window.openModal = (id = null) => {
        const title = document.getElementById('modal-title');
        const idInput = document.getElementById('item-id');
        
        form.reset();
        gestorHidden.value = '';
        gestorResults.style.display = 'none';

        if (id) {
            title.textContent = 'Ficha do Usuário - Editar';
            idInput.value = id;
            const item = currentData.find(d => d.id === id);
            if (item) {
                document.getElementById('item-nome').value = item.nome || '';
                document.getElementById('item-email').value = item.email || '';
                document.getElementById('item-telefone').value = item.telefone || '';
                cargoSelect.value = item.cargo || '';
                document.getElementById('item-area').value = item.area || '';
                document.getElementById('item-centroCusto').value = item.centroCusto || '';
                document.getElementById('item-role').value = item.role || '';
                document.getElementById('item-isManager').value = item.isManager ? "true" : "false";
                gestorSearch.value = item.gestorNome || '';
                gestorHidden.value = item.gestorId || '';
            }
        } else {
            title.textContent = 'Ficha do Usuário - Novo';
            idInput.value = '';
            gestorSearch.value = '';
            document.getElementById('item-isManager').value = "false";
        }

        modal.style.display = 'flex';
        document.getElementById('item-nome').focus();
    };

    window.toggleStatus = async (id, currentStatus) => {
        const isCurrentlyAtivo = currentStatus === 'ativo';
        const newStatus = isCurrentlyAtivo ? 'inativo' : 'ativo';
        const newAtivoBool = !isCurrentlyAtivo;

        try {
            await updateDocument(COLLECTION_NAME, id, { 
                status: newStatus,
                ativo: newAtivoBool
            });
            loadInitialData();
        } catch (error) {
            console.error("Usuários: Erro ao mudar status:", error);
        }
    };

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btnSave = form.querySelector('button[type="submit"]');
            const id = document.getElementById('item-id').value;
            const roleOption = roleSelect.options[roleSelect.selectedIndex];
            
            setLoading(btnSave, true);

            try {
                const nome = document.getElementById('item-nome').value.trim();
                const email = document.getElementById('item-email').value.trim();
                
                const dataToSave = { 
                    nome: nome,
                    email: email,
                    telefone: document.getElementById('item-telefone').value.trim(),
                    cargo: cargoSelect.value,
                    area: document.getElementById('item-area').value.trim(),
                    centroCusto: centroSelect.value,
                    role: roleSelect.value,
                    nivel: roleOption ? roleOption.getAttribute('data-nivel') : '',
                    isManager: document.getElementById('item-isManager').value === "true",
                    gestorId: gestorHidden.value,
                    gestorNome: gestorSearch.value,
                    status: 'ativo',
                    ativo: true
                };

                if (!id) {
                    // PASSO 1: Criar na Autenticação (Senha padrão)
                    // Nota: Usamos uma senha padrão. O usuário deve resetar no primeiro acesso.
                    const defaultPassword = "Mudar@123"; 
                    const authUser = await registerNewUser(email, defaultPassword);
                    
                    // PASSO 2: Salvar no Firestore usando o UID real como ID do Documento
                    const finalData = { ...dataToSave, uid: authUser.uid };
                    await setDocument(COLLECTION_NAME, authUser.uid, finalData);
                    
                    // PASSO 3: Enviar e-mail de boas-vindas
                    await sendSystemEmail(
                        email, 
                        `Bem-vindo ao ${logoName} - Seus acessos foram criados`, 
                        { ...finalData, password: defaultPassword }, 
                        'welcome'
                    );

                    alert(`✅ Usuário criado com sucesso na Autenticação e no Banco! \nSenha temporária: ${defaultPassword}`);
                } else {
                    // Edição (apenas Firestore)
                    await updateDocument(COLLECTION_NAME, id, dataToSave);
                }
                
                closeModal();
                loadInitialData();
            } catch (error) {
                console.error("Usuários: Erro ao salvar:", error);
                let msg = "Erro ao salvar no banco.";
                if (error.code === 'auth/email-already-in-use') msg = "Este e-mail já está em uso na Autenticação.";
                if (error.code === 'auth/invalid-email') msg = "E-mail inválido.";
                alert("❌ " + msg);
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
