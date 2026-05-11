import { observeAuthState } from '../../../firebase/firebase.auth.js';
import { getDocument, addDocument } from '../../../firebase/firebase.firestore.js';
import { getAprovadoresNecessarios } from '../../../core/alcadas-engine.js';

const displayCC = document.getElementById('display-centro-custo');
const inputCCId = document.getElementById('input-centro-custo-id');
const form = document.getElementById('form-requisicao-recorrente');
const btnSubmit = form.querySelector('button[type="submit"]');

let currentUser = null;

async function init() {
    try {
        console.log("🚀 [Recorrente] Sincronizando perfil...");
        const userProfile = await getDocument('usuarios', currentUser.uid);
        
        if (userProfile) {
            const ccValue = userProfile.centroCustoId || userProfile.centro_custo || userProfile.centroCusto;
            
            if (ccValue) {
                try {
                    const ccData = await getDocument('centros_custo', ccValue);
                    displayCC.innerText = (ccData && ccData.nome) ? ccData.nome : ccValue;
                    inputCCId.value = ccValue;
                } catch (e) {
                    displayCC.innerText = ccValue;
                    inputCCId.value = ccValue;
                }
            } else {
                displayCC.innerText = 'Setor não vinculado';
                displayCC.style.color = '#ff4444';
            }
        }
    } catch (error) {
        console.error("❌ [Recorrente] Erro na carga inicial:", error);
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser || !inputCCId.value) return alert("Erro: Identificação do solicitante pendente.");

    try {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<span>Validando Contrato...</span>';

        const valorMensal = parseFloat(form.querySelector('input[type="number"]').value) || 0;
        const moeda = document.getElementById('select-moeda').value;

        const aprovadores = await getAprovadoresNecessarios(valorMensal, moeda);

        const requisicao = {
            tipo: 'recorrente',
            solicitanteId: currentUser.uid,
            solicitanteEmail: currentUser.email,
            descricao: form.querySelector('input[type="text"]').value,
            valorParcela: valorMensal,
            moeda: moeda,
            periodicidade: form.querySelector('select').value,
            dataInicio: form.querySelectorAll('input[type="date"]')[0].value,
            dataTermino: form.querySelectorAll('input[type="date"]')[1].value,
            diaVencimento: form.querySelector('input[placeholder*="Ex: 10"]').value,
            centroCustoId: inputCCId.value,
            status: 'aguardando_aprovacao',
            aprovadoresNecessarios: aprovadores,
            criadoEm: new Date().toISOString()
        };

        await addDocument('requisicoes', requisicao);
        alert(`✅ Contrato registrado com sucesso!`);
        window.location.href = '../central-compras.html';

    } catch (error) {
        alert("❌ Erro: " + error.message);
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<span>Ativar Despesa</span>';
    }
});

observeAuthState((user) => {
    if (user) { currentUser = user; init(); }
    else window.location.href = '../../../login.html';
});
