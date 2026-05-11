import { observeAuthState } from '../../../firebase/firebase.auth.js';
import { getDocument, setDocument, queryDocuments, addDocument, getDocuments } from '../../../firebase/firebase.firestore.js';

const urlParams = new URLSearchParams(window.location.search);
const compId = urlParams.get('id');

const titulo = document.getElementById('competencia-titulo');
const statusBadge = document.getElementById('competencia-status');
const btnFechar = document.getElementById('btn-fechar-competencia');
const btnImportar = document.getElementById('btn-importar-csv');

const totalHeadcount = document.getElementById('total-headcount');
const totalCentros = document.getElementById('total-centros');
const totalPercentual = document.getElementById('total-percentual');
const diffArredondamento = document.getElementById('diff-arredondamento');

const tableResumo = document.getElementById('table-resumo').querySelector('tbody');
const tableColab = document.getElementById('table-colaboradores').querySelector('tbody');

let currentUser = null;
let competencia = null;
let colaboradoresBase = [];
let centrosCustoCalculados = [];

async function init() {
    if (!compId) return window.location.href = 'rateio-mensal.html';
    
    try {
        await loadData();
        setupTabs();
        setupEvents();
    } catch (error) {
        console.error("Erro ao carregar detalhes do rateio:", error);
    }
}

async function loadData() {
    competencia = await getDocument('rateio_competencias', compId);
    if (!competencia) return alert("Competência não encontrada.");

    titulo.innerText = `Competência: ${getMesNome(competencia.mes)} / ${competencia.ano}`;
    statusBadge.innerText = competencia.status;
    statusBadge.className = `badge status-${competencia.status}`;

    if (competencia.status !== 'rascunho') {
        btnFechar.style.display = 'none';
        btnImportar.style.display = 'none';
    }

    // Carregar colaboradores
    colaboradoresBase = await queryDocuments('rateio_base_colaboradores', ['competenciaId', '==', compId]);
    
    // Se for Março/2026 e estiver vazio, sugerir carga inicial (Seed)
    if (colaboradoresBase.length === 0 && competencia.mes === 3 && competencia.ano === 2026) {
        if (confirm("Deseja carregar a base de referência (398 colaboradores) para Março/2026?")) {
            await seedReferenciaMarco2026();
            colaboradoresBase = await queryDocuments('rateio_base_colaboradores', ['competenciaId', '==', compId]);
        }
    }

    calculateRateio();
    renderAll();
}

function calculateRateio() {
    const total = colaboradoresBase.length;
    totalHeadcount.innerText = total;

    if (total === 0) {
        centrosCustoCalculados = [];
        return;
    }

    // Agrupar por Centro de Custo
    const counts = {};
    colaboradoresBase.forEach(c => {
        counts[c.centroCustoId] = (counts[c.centroCustoId] || 0) + 1;
    });

    const idsCentros = Object.keys(counts);
    totalCentros.innerText = idsCentros.length;

    let somaPercentual = 0;
    centrosCustoCalculados = idsCentros.map(ccId => {
        const qtd = counts[ccId];
        const perc = (qtd / total) * 100;
        somaPercentual += perc;
        return {
            centroCustoId: ccId,
            quantidade: qtd,
            percentual: perc,
            hubspot: false,
            pipefy: false,
            ocupacao: false
        };
    });

    // Ajuste de arredondamento
    const diff = 100 - somaPercentual;
    if (Math.abs(diff) > 0.0000001) {
        // Ajustar na linha de maior valor
        centrosCustoCalculados.sort((a, b) => b.percentual - a.percentual);
        centrosCustoCalculados[0].percentual += diff;
    }

    totalPercentual.innerText = "100.00%";
    diffArredondamento.innerText = diff.toFixed(8);
}

function renderAll() {
    renderResumo();
    renderColaboradores();
}

function renderResumo() {
    tableResumo.innerHTML = centrosCustoCalculados.map(c => `
        <tr>
            <td style="font-weight: 600;">${c.centroCustoId}</td>
            <td>${c.quantidade}</td>
            <td>${c.percentual.toFixed(8)}%</td>
            <td><input type="checkbox" ${c.hubspot ? 'checked' : ''} onchange="updateCCMark('${c.centroCustoId}', 'hubspot', this.checked)"></td>
            <td><input type="checkbox" ${c.pipefy ? 'checked' : ''} onchange="updateCCMark('${c.centroCustoId}', 'pipefy', this.checked)"></td>
            <td><input type="checkbox" ${c.ocupacao ? 'checked' : ''} onchange="updateCCMark('${c.centroCustoId}', 'ocupacao', this.checked)"></td>
            <td></td>
        </tr>
    `).join('');
}

function renderColaboradores() {
    tableColab.innerHTML = colaboradoresBase.map(c => `
        <tr>
            <td>${c.nome}</td>
            <td>${c.centroCustoId}</td>
            <td>${c.tipoVinculo}</td>
            <td>
                <button class="btn-remove" onclick="removeColaborador('${c.id}')" style="color: var(--accent-error);">&times;</button>
            </td>
        </tr>
    `).join('');
}

function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        };
    });
}

function setupEvents() {
    btnFechar.onclick = async () => {
        if (!confirm("Deseja fechar esta competência? Após fechar, ela não poderá mais ser editada.")) return;
        
        try {
            await setDocument('rateio_competencias', compId, {
                ...competencia,
                status: 'fechado',
                totalColaboradores: colaboradoresBase.length,
                fechadoEm: new Date().toISOString()
            });
            
            // Salvar snapshot dos centros calculados
            for (const cc of centrosCustoCalculados) {
                await addDocument('rateio_centros_custo', {
                    ...cc,
                    competenciaId: compId
                });
            }

            alert("Competência fechada com sucesso!");
            window.location.reload();
        } catch (error) {
            alert("Erro ao fechar: " + error.message);
        }
    };

    btnImportar.onclick = () => {
        alert("Funcionalidade de importação CSV em desenvolvimento. Use o Seed automático para Março/2026 por enquanto.");
    };

    document.getElementById('btn-add-parceiro').onclick = () => {
        const nome = prompt("Nome do Parceiro:");
        if (nome) addParceiro(nome);
    };
}

async function addParceiro(nome) {
    const data = {
        competenciaId: compId,
        parceiroNome: nome,
        valorBase: 0,
        distribuicao: []
    };
    await addDocument('rateio_manual_parceiros', data);
    loadData();
}

async function seedReferenciaMarco2026() {
    const ref = {
        "Administrative e Financial": 17,
        "Channels": 9,
        "Customer Success (CS)": 42,
        "Implementation Success (IS)": 61,
        "Marketing": 17,
        "People e Culture": 13,
        "Presales": 33,
        "Product": 22,
        "Revenue Operations (RevOps)": 17,
        "Sales": 39,
        "Support": 81,
        "Technology": 47
    };

    for (const [cc, qtd] of Object.entries(ref)) {
        for (let i = 1; i <= qtd; i++) {
            await addDocument('rateio_base_colaboradores', {
                competenciaId: compId,
                nome: `Colaborador ${cc} ${i}`,
                centroCustoId: cc,
                tipoVinculo: 'CLT'
            });
        }
    }
}

function getMesNome(mes) {
    const nomes = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    return nomes[mes - 1];
}

window.removeColaborador = async (id) => {
    // TODO: Implementar deleteDocument no firebase.firestore.js se não houver
    alert("Remoção manual em desenvolvimento.");
};

window.updateCCMark = (ccId, field, value) => {
    const cc = centrosCustoCalculados.find(c => c.centroCustoId === ccId);
    if (cc) cc[field] = value;
};

observeAuthState((user) => {
    if (user) {
        currentUser = user;
        init();
    } else {
        window.location.href = '../../../login.html';
    }
});
