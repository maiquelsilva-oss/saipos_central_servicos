import { observeAuthState } from '../../../firebase/firebase.auth.js';
import { getDocument, addDocument, queryDocuments, setDocument } from '../../../firebase/firebase.firestore.js';
import { getAprovadoresNecessarios } from '../../../core/alcadas-engine.js';
import { searchCatalog } from '../../../core/catalog-engine.js';

const wrapperMateriais = document.getElementById('wrapper-materiais');
const containerMateriais = document.getElementById('container-materiais');
const wrapperServicos = document.getElementById('wrapper-servicos');
const containerServicos = document.getElementById('container-servicos');

const checkMaterial = document.getElementById('check-material');
const checkServico = document.getElementById('check-servico');

const displayCC = document.getElementById('display-centro-custo');
const inputCCId = document.getElementById('input-centro-custo-id');
const form = document.getElementById('form-requisicao-cotacao');
const btnSubmit = form.querySelector('button[type="submit"]');

const userName = document.getElementById('user-name');
const userEmail = document.getElementById('user-email');
const userAvatar = document.getElementById('user-avatar');

let currentUser = null;
let userProfile = null;

async function init() {
    try {
        userProfile = await getDocument('usuarios', currentUser.uid);
        if (userProfile) {
            userName.innerText = userProfile.nome || 'Sem Nome';
            userEmail.innerText = userProfile.email || currentUser.email;
            userAvatar.innerText = (userProfile.nome || 'U').charAt(0).toUpperCase();
            
            const ccValue = userProfile.centroCustoId || userProfile.centro_custo || userProfile.centroCusto;
            if (ccValue) {
                const ccData = await getDocument('centros_custo', ccValue);
                displayCC.innerText = (ccData && ccData.nome) ? ccData.nome : ccValue;
                inputCCId.value = ccValue;
            }
        }
        setupToggles();
        setupAddButtons();
        setupRateioSelector();
        addNivel('material');
    } catch (error) {
        console.error("❌ [Cotação] Erro na carga inicial:", error);
    }
}

async function setupRateioSelector() {
    const select = document.getElementById('select-rateio-competencia');
    const preview = document.getElementById('rateio-preview');
    
    try {
        const closedComp = await queryDocuments('rateio_competencias', ['status', '==', 'fechado']);
        if (closedComp.length > 0) {
            closedComp.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.innerText = `Sim - ${getMesNome(c.mes)}/${c.ano}`;
                select.appendChild(opt);
            });
        }
        
        select.addEventListener('change', () => {
            preview.style.display = select.value ? 'block' : 'none';
        });
    } catch (e) { console.error("Erro ao carregar rateios:", e); }
}

function getMesNome(mes) {
    const nomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return nomes[mes - 1];
}

/**
 * Gera o próximo ID sequencial no formato REQ-MM-AAAA_NNNN
 */
async function generateNextID() {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const aaaa = now.getFullYear();
    const prefix = `REQ-${mm}-${aaaa}_`;

    try {
        // Busca o último ID do mês atual
        // Ordenação por ID decrescente para pegar o maior número
        const lastDocs = await queryDocuments('solicitacao_cotacao', null, 1); 
        // Nota: Como o Firestore não suporta 'startsWith' nativamente na queryDocuments genérica, 
        // vamos buscar os mais recentes e filtrar ou usar um contador central.
        // Para maior robustez, buscaremos os IDs que começam com o prefixo do mês.
        
        let nextNum = 1;
        if (lastDocs && lastDocs.length > 0) {
            // Filtra manualmente os IDs do mês atual nos documentos recentes
            const monthDocs = lastDocs.filter(d => d.id.startsWith(prefix));
            if (monthDocs.length > 0) {
                const lastId = monthDocs[0].id;
                const lastNum = parseInt(lastId.split('_')[1]);
                nextNum = lastNum + 1;
            }
        }

        return `${prefix}${String(nextNum).padStart(4, '0')}`;
    } catch (error) {
        console.warn("⚠️ Erro ao gerar ID sequencial, usando fallback 0001:", error);
        return `${prefix}0001`;
    }
}

function setupToggles() {
    const handleToggle = (checkbox, wrapper, label, activeBg) => {
        checkbox.addEventListener('change', () => {
            wrapper.style.display = checkbox.checked ? 'block' : 'none';
            label.style.background = checkbox.checked ? activeBg : 'rgba(255,255,255,0.05)';
            label.style.color = checkbox.checked ? 'var(--accent-primary)' : 'var(--text-secondary)';
            if (checkbox.checked && wrapper.querySelector('.item-row') === null) addNivel(checkbox.id.split('-')[1]);
            if (!checkMaterial.checked && !checkServico.checked) {
                checkbox.checked = true;
                checkbox.dispatchEvent(new Event('change'));
            }
        });
    };
    handleToggle(checkMaterial, wrapperMateriais, document.getElementById('label-material'), 'rgba(242, 101, 34, 0.1)');
    handleToggle(checkServico, wrapperServicos, document.getElementById('label-servico'), 'rgba(96, 165, 250, 0.1)');
}

function setupAddButtons() {
    document.querySelectorAll('.btn-add-item').forEach(btn => {
        btn.onclick = () => addNivel(btn.dataset.type);
    });
}

function addNivel(tipo) {
    const container = tipo === 'material' ? containerMateriais : containerServicos;
    const accentColor = tipo === 'material' ? 'var(--accent-primary)' : '#60a5fa';
    const div = document.createElement('div');
    div.className = 'item-row';
    div.style.marginBottom = '15px';
    div.innerHTML = `
        <div style="display: grid; grid-template-columns: 2fr 80px 80px 40px; gap: 10px; align-items: flex-end;">
            <div class="form-group" style="position: relative;">
                <label style="font-size: 9px; opacity: 0.6;">BUSCAR ${tipo.toUpperCase()}</label>
                <input type="text" class="input-premium item-search" placeholder="Digite para buscar..." required autocomplete="off">
                <div class="autocomplete-results" style="display: none; position: absolute; top: 100%; left: 0; right: 0; background: #1a1f2e; border: 1px solid ${accentColor}; border-radius: 8px; z-index: 100; max-height: 200px; overflow-y: auto;"></div>
            </div>
            <div class="form-group">
                <label style="font-size: 9px; opacity: 0.6;">QTD</label>
                <input type="number" class="input-premium item-qty" value="1" min="1" required>
            </div>
            <div class="form-group">
                <label style="font-size: 9px; opacity: 0.6;">UN</label>
                <input type="text" class="input-premium item-unit" placeholder="UN" readonly>
            </div>
            <button type="button" class="btn-remove" style="height: 38px; color: var(--accent-error); background: none; border: none; font-size: 1.5rem; cursor: pointer;">&times;</button>
        </div>
    `;
    container.appendChild(div);
    setupItemLogic(div, tipo);
}

function setupItemLogic(row, tipo) {
    const searchInput = row.querySelector('.item-search');
    const resultsDiv = row.querySelector('.autocomplete-results');
    const unitInput = row.querySelector('.item-unit');
    const accentColor = tipo === 'material' ? 'var(--accent-primary)' : '#60a5fa';

    searchInput.addEventListener('input', async (e) => {
        const query = e.target.value;
        if (query.length < 2) { resultsDiv.style.display = 'none'; return; }
        const matches = await searchCatalog(query, tipo);
        if (matches.length > 0) {
            resultsDiv.innerHTML = matches.map(m => `
                <div class="result-item" data-full='${JSON.stringify(m)}' 
                     style="padding: 10px; cursor: pointer; color: #fff; border-bottom: 1px solid rgba(255,255,255,0.05); font-size: 13px;">
                    ${m.nome} <span style="float: right; color: ${accentColor}; font-size: 10px;">${m.unidade}</span>
                </div>
            `).join('');
            resultsDiv.style.display = 'block';
            resultsDiv.querySelectorAll('.result-item').forEach(item => {
                item.onclick = () => {
                    const productData = JSON.parse(item.dataset.full);
                    searchInput.value = productData.nome;
                    unitInput.value = productData.unidade;
                    searchInput.dataset.fullProduct = item.dataset.full;
                    resultsDiv.style.display = 'none';
                };
            });
        } else { resultsDiv.style.display = 'none'; }
    });
    document.addEventListener('click', (e) => { if (!row.contains(e.target)) resultsDiv.style.display = 'none'; });
    row.querySelector('.btn-remove').onclick = () => { if (row.parentElement.querySelectorAll('.item-row').length > 1) row.remove(); };
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser || !userProfile) return alert("Sessão inválida.");

    try {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>Gerando Protocolo...</span>';

        const nextID = await generateNextID();
        const itens = [];
        const processRows = (rows, tipoPadrao) => {
            rows.forEach(row => {
                const searchInput = row.querySelector('.item-search');
                const rawProduct = searchInput.dataset.fullProduct;
                let itemData = rawProduct ? JSON.parse(rawProduct) : { nome: searchInput.value, tipo: tipoPadrao };
                itens.push({
                    ...itemData,
                    quantidade: parseFloat(row.querySelector('.item-qty').value),
                    unidade: row.querySelector('.item-unit').value,
                    solicitadoEm: new Date().toISOString()
                });
            });
        };
        if (checkMaterial.checked) processRows(containerMateriais.querySelectorAll('.item-row'), 'produto');
        if (checkServico.checked) processRows(containerServicos.querySelectorAll('.item-row'), 'servico');

        const frete = parseFloat(document.getElementById('input-frete').value) || 0;
        const aprovadores = await getAprovadoresNecessarios(frete, 'BRL');

        const requisicao = {
            idProtocolo: nextID,
            tipo: 'cotacao_hibrida',
            solicitante: {
                uid: currentUser.uid,
                nome: userProfile.nome,
                email: userProfile.email,
                centroCustoId: inputCCId.value,
                centroCustoNome: displayCC.innerText
            },
            freteEstimado: frete,
            itens: itens,
            observacoes: document.getElementById('input-obs').value,
            rateioCompetenciaId: document.getElementById('select-rateio-competencia').value || null,
            status: 'pendente_cotacao',
            aprovadoresNecessarios: aprovadores,
            criadoEm: new Date().toISOString()
        };

        // Salva com ID personalizado
        await setDocument('solicitacao_cotacao', nextID, requisicao);
        
        alert(`✅ Requisição ${nextID} protocolada com sucesso!`);
        window.location.href = '../central-compras.html';

    } catch (error) { alert("❌ Erro: " + error.message); }
    finally { btnSubmit.disabled = false; btnSubmit.innerHTML = '<span>Enviar para Cotação</span>'; }
});

observeAuthState((user) => { if (user) { currentUser = user; init(); } else window.location.href = '../../../login.html'; });
