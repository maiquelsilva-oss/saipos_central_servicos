import { getAllDocuments, getDocument, addDocument } from '../../../firebase/firebase.firestore.js';
import { observeAuthState } from '../../../firebase/firebase.auth.js';

const alcadasBody = document.getElementById('alcadas-body');
const btnSave = document.getElementById('btn-save-alcadas');

const COLLECTION_ALCADAS = '/matriz_alcadas';
const DOC_ID = 'config';

let gestores = [];
let activeCurrency = 'BRL';
let matrixState = {
    BRL: [],
    USD: [],
    EUR: []
};

async function init() {
    try {
        console.log("🚀 [Matriz] Sincronizando Esteira Multimoedas...");

        // 1. Carregar Gestores
        const allUsers = await getAllDocuments('usuarios');
        gestores = allUsers.filter(u => u.isManager === true);
        
        // 2. Carregar Configuração Salva
        const docRules = await getDocument(COLLECTION_ALCADAS, DOC_ID);
        if (docRules) {
            matrixState.BRL = docRules.niveis_brl || [];
            matrixState.USD = docRules.niveis_usd || [];
            matrixState.EUR = docRules.niveis_eur || [];
        }

        // Garantir que haja pelo menos um nível se estiver vazio
        ['BRL', 'USD', 'EUR'].forEach(m => {
            if (matrixState[m].length === 0) {
                matrixState[m] = [{ id: 'nv' + Date.now() + m, nome: 'Nível 1', min: 0, max: 1000, aprovadores: [] }];
            }
        });

        renderTable();
    } catch (err) {
        console.error("❌ [Matriz] Erro na inicialização:", err);
    }
}

function renderTable() {
    const niveis = matrixState[activeCurrency];
    
    alcadasBody.innerHTML = niveis.map((nivel, idx) => `
        <tr class="nivel-row" data-id="${nivel.id}">
            <td style="font-weight: 700; color: var(--accent-primary); vertical-align: middle; font-size: 14px;">
                ${nivel.nome}
            </td>
            <td>
                <input type="number" class="input-premium v-min" value="${nivel.min}" style="height: 40px; text-align: center; font-weight: 600; font-family: monospace; font-size: 14px;">
            </td>
            <td>
                <input type="number" class="input-premium v-max" value="${nivel.max}" style="height: 40px; text-align: center; font-weight: 600; font-family: monospace; font-size: 14px;">
            </td>
            <td>
                <div class="multi-select-container" style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05); border-radius: 10px; padding: 10px; max-height: 130px; overflow-y: auto;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px;">
                        ${gestores.map(g => `
                            <label class="gestor-label" style="font-size: 11px; display: flex; align-items: center; gap: 10px; cursor: pointer; padding: 6px 10px; background: rgba(255,255,255,0.02); border-radius: 6px;">
                                <input type="checkbox" class="gestor-check" value="${g.id}" ${nivel.aprovadores.includes(g.id) ? 'checked' : ''} style="accent-color: var(--accent-primary);">
                                <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${g.nome || 'Sem Nome'}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
            </td>
            <td style="text-align: center; vertical-align: middle;">
                <button type="button" onclick="window.removeNivel(${idx})" style="background: rgba(255, 68, 68, 0.1); border: 1px solid rgba(255, 68, 68, 0.2); color: #ff4444; width: 32px; height: 32px; border-radius: 8px; cursor: pointer; transition: all 0.3s; display: flex; align-items: center; justify-content: center; font-size: 18px; margin: 0 auto;">
                    &times;
                </button>
            </td>
        </tr>
    `).join('');
}

window.switchCurrency = (currency) => {
    // 1. Salva o estado da moeda atual antes de trocar
    captureCurrentState();

    // 2. Troca a moeda ativa
    activeCurrency = currency;

    // 3. Atualiza as abas no HTML
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.currency === currency);
    });

    // 4. Re-renderiza a tabela
    renderTable();
};

function captureCurrentState() {
    const rows = document.querySelectorAll('.nivel-row');
    matrixState[activeCurrency] = Array.from(rows).map(row => ({
        id: row.dataset.id,
        nome: row.cells[0].innerText.trim(),
        min: parseFloat(row.querySelector('.v-min').value) || 0,
        max: parseFloat(row.querySelector('.v-max').value) || 0,
        aprovadores: Array.from(row.querySelectorAll('.gestor-check:checked')).map(c => c.value)
    }));
}

window.addNivel = () => {
    const niveis = matrixState[activeCurrency];
    niveis.push({
        id: 'nv' + Date.now(),
        nome: 'Nível ' + (niveis.length + 1),
        min: 0,
        max: 0,
        aprovadores: []
    });
    renderTable();
};

window.removeNivel = (idx) => {
    matrixState[activeCurrency].splice(idx, 1);
    renderTable();
};

btnSave.addEventListener('click', async () => {
    btnSave.disabled = true;
    btnSave.innerHTML = '<span>Salvando Matrizes...</span>';

    try {
        // Captura o estado da moeda que está na tela
        captureCurrentState();

        await addDocument(COLLECTION_ALCADAS, {
            niveis_brl: matrixState.BRL,
            niveis_usd: matrixState.USD,
            niveis_eur: matrixState.EUR,
            modificadoEm: new Date().toISOString()
        }, DOC_ID);

        alert("✅ Matrizes de Alçadas (BRL, USD, EUR) salvas com sucesso!");
        renderTable();
    } catch (e) {
        alert("❌ Erro ao salvar: " + e.message);
    } finally {
        btnSave.disabled = false;
        btnSave.innerHTML = '<span>Salvar Matriz</span>';
    }
});

observeAuthState((user) => {
    if (user) init();
    else window.location.href = '../../login.html';
});
