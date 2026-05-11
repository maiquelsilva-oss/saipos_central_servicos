/* 
   Login Page Orchestrator - Saipos OTP Flow
*/
import { loginAdmin, loginAnonymously, deleteCurrentUser } from '../firebase/firebase.auth.js';
import { getAllDocuments, updateDocument } from '../firebase/firebase.firestore.js';
import { sendSystemEmail } from '../firebase/firebase.email.js';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const btnLogin = document.getElementById('btn-login');
    
    // Modal & Steps
    const modalReset = document.getElementById('modal-reset');
    const linkForgot = document.getElementById('link-forgot-password');
    const step1 = document.getElementById('reset-step-1');
    const step2 = document.getElementById('reset-step-2');
    
    const formStep1 = document.getElementById('form-reset-step-1');
    const formStep2 = document.getElementById('form-reset-step-2');
    const btnBack1 = document.getElementById('btn-back-to-step-1');
    const btnsCancel = document.querySelectorAll('.btn-cancel-reset');

    let currentResetEmail = '';

    // --- Login Normal ---
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = loginForm.email.value.trim();
            const password = loginForm.password.value.trim();

            setLoading(btnLogin, true);
            try {
                await loginAdmin(email, password);
                window.location.href = 'home.html';
            } catch (error) {
                console.error("Erro no login:", error.code);
                alert("E-mail ou senha incorretos.");
            } finally {
                setLoading(btnLogin, false);
            }
        });
    }

    // --- Controle do Modal ---
    if (linkForgot) {
        linkForgot.addEventListener('click', (e) => {
            e.preventDefault();
            modalReset.style.display = 'flex';
            showStep(1);
        });
    }

    btnsCancel.forEach(btn => {
        btn.addEventListener('click', async () => {
            modalReset.style.display = 'none';
            await deleteCurrentUser();
            console.log("🧹 Usuário anônimo removido (Cancelamento)");
        });
    });

    if (btnBack1) {
        btnBack1.addEventListener('click', () => showStep(1));
    }

    // --- Passo 1: Solicitar Código ---
    if (formStep1) {
        formStep1.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('reset-email').value.trim();
            const btnSubmit = formStep1.querySelector('button[type="submit"]');

            setLoading(btnSubmit, true);

            try {
                // 0. Autenticar anonimamente para ganhar permissão de leitura temporária
                await loginAnonymously();

                // 1. Verificar se o usuário existe no banco
                const users = await getAllDocuments('usuarios');
                const userDoc = users.find(u => u.email.toLowerCase() === email.toLowerCase());

                if (!userDoc) {
                    alert("E-mail não encontrado no sistema.");
                    return;
                }

                // 2. Gerar Código de 6 dígitos
                const code = Math.floor(100000 + Math.random() * 900000).toString();
                
                // 3. Salvar código no banco (válido por 15 min)
                await updateDocument('usuarios', userDoc.id, {
                    otpCode: code,
                    otpExpires: Date.now() + (15 * 60 * 1000)
                });

                // 4. Enviar E-mail Saipos (Modular)
                await sendSystemEmail(email, "Seu Código de Acesso Saipos", { code: code }, 'reset');

                currentResetEmail = email;
                showStep(2);
                console.log("✉️ Código enviado para:", email);

            } catch (error) {
                console.error("Erro ao solicitar código:", error);
                alert("Erro ao processar: " + (error.code || error.message));
            } finally {
                setLoading(btnSubmit, false);
            }
        });
    }

    // --- Passo 2: Validar Código ---
    if (formStep2) {
        formStep2.addEventListener('submit', async (e) => {
            e.preventDefault();
            const codeInput = document.getElementById('reset-code').value.trim();
            const btnSubmit = formStep2.querySelector('button[type="submit"]');

            setLoading(btnSubmit, true);

            try {
                const users = await getAllDocuments('usuarios');
                const userDoc = users.find(u => u.email.toLowerCase() === currentResetEmail.toLowerCase());

                if (userDoc && userDoc.otpCode === codeInput && userDoc.otpExpires > Date.now()) {
                    // Código Válido! 
                    alert("Código validado com sucesso!");
                    // Redireciona para a página de troca de senha com o e-mail e token
                    window.location.href = `redefinir-senha.html?email=${currentResetEmail}&token=${codeInput}`;
                } else {
                    alert("Código inválido ou expirado.");
                }
            } catch (error) {
                console.error("Erro ao validar código:", error);
                alert("Erro na validação: " + (error.code || error.message));
            } finally {
                setLoading(btnSubmit, false);
            }
        });
    }

    function showStep(num) {
        step1.style.display = num === 1 ? 'block' : 'none';
        step2.style.display = num === 2 ? 'block' : 'none';
    }

    function setLoading(btn, isLoading) {
        if (isLoading) {
            btn.disabled = true;
            btn.style.opacity = '0.7';
            btn.innerText = 'Processando...';
        } else {
            btn.disabled = false;
            btn.style.opacity = '1';
            btn.innerText = btn.id === 'btn-login' ? 'Acessar Painel' : 'Enviar';
        }
    }
});
