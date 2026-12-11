/**
 * Script da página de autenticação do Dashboard de Admin (`src/public/login.html`).
 * Verifica o estado da BD (`/api/health`), autentica via JWT (`/api/auth/login`)
 * e garante que apenas utilizadores com perfil Administrador (`role === 1`) entram no painel.
 */

const TOKEN_KEY = 'lw_admin_token';
const USER_KEY = 'lw_admin_user';

const form = document.getElementById('loginForm');
const submitBtn = document.getElementById('submitBtn');
const alertBox = document.getElementById('loginAlert');
const dbStatus = document.getElementById('dbStatus');
const dbStatusText = document.getElementById('dbStatusText');

// Se já existir sessão de admin guardada, redireciona imediatamente
try {
    const existingToken = sessionStorage.getItem(TOKEN_KEY);
    const existingUser = JSON.parse(sessionStorage.getItem(USER_KEY) || 'null');
    if (existingToken && existingUser && existingUser.role === 1) {
        window.location.replace('index.html');
    }
} catch {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
}

function mostrarAlerta(mensagem, tipo = 'error') {
    alertBox.textContent = mensagem;
    alertBox.className = `alert show ${tipo}`;
}

async function verificarConexao() {
    try {
        const res = await fetch('/api/health');
        const dados = await res.json();
        if (res.ok && dados.conectado) {
            dbStatus.className = 'status-pill ok';
            dbStatusText.textContent = 'Base de dados conectada';
        } else {
            dbStatus.className = 'status-pill err';
            dbStatusText.textContent = 'Erro na base de dados';
        }
    } catch {
        dbStatus.className = 'status-pill err';
        dbStatusText.textContent = 'Servidor indisponível';
    }
}

verificarConexao();

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        mostrarAlerta('Preenche o email e a palavra-passe.');
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'A autenticar...';

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const dados = await res.json().catch(() => ({}));

        if (!res.ok) {
            mostrarAlerta(dados.erro || 'Credenciais inválidas.');
            document.getElementById('password').value = '';
            return;
        }

        if (!dados.utilizador || dados.utilizador.role !== 1) {
            mostrarAlerta('Acesso restrito: apenas contas de Administrador (role = 1) podem aceder ao painel.');
            return;
        }

        sessionStorage.setItem(TOKEN_KEY, dados.token);
        sessionStorage.setItem(USER_KEY, JSON.stringify(dados.utilizador));

        mostrarAlerta(`Bem-vindo, ${dados.utilizador.nome}! A abrir dashboard...`, 'success');
        window.location.replace('index.html');
    } catch {
        mostrarAlerta('Não foi possível comunicar com o servidor.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Entrar no Dashboard';
    }
});
