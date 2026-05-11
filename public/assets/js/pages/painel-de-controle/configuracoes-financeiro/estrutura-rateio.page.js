/**
 * Rateio Dinâmico Mensal Logic - Saipos
 * Based on Rule: .agents/rules/prompt_antigravity_rateio_dinamico_ate_12000.md
 */

import { getAllDocuments, addDocument, updateDocument, getDocument } from '/projeto_compras/public/assets/js/firebase/firebase.firestore.js';
import { observeAuthState } from '/projeto_compras/public/assets/js/firebase/firebase.auth.js';

const viewList = document.getElementById('view-list');
const viewDetail = document.getElementById('view-detail');
const compListContainer = document.getElementById('competencias-list');
const detailContent = document.getElementById('detail-content');
const btnNew = document.getElementById('btn-new-competencia');
const formComp = document.getElementById('form-competencia');

const COLLECTION_COMPETENCIAS = 'rateio_competencias';
const COLLECTION_USUARIOS = 'usuarios';
const COLLECTION_CENTROS = 'centros_de_custo';

let activeCompetencia = null;
let allUsers = [];
let allCentros = [];

async function init() {
    observeAuthState((user) => {
        if (user) {
            loadCompetencias();
            setupMenu();

            const btnHistory = document.getElementById('btn-history');
            if (btnHistory) {
                btnHistory.addEventListener('click', () => {
                    viewDetail.style.display = 'none';
                    viewList.style.display = 'block';
                    loadCompetencias();
                });
            }
        } else {
            window.location.href = '../../login.html';
        }
    });
}

async function loadCompetencias() {
    compListContainer.innerHTML = `<p style="text-align: center; padding: 3rem; color: var(--text-secondary);">Carregando competências...</p>`;
    try {
        const data = await getAllDocuments(COLLECTION_COMPETENCIAS);
        renderCompetenciaList(data);
    } catch (error) {
        console.error("Erro ao carregar competências:", error);
    }
}

function renderCompetenciaList(data) {
    if (data.length === 0) {
        compListContainer.innerHTML = `<p style="text-align: center; padding: 3rem; color: var(--text-secondary);">Nenhuma competência mensal encontrada. Crie a primeira para começar.</p>`;
        return;
    }

    compListContainer.innerHTML = data.map(c => {
        const isClosed = c.status === 'fechado';
        const numRegras = (c.regras_parceiros || []).length;
        const resumo = c.resumo_texto || (isClosed ? `${c.total_colaboradores || 0} Colaboradores` : 'Em processamento...');
        
        return `
            <div class="glass-card competencia-card" onclick="window.loadDetail('${c.id}')" style="padding: var(--space-6); margin-bottom: var(--space-4); display: flex; align-items: center; gap: var(--space-8); transition: 0.3s; border: 1px solid rgba(255,255,255,0.03);">
                <div style="min-width: 100px; text-align: center; border-right: 1px solid var(--border-glass); padding-right: var(--space-6);">
                    <h3 style="font-size: 1.4rem; color: #fff; margin-bottom: 2px;">${c.competencia_mes}</h3>
                    <p style="font-size: 11px; color: var(--accent-primary); font-weight: 700; letter-spacing: 1px;">${c.competencia_ano}</p>
                </div>

                <div style="flex: 1;">
                    <p style="font-size: 13px; color: #fff; font-weight: 600; margin-bottom: 4px;">${c.descricao || 'Sem descrição cadastrada'}</p>
                    <div style="display: flex; gap: var(--space-6); align-items: center; margin-bottom: 4px;">
                        <span style="font-size: 11px; color: var(--text-secondary); display: flex; align-items: center; gap: 4px;">
                            👤 ${resumo}
                        </span>
                        ${numRegras > 0 ? `
                        <span style="font-size: 11px; color: var(--text-secondary); display: flex; align-items: center; gap: 4px;">
                            🤝 ${numRegras} Regras de Parceiros
                        </span>
                        ` : ''}
                    </div>
                    <p style="font-size: 10px; color: var(--text-muted);">
                        🖋️ Responsável: ${isClosed ? (c.closed_by || c.criado_por || 'N/D') : (c.criado_por || 'Sistema')}
                    </p>
                </div>

                <div style="text-align: right; min-width: 150px;">
                    <div style="margin-bottom: var(--space-2);">
                        <span class="status-pill status-${c.status}" style="font-size: 10px; padding: 4px 12px;">${c.status.toUpperCase()}</span>
                    </div>
                    ${isClosed && c.closed_at ? `
                        <p style="font-size: 10px; color: var(--text-secondary);">Fechado em: ${new Date(c.closed_at).toLocaleDateString('pt-BR')}</p>
                    ` : `
                        <p style="font-size: 10px; color: var(--accent-primary);">Aguardando fechamento</p>
                    `}
                </div>
            </div>
        `;
    }).join('');
}

window.loadDetail = async (id) => {
    viewList.style.display = 'none';
    viewDetail.style.display = 'block';
    detailContent.innerHTML = `<p style="text-align: center; padding: 5rem; color: var(--text-secondary);">Sincronizando dados...</p>`;

    try {
        console.log("📡 Buscando detalhes da competência:", id);
        const [comp, users, centros] = await Promise.all([
            getDocument(COLLECTION_COMPETENCIAS, id),
            getAllDocuments(COLLECTION_USUARIOS),
            getAllDocuments(COLLECTION_CENTROS)
        ]);

        console.log("👥 Lista de Usuários completa:", users);
        console.log("🏢 Lista de Centros completa:", centros);

        activeCompetencia = comp;
        allUsers = users;
        allCentros = centros;

        console.log(`📊 Sincronização: ${users.length} usuários e ${centros.length} centros encontrados.`);
        showSection('resumo');
    } catch (error) {
        console.error("Erro ao carregar detalhe:", error);
        detailContent.innerHTML = `<p style="color: var(--accent-error); text-align: center;">Erro ao carregar dados do banco.</p>`;
    }
};

function showSection(section) {
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.classList.toggle('active', item.dataset.section === section);
    });

    switch(section) {
        case 'resumo': renderResumo(); break;
        case 'headcount': renderHeadcount(); break;
        case 'parceiros': renderParceiros(); break;
    }
}

function renderResumo() {
    const isManual = activeCompetencia.modo === 'manual';
    const totalHeadcount = isManual ? (activeCompetencia.total_manual || 0) : allUsers.length;
    const statusComp = activeCompetencia.status || 'rascunho';
    const isClosed = statusComp === 'fechado';

    // Distribuição de dados
    const distribuicao = {};
    if (isManual) {
        (activeCompetencia.linhas_manuais || []).forEach(l => {
            distribuicao[l.centroId] = l.qtd;
        });
    } else {
        allUsers.forEach(u => {
            const centroObj = allCentros.find(c => c.id === u.centroCusto || c.nome === u.centroCusto);
            const ccId = centroObj ? centroObj.id : 'não_definido';
            if (!distribuicao[ccId]) distribuicao[ccId] = 0;
            distribuicao[ccId]++;
        });
    }

    const linhas = allCentros.map(centro => {
        const qtd = distribuicao[centro.id] || 0;
        const percent = totalHeadcount > 0 ? (qtd / totalHeadcount) * 100 : 0;
        return { centroId: centro.id, centroNome: centro.nome, qtd, percent };
    }).filter(l => isManual || l.qtd > 0);

    detailContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-6);">
            <h2>Resumo: ${activeCompetencia.competencia_mes}/${activeCompetencia.competencia_ano}</h2>
            ${!isClosed ? `
            <div style="display: flex; gap: var(--space-2); background: rgba(255,255,255,0.05); padding: 4px; border-radius: var(--radius-md);">
                <button class="tab-btn ${!isManual ? 'active' : ''}" onclick="window.setModo('auto')" style="padding: 5px 15px; font-size: 11px;">Automático (Base)</button>
                <button class="tab-btn ${isManual ? 'active' : ''}" onclick="window.setModo('manual')" style="padding: 5px 15px; font-size: 11px;">Edição Manual</button>
            </div>
            ` : `<div class="status-pill status-fechado" style="font-size: 12px; padding: 8px 16px;">🔐 COMPETÊNCIA FECHADA</div>`}
        </div>
        
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4); margin-bottom: var(--space-8);">
            <div class="summary-box">
                <p style="font-size: 12px; color: var(--text-secondary);">Total Headcount</p>
                <h3 id="display-total-headcount" style="font-size: 2rem;">${totalHeadcount}</h3>
            </div>
            <div class="summary-box">
                <p style="font-size: 12px; color: var(--text-secondary);">Origem dos Dados</p>
                <h3 style="font-size: 1.2rem; margin-top: 10px; color: var(--accent-primary);">${isManual ? 'DIGITAÇÃO MANUAL' : 'CADASTRO USUÁRIOS'}</h3>
            </div>
            <div class="summary-box">
                <p style="font-size: 12px; color: var(--text-secondary);">Mês Referência</p>
                <h3 style="font-size: 1.2rem; margin-top: 10px; color: var(--accent-primary);">${activeCompetencia.competencia_mes}/${activeCompetencia.competencia_ano}</h3>
            </div>
        </div>

        <table class="premium-table">
            <thead>
                <tr>
                    <th style="width: 40px;"></th>
                    <th>CENTRO DE CUSTO</th>
                    <th style="text-align: center; width: 120px;">HEADCOUNT</th>
                    <th style="text-align: center; width: 150px;">PERCENTUAL (%)</th>
                </tr>
            </thead>
            <tbody id="table-rateio-body">
                ${linhas.map(l => {
                    const usuariosDoCentro = allUsers.filter(u => {
                        const cObj = allCentros.find(c => c.id === u.centroCusto || c.nome === u.centroCusto);
                        return cObj && cObj.id === l.centroId;
                    });

                    return `
                    <tr class="expandable-row" onclick="window.toggleRow('${l.centroId}')" style="cursor: pointer;">
                        <td style="text-align: center; color: var(--accent-primary);">
                            <span id="icon-${l.centroId}" style="display: inline-block; transition: 0.3s;">▶</span>
                        </td>
                        <td style="font-weight: 600;">${l.centroNome}</td>
                        <td style="text-align: center;">
                            ${isManual && !isClosed
                                ? `<input type="number" class="input-premium manual-qtd" data-cc="${l.centroId}" value="${l.qtd}" style="text-align: center; width: 70px;" oninput="window.recalcManual()" onclick="event.stopPropagation()">` 
                                : l.qtd}
                        </td>
                        <td style="text-align: center; font-weight: 700; color: ${l.percent > 0 ? 'var(--accent-primary)' : 'var(--text-secondary)'};">
                            <span class="row-percent">${l.percent.toFixed(4)}%</span>
                        </td>
                    </tr>
                    <tr id="details-${l.centroId}" style="display: none; background: rgba(255,255,255,0.01);">
                        <td colspan="4" style="padding: 0;">
                            <div style="padding: var(--space-4) var(--space-12); border-left: 2px solid var(--accent-primary);">
                                <p style="font-size: 11px; color: var(--text-secondary); margin-bottom: var(--space-3); text-transform: uppercase; letter-spacing: 1px;">Colaboradores vinculados:</p>
                                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--space-2);">
                                    ${usuariosDoCentro.length > 0 
                                        ? usuariosDoCentro.map(u => `<div style="font-size: 13px; color: var(--text-primary);">• ${u.nome}</div>`).join('')
                                        : '<div style="font-size: 13px; color: var(--text-secondary); font-style: italic;">Nenhum colaborador vinculado na base.</div>'
                                    }
                                </div>
                            </div>
                        </td>
                    </tr>
                `}).join('')}
            </tbody>
        </table>

        ${isManual && !isClosed ? `
            <div style="margin-top: var(--space-6); display: flex; justify-content: flex-end;">
                <button class="btn-premium" onclick="window.saveManualData()">Salvar Dados Manuais</button>
            </div>
        ` : ''}
    `;

    // Visibilidade do botão de fechar
    const btnClose = document.getElementById('btn-close-competencia');
    if (btnClose) btnClose.style.display = isClosed ? 'none' : 'block';
}

window.showClosingTerm = () => {
    document.getElementById('closing-comp-id').textContent = `${activeCompetencia.competencia_mes}/${activeCompetencia.competencia_ano}`;
    document.getElementById('check-ciencia').checked = false;
    document.getElementById('confirm-final-close').disabled = true;
    document.getElementById('modal-fechamento').style.display = 'flex';
};

window.processFinalClosing = async () => {
    try {
        // Calcula o resumo final para salvar no card
        const isManual = activeCompetencia.modo === 'manual';
        const total = isManual ? (activeCompetencia.total_manual || 0) : allUsers.length;
        
        const userLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{"email": "admin@saipos.com"}');
        const loginResponsavel = userLogado.email || userLogado.login || userLogado.nome || 'desconhecido';
        
        await updateDocument(COLLECTION_COMPETENCIAS, activeCompetencia.id, {
            status: 'fechado',
            total_colaboradores: total,
            closed_at: new Date().toISOString(),
            closed_by: loginResponsavel,
            // Snapshot para o card
            resumo_texto: isManual ? 'Definido Manualmente' : `Baseado em ${total} colaboradores`
        });
        
        document.getElementById('modal-fechamento').style.display = 'none';
        alert("🔒 Competência fechada com sucesso!");
        
        window.loadDetail(activeCompetencia.id);
    } catch (e) {
        alert("Erro ao processar fechamento.");
    }
};

function renderHeadcount() {
    detailContent.innerHTML = `
        <h2 style="margin-bottom: var(--space-6);">Base de Colaboradores</h2>
        <p style="color: var(--text-secondary); margin-bottom: var(--space-6);">Lista de colaboradores considerados para esta competência (${allUsers.length} total).</p>
        
        <table class="premium-table">
            <thead>
                <tr>
                    <th>COLABORADOR</th>
                    <th>CENTRO DE CUSTO</th>
                </tr>
            </thead>
            <tbody>
                ${allUsers.map(u => {
                    // Tenta achar por ID ou por Nome (caso o campo guarde o nome direto)
                    const centro = allCentros.find(c => c.id === u.centroCusto || c.nome === u.centroCusto) || { nome: 'Não Definido' };
                    if (u.centroCusto && centro.nome === 'Não Definido') {
                        console.warn(`⚠️ Usuário [${u.nome}] tem centro [${u.centroCusto}] mas não casou com nenhum da lista.`);
                    }
                    return `
                    <tr>
                        <td>${u.nome}</td>
                        <td>${centro.nome}</td>
                    </tr>`;
                }).join('')}
            </tbody>
        </table>
    `;
}

function renderParceiros() {
    const regras = activeCompetencia.regras_parceiros || [];
    const isClosed = activeCompetencia.status === 'fechado';

    detailContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-6);">
            <div>
                <h2>Regras de Parceiros (Manual)</h2>
                <p style="font-size: 12px; color: var(--text-secondary);">Defina exceções de rateio para fornecedores específicos.</p>
            </div>
            <div style="display: flex; gap: var(--space-2);">
                <button class="btn-premium" onclick="window.showManageParceiros()" style="font-size: 11px; padding: 8px 16px; background: rgba(255,255,255,0.05);">⚙️ Gerenciar Nomes</button>
                ${!isClosed ? `
                    <button class="btn-premium" onclick="window.showModalRegra()" style="font-size: 11px; padding: 8px 16px;">+ Nova Regra</button>
                ` : ''}
            </div>
        </div>

        <div id="regras-lista" style="display: flex; flex-direction: column; gap: var(--space-4);">
            ${regras.length === 0 ? `
                <div class="glass-card" style="padding: var(--space-12); text-align: center;">
                    <p style="color: var(--text-secondary); margin-bottom: var(--space-4);">Nenhuma regra manual definida para esta competência.</p>
                </div>
            ` : regras.map((r, idx) => `
                <div class="glass-card" style="padding: var(--space-6); border-left: 4px solid var(--accent-primary);">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--space-4);">
                        <h3 style="color: #fff;">${r.parceiro}</h3>
                        ${!isClosed ? `<button onclick="window.deleteRegra(${idx})" style="background: none; border: none; color: var(--accent-error); cursor: pointer; font-size: 11px;">Excluir</button>` : ''}
                    </div>
                    <div style="display: flex; flex-wrap: wrap; gap: var(--space-6);">
                        ${r.distribuicao.map(d => `
                            <div style="font-size: 12px;">
                                <span style="color: var(--text-secondary);">${d.centroNome}:</span>
                                <span style="font-weight: 700; color: var(--accent-primary); margin-left: 4px;">${parseFloat(d.percent).toFixed(2)}%</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>

        <!-- Área de Gestão de Nomes (Escondida por padrão) -->
        <div id="manage-parceiros-area" style="display: none; margin-top: var(--space-12); border-top: 1px solid var(--border-glass); padding-top: var(--space-8);">
            <h3 style="margin-bottom: var(--space-4);">Cadastro de Nomes de Parceiros</h3>
            <div style="display: flex; gap: var(--space-2); margin-bottom: var(--space-6);">
                <input type="text" id="new-parceiro-name" class="input-premium" placeholder="Ex: AWS, Salesforce, Limpeza..." style="flex: 1;">
                <button class="btn-premium" onclick="window.saveNewParceiroName()">Cadastrar</button>
            </div>
            <div id="nomes-parceiros-lista" style="display: flex; flex-wrap: wrap; gap: var(--space-2);">
                <!-- Nomes carregados do banco -->
            </div>
        </div>
    `;
    loadParceirosNames();
}

async function loadParceirosNames() {
    const container = document.getElementById('nomes-parceiros-lista');
    if (!container) return;
    
    try {
        const config = await getDocument('configuracoes', 'nomes_parceiros');
        const nomes = config ? config.lista : ['Traction', 'Code Builder', 'Data Center'];
        
        container.innerHTML = nomes.map(n => `
            <div class="status-pill" style="background: rgba(255,255,255,0.05); display: flex; align-items: center; gap: 8px;">
                ${n}
                <span onclick="window.removeParceiroName('${n}')" style="cursor: pointer; color: var(--accent-error); font-weight: bold;">×</span>
            </div>
        `).join('');

        // Atualiza o select do modal também
        const select = document.getElementById('regra-parceiro-nome');
        if (select) {
            select.innerHTML = nomes.map(n => `<option value="${n}">${n}</option>`).join('') + '<option value="Outro">Outro...</option>';
        }
    } catch (e) {
        console.error("Erro ao carregar nomes de parceiros", e);
    }
}

window.showManageParceiros = () => {
    const area = document.getElementById('manage-parceiros-area');
    area.style.display = area.style.display === 'none' ? 'block' : 'none';
};

window.saveNewParceiroName = async () => {
    const input = document.getElementById('new-parceiro-name');
    const name = input.value.trim();
    if (!name) return;

    try {
        const config = await getDocument('configuracoes', 'nomes_parceiros') || { lista: [] };
        if (config.lista.includes(name)) {
            alert("Este nome já está cadastrado.");
            return;
        }
        config.lista.push(name);
        await addDocument('configuracoes', config, 'nomes_parceiros');
        input.value = '';
        loadParceirosNames();
    } catch (e) {
        alert("Erro ao cadastrar nome.");
    }
};

window.removeParceiroName = async (name) => {
    if (!confirm(`Remover "${name}" da lista de parceiros?`)) return;
    try {
        const config = await getDocument('configuracoes', 'nomes_parceiros');
        config.lista = config.lista.filter(n => n !== name);
        await addDocument('configuracoes', config, 'nomes_parceiros');
        loadParceirosNames();
    } catch (e) {
        alert("Erro ao remover nome.");
    }
};

window.showModalRegra = () => {
    document.getElementById('modal-regra-parceiro').style.display = 'flex';
    document.getElementById('regra-cc-body').innerHTML = '';
    document.getElementById('regra-total-percent').textContent = '0.00%';
    document.getElementById('btn-save-regra').disabled = true;
    window.addRuleRow(); // Começa com uma linha
};

window.addRuleRow = () => {
    const tbody = document.getElementById('regra-cc-body');
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td>
            <select class="input-premium cc-select" style="padding: 4px; font-size: 11px;" onchange="window.updateRuleRowHeadcount(this)">
                <option value="">Selecione...</option>
                ${allCentros.map(c => `<option value="${c.id}">${c.nome}</option>`).join('')}
            </select>
        </td>
        <td>
            <input type="number" step="1" class="input-premium cc-weight" value="0" style="padding: 4px; font-size: 11px; text-align: center;" oninput="window.recalcRegraTotal()">
        </td>
        <td style="text-align: center; font-weight: bold; color: var(--accent-primary);" class="row-calculated-percent">0.00%</td>
        <td style="text-align: center;">
            <button type="button" onclick="this.closest('tr').remove(); window.recalcRegraTotal();" style="background: none; border: none; color: var(--accent-error); cursor: pointer;">×</button>
        </td>
    `;
    tbody.appendChild(tr);
};

window.updateRuleRowHeadcount = (select) => {
    const ccId = select.value;
    if (!ccId) return;

    // 1. Impedir repetição de centro de custo
    const allSelects = document.querySelectorAll('.cc-select');
    let count = 0;
    allSelects.forEach(s => { if(s.value === ccId) count++; });

    if (count > 1) {
        alert("⚠️ Este Centro de Custo já foi adicionado a esta regra.");
        select.value = "";
        return;
    }

    // 2. Busca o headcount real atual desse centro
    const totalCC = allUsers.filter(u => {
        const cObj = allCentros.find(c => c.id === u.centroCusto || c.nome === u.centroCusto);
        return cObj && cObj.id === ccId;
    }).length;

    const row = select.closest('tr');
    const inputWeight = row.querySelector('.cc-weight');
    inputWeight.value = totalCC;
    window.recalcRegraTotal();
};

window.recalcRegraTotal = () => {
    const weights = document.querySelectorAll('.cc-weight');
    let totalWeight = 0;
    weights.forEach(p => totalWeight += parseFloat(p.value || 0));
    
    const rows = document.querySelectorAll('#regra-cc-body tr');
    rows.forEach(row => {
        const weight = parseFloat(row.querySelector('.cc-weight').value || 0);
        const percent = totalWeight > 0 ? (weight / totalWeight) * 100 : 0;
        row.querySelector('.row-calculated-percent').textContent = percent.toFixed(2) + '%';
    });

    const display = document.getElementById('regra-total-percent');
    display.textContent = totalWeight > 0 ? 'Total: 100.00%' : 'Total: 0.00%';
    display.style.color = totalWeight > 0 ? '#34d399' : 'var(--accent-error)';
    
    document.getElementById('btn-save-regra').disabled = totalWeight <= 0;
};

document.getElementById('form-regra-parceiro').addEventListener('submit', async (e) => {
    e.preventDefault();
    const parceiro = document.getElementById('regra-parceiro-nome').value;
    const rows = document.querySelectorAll('#regra-cc-body tr');
    const distribuicao = [];
    
    let totalWeight = 0;
    rows.forEach(row => totalWeight += parseFloat(row.querySelector('.cc-weight').value || 0));

    rows.forEach(row => {
        const select = row.querySelector('.cc-select');
        const weight = parseFloat(row.querySelector('.cc-weight').value || 0);
        const percent = totalWeight > 0 ? (weight / totalWeight) * 100 : 0;
        
        distribuicao.push({
            centroId: select.value,
            centroNome: select.options[select.selectedIndex].text,
            weight: weight,
            percent: percent
        });
    });

    const novasRegras = [...(activeCompetencia.regras_parceiros || []), { parceiro, distribuicao }];

    try {
        await updateDocument(COLLECTION_COMPETENCIAS, activeCompetencia.id, {
            regras_parceiros: novasRegras,
            modificadoEm: new Date().toISOString()
        });
        activeCompetencia.regras_parceiros = novasRegras;
        document.getElementById('modal-regra-parceiro').style.display = 'none';
        renderParceiros();
    } catch (err) {
        alert("Erro ao salvar regra.");
    }
});

window.deleteRegra = async (index) => {
    if (!confirm("Deseja excluir esta regra?")) return;
    const novasRegras = [...activeCompetencia.regras_parceiros];
    novasRegras.splice(index, 1);

    try {
        await updateDocument(COLLECTION_COMPETENCIAS, activeCompetencia.id, {
            regras_parceiros: novasRegras
        });
        activeCompetencia.regras_parceiros = novasRegras;
        renderParceiros();
    } catch (e) {
        alert("Erro ao excluir regra.");
    }
};

document.getElementById('btn-add-cc-regra').addEventListener('click', window.addRuleRow);

function setupMenu() {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', () => showSection(item.dataset.section));
    });
}

btnNew.addEventListener('click', () => {
    document.getElementById('modal-competencia').style.display = 'flex';
});

formComp.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const mes = document.getElementById('comp-mes').value;
    const ano = document.getElementById('comp-ano').value;
    const desc = document.getElementById('comp-desc').value;
    const customId = `${mes}-${ano}`; // Nomeclatura solicitada: MM-AAAA

    try {
        // 1. Verificar se já existe este rateio no banco
        console.log(`🔍 Verificando se ${customId} já existe...`);
        const existing = await getDocument(COLLECTION_COMPETENCIAS, customId);
        
        if (existing) {
            alert(`⚠️ Atenção: Já existe um rateio cadastrado para a competência ${customId}. Não é permitido duplicar gravações.`);
            return;
        }

        const userLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{"email": "admin@saipos.com"}');
        const loginResponsavel = userLogado.email || userLogado.login || userLogado.nome || 'desconhecido';

        const payload = {
            competencia_mes: mes,
            competencia_ano: ano,
            descricao: desc,
            status: 'rascunho',
            total_colaboradores: 0,
            modo: 'auto',
            criado_por: loginResponsavel,
            created_at: new Date().toISOString()
        };

        console.log(`📡 Gravando nova competência com ID: ${customId}...`, payload);
        const newDoc = await addDocument(COLLECTION_COMPETENCIAS, payload, customId);
        
        // Fecha o modal
        document.getElementById('modal-competencia').style.display = 'none';
        formComp.reset();

        // Abre automaticamente o detalhe
        window.loadDetail(customId);
        
    } catch (error) {
        console.error("Erro ao criar competência:", error);
        alert("Erro ao salvar: " + (error.message || "Erro desconhecido"));
    }
});

window.toggleRow = (ccId) => {
    const detailsRow = document.getElementById(`details-${ccId}`);
    const icon = document.getElementById(`icon-${ccId}`);
    
    if (detailsRow.style.display === 'none') {
        detailsRow.style.display = 'table-row';
        icon.style.transform = 'rotate(90deg)';
    } else {
        detailsRow.style.display = 'none';
        icon.style.transform = 'rotate(0deg)';
    }
};

window.setModo = async (modo) => {
    activeCompetencia.modo = modo;
    await updateDocument(COLLECTION_COMPETENCIAS, activeCompetencia.id, { modo });
    renderResumo();
};

window.recalcManual = () => {
    const inputs = document.querySelectorAll('.manual-qtd');
    let total = 0;
    inputs.forEach(i => total += parseInt(i.value || 0));
    
    document.getElementById('display-total-headcount').textContent = total;
    
    inputs.forEach(input => {
        const row = input.closest('tr');
        const percentSpan = row.querySelector('.row-percent');
        const qtd = parseInt(input.value || 0);
        const p = total > 0 ? (qtd / total) * 100 : 0;
        percentSpan.textContent = p.toFixed(4) + '%';
    });
};

window.saveManualData = async () => {
    const inputs = document.querySelectorAll('.manual-qtd');
    const linhasManuais = [];
    let total = 0;
    
    inputs.forEach(input => {
        const qtd = parseInt(input.value || 0);
        total += qtd;
        linhasManuais.push({
            centroId: input.dataset.cc,
            qtd: qtd
        });
    });

    try {
        await updateDocument(COLLECTION_COMPETENCIAS, activeCompetencia.id, {
            linhas_manuais: linhasManuais,
            total_manual: total,
            modificadoEm: new Date().toISOString()
        });
        alert("Dados manuais salvos com sucesso!");
        activeCompetencia.linhas_manuais = linhasManuais;
        activeCompetencia.total_manual = total;
        renderResumo();
    } catch (e) {
        alert("Erro ao salvar dados manuais.");
    }
};

init();
