const API_BASE_URL = "http://localhost:8080";

document.addEventListener("DOMContentLoaded", () => {
    // Redireciona se já houver token salvo
    if (localStorage.getItem("key")) {
        window.location.href = "index.html";
        return;
    }

    document.getElementById("formLogin").addEventListener("submit", entrar);
    document.getElementById("formCadastro").addEventListener("submit", cadastrar);
});

async function entrar(event) {
    if (event) event.preventDefault();

    const username = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginSenha").value;

    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        if (!response.ok) {
            throw new Error(await mensagemErro(response, "Falha ao entrar."));
        }

        // Tenta capturar o token do cabeçalho Authorization ou do corpo JSON
        let token = response.headers.get("Authorization");

        if (!token) {
            try {
                const data = await response.json();
                token = data.token || data.authorization;
            } catch (e) {
                console.debug("Resposta sem corpo JSON.", e);
            }
        }

        if (!token) {
            throw new Error("A API não retornou o token de acesso.");
        }

        localStorage.setItem("key", token);
        window.location.href = "index.html";
    } catch (error) {
        console.error(error);
        const mensagem = error instanceof TypeError
            ? `Não foi possível conectar à API em ${API_BASE_URL}. Verifique se o backend está rodando.`
            : error.message;
        mostrarMensagem(mensagem || "Não foi possível entrar.", "danger");
    }
}

async function cadastrar(event) {
    event.preventDefault();

    const aluno = {
        nome: document.getElementById("cadastroNome").value.trim(),
        email: document.getElementById("cadastroEmail").value.trim(),
        cpf: document.getElementById("cadastroCpf").value.replace(/\D/g, ""),
        senha: document.getElementById("cadastroSenha").value,
        telefone: document.getElementById("cadastroTelefone").value.trim()
    };

    try {
        const response = await fetch(`${API_BASE_URL}/aluno`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(aluno)
        });

        if (!response.ok) {
            throw new Error(await mensagemErro(response, "Não foi possível cadastrar a conta."));
        }

        // Preenche as credenciais de login e executa o login automático
        document.getElementById("loginEmail").value = aluno.email;
        document.getElementById("loginSenha").value = aluno.senha;
        await entrar();
    } catch (error) {
        console.error(error);
        const mensagem = error instanceof TypeError
            ? `Não foi possível conectar à API em ${API_BASE_URL}. Verifique se o backend está rodando.`
            : error.message;
        mostrarMensagem(mensagem || "Não foi possível criar a conta.", "danger");
    }
}

async function mensagemErro(response, mensagemPadrao) {
    if (response.status === 401) {
        return "E-mail ou senha incorretos.";
    }

    try {
        const erro = await response.json();
        if (erro.message) return erro.message;
    } catch (error) {
        console.debug("A resposta de erro não contém JSON.", error);
    }

    return `${mensagemPadrao} (HTTP ${response.status}).`;
}

function mostrarMensagem(texto, tipo) {
    const container = document.getElementById("mensagem");
    const alerta = document.createElement("div");
    alerta.className = `alert alert-${tipo}`;
    alerta.setAttribute("role", "alert");
    alerta.textContent = texto;
    container.replaceChildren(alerta);
}