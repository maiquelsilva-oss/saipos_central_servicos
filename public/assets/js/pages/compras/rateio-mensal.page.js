import { observeAuthState } from '../../../firebase/firebase.auth.js';
import { queryDocuments, addDocument, getDocuments } from '../../../firebase/firebase.firestore.js';

const listaCompetencias = document.getElementById('lista-competencias');
const btnNova = document.getElementById('btn-nova-competencia');
const modal = document.getElementById('modal-competencia');
const formNova = document.getElementById('form-nova-competencia');
const selectClone = formNova.querySelector('select[name="clone_id"]');

let currentUser = null;

async function init() {
    try {
        await loadCompetencias();
        await loadPreviousCompetencias();
    } catch (error) {
        console.error("Erro ao inicializar página de rateio:", error);
    }
}

async function loadCompetencias() {
    const docs = await queryDocuments('rateio_competencias', null, 50); // Últimas 50
    
    if (docs.length === 0) {
        listaCompetencias.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; opacity: 0.5;">Nenhuma competência encontrada.</div>';
        return;
    }

    // Ordenar por ano e mês decrescente
    docs.sort((a, b) => {
        if (b.ano !== a.ano) return b.ano - a.ano;
        return b.mes - a.mes;
    });

    listaCompetencias.innerHTML = docs.map(doc => `
        <div class="competencia-card" onclick="window.location.href='rateio-detalhe.html?id=${doc.id}'">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15px;">
                <h3 style="font-size: 1.2rem; font-weight: 700;">${getMesNome(doc.mes)} / ${doc.ano}</h3>
                <span class="status-badge status-${doc.status}">${doc.status}</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 8px;">
                <div style="display: flex; justify-content: space-between; font-size: 13px;">
                    <span style="color: var(--text-secondary);">Total Headcount</span>
                    <span style="font-weight: 600;">${doc.totalColaboradores || 0}</span>
                </div>
                <div style="display: flex; justify-content: space-between; font-size: 13px;">
                    <span style="color: var(--text-secondary);">Criado em</span>
                    <span>${new Date(doc.criadoEm).toLocaleDateString()}</span>
                </div>
            </div>
            <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.05); font-size: 12px; color: var(--accent-primary);">
                Ver detalhes e cálculos →
            </div>
        </div>
    `).join('');
}

async function loadPreviousCompetencias() {
    const docs = await getDocuments('rateio_competencias');
    selectClone.innerHTML = '<option value="">Nenhuma (Iniciar do zero)</option>' + 
        docs.map(d => `<option value="${d.id}">${getMesNome(d.mes)} / ${d.ano}</option>`).join('');
}

function getMesNome(mes) {
    const nomes = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    return nomes[mes - 1];
}

// Modal handling
btnNova.onclick = () => modal.style.display = 'flex';
document.querySelectorAll('.close-modal').forEach(b => b.onclick = () => modal.style.display = 'none');
window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

formNova.onsubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(formNova);
    const data = {
        mes: parseInt(formData.get('mes')),
        ano: parseInt(formData.get('ano')),
        cloneId: formData.get('clone_id'),
        status: 'rascunho',
        totalColaboradores: 0,
        criadoEm: new Date().toISOString(),
        criadoPor: currentUser.uid
    };

    try {
        const docId = await addDocument('rateio_competencias', data);
        
        if (data.cloneId) {
            console.log("Clonando da competência:", data.cloneId);
            const baseAnterior = await queryDocuments('rateio_base_colaboradores', ['competenciaId', '==', data.cloneId]);
            for (const colab of baseAnterior) {
                await addDocument('rateio_base_colaboradores', {
                    ...colab,
                    id: undefined, // Deixar Firebase gerar novo ID
                    competenciaId: docId
                });
            }
        }

        window.location.href = `rateio-detalhe.html?id=${docId}`;
    } catch (error) {
        alert("Erro ao criar competência: " + error.message);
    }
};

observeAuthState((user) => {
    if (user) {
        currentUser = user;
        init();
    } else {
        window.location.href = '../../../login.html';
    }
});
