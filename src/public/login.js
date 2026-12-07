const form = document.querySelector("form");
const botao = form.querySelector("button[type='submit']");

// Página para onde o utilizador vai depois do login.
// Deixa vazio ("") enquanto essa página não existir.
const PAGINA_DESTINO = "index.html";

// Cria uma linha de texto acima do formulário
function criarMensagem() {
    const p = document.createElement("p");
    p.style.textAlign = "center";
    p.style.marginBottom = "15px";
    p.setAttribute("role", "status");
    form.parentNode.insertBefore(p, form);
    return p;
}

const estadoServidor = criarMensagem();
const mensagemLogin = criarMensagem();

function mostrar(elemento, texto, cor) {
    elemento.textContent = texto;
    elemento.style.color = cor;
}

// VERIFICAR LIGAÇÃO À BASE DE DADOS
async function verificarConexao() {
    try {
        const resposta = await fetch("/api/health");
        const dados = await resposta.json();

        if (resposta.ok && dados.conectado) {
            mostrar(estadoServidor, "● Base de dados conectada", "green");
        } else {
            mostrar(estadoServidor, "● Erro na base de dados", "red");
        }
    } catch (error) {
        mostrar(estadoServidor, "● Servidor indisponível", "red");
        console.error(error);
    }
}

verificarConexao();

// EFETUAR LOGIN
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value;

    if (!email || !password) {
        mostrar(mensagemLogin, "Preenche todos os campos.", "red");
        return;
    }

    // Evita cliques repetidos enquanto o pedido está a decorrer
    botao.disabled = true;
    mostrar(mensagemLogin, "A entrar...", "gray");

    try {
        const resposta = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        // Se o servidor não devolver JSON válido, não rebenta
        const dados = await resposta.json().catch(() => ({}));

        if (resposta.ok && dados.utilizador) {
            // Guardar o utilizador autenticado (sem password)
            try {
                sessionStorage.setItem(
                    "utilizador",
                    JSON.stringify(dados.utilizador)
                );
            } catch (e) {
                console.warn("Não foi possível guardar a sessão.", e);
            }

            mostrar(
                mensagemLogin,
                "Bem-vindo, " + dados.utilizador.nome + "!",
                "green"
            );

            // Se já tem sessão iniciada, vai direto para o início
if (sessionStorage.getItem("utilizador") && PAGINA_DESTINO) {
    window.location.replace(PAGINA_DESTINO);
}
        } else {
            mostrar(
                mensagemLogin,
                dados.erro || "Não foi possível iniciar sessão.",
                "red"
            );
            document.querySelector("#password").value = "";
        }
    } catch (error) {
        console.error(error);
        mostrar(mensagemLogin, "Erro ao comunicar com o servidor.", "red");
    } finally {
        botao.disabled = false;
    }
});