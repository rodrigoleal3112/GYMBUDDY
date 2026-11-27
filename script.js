const API_URL = "http://localhost:8080/aluno";

function obterHeaders() {
    const token = localStorage.getItem("key");
    if (!token) {
        window.location.href = "login.html";
        throw new Error("Sessão não encontrada.");
    }

    return {
        "Content-Type": "application/json",
        "Authorization": token.startsWith("Bearer ") ? token : `Bearer ${token}`
    };
}

async function solicitar(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: { ...obterHeaders(), ...options.headers }
    });

    if (response.status === 401) {
        localStorage.removeItem("key");
        window.location.href = "login.html";
        throw new Error("Sessão expirada. Faça login novamente.");
    }

    return response;
}

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("formAluno").addEventListener("submit", salvarAluno);
    document.getElementById("tabelaAlunos").addEventListener("click", tratarAcaoTabela);
    document.getElementById("sair").addEventListener("click", sair);
    document.getElementById("senha").required = true;
    carregarAlunos();
});

async function carregarAlunos() {
    const tabela = document.getElementById("tabelaAlunos");
    tabela.replaceChildren();

    try {
        let response = await solicitar(API_URL);
        if (response.status === 403) {
            response = await solicitar(`${API_URL}/me`);
        }
        if (!response.ok) {
            throw new Error(`Não foi possível carregar alunos (HTTP ${response.status}).`);
        }

        const resultado = await response.json();
        const alunos = Array.isArray(resultado) ? resultado : [resultado];
        alunos.forEach(adicionarLinhaAluno);
    } catch (error) {
        console.error(error);
        mostrarMensagem(error.message || "Erro ao carregar alunos.", "danger");
    }
}

function adicionarLinhaAluno(aluno) {
    const linha = document.createElement("tr");
    const nomeExibicao = aluno.nome || aluno.username || "";
    const valores = [aluno.id, nomeExibicao, aluno.email || "", aluno.telefone || ""];
    
    valores.forEach(valor => {
        const celula = document.createElement("td");
        celula.textContent = valor;
        linha.appendChild(celula);
    });

    const acoes = document.createElement("td");

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "btn btn-warning btn-sm me-1";
    editar.dataset.acao = "editar";
    editar.dataset.id = aluno.id;
    editar.textContent = "Editar";

    const excluir = document.createElement("button");
    excluir.type = "button";
    excluir.className = "btn btn-danger btn-sm";
    excluir.dataset.acao = "excluir";
    excluir.dataset.id = aluno.id;
    excluir.textContent = "Excluir";

    acoes.append(editar, excluir);
    linha.appendChild(acoes);
    document.getElementById("tabelaAlunos").appendChild(linha);
}

async function salvarAluno(event) {
    event.preventDefault();
    const id = document.getElementById("id").value;
    const senha = document.getElementById("senha");

    const aluno = {
        nome: document.getElementById("nome").value.trim(),
        email: document.getElementById("email").value.trim(),
        telefone: document.getElementById("telefone").value.trim(),
        cpf: document.getElementById("cpf").value.trim()
    };

    if (!id) {
        aluno.senha = senha.value;
    }

    try {
        const response = await solicitar(id ? `${API_URL}/${id}` : API_URL, {
            method: id ? "PUT" : "POST",
            body: JSON.stringify(aluno)
        });

        if (!response.ok) {
            let msg = `Não foi possível salvar o aluno (HTTP ${response.status}).`;
            try { const e = await response.json(); if (e.message) msg = e.message; } catch (_) {}
            throw new Error(msg);
        }

        mostrarMensagem(id ? "Aluno atualizado com sucesso." : "Aluno cadastrado com sucesso.", "success");
        limparFormulario();
        await carregarAlunos();
    } catch (error) {
        console.error(error);
        mostrarMensagem(error.message || "Erro ao salvar aluno.", "danger");
    }
}

async function tratarAcaoTabela(event) {
    const botao = event.target.closest("button[data-acao]");
    if (!botao) return;

    if (botao.dataset.acao === "editar") {
        await editarAluno(botao.dataset.id);
    } else if (botao.dataset.acao === "excluir") {
        await excluirAluno(botao.dataset.id);
    }
}

async function editarAluno(id) {
    try {
        const response = await solicitar(`${API_URL}/${id}`);
        if (!response.ok) {
            throw new Error(`Não foi possível consultar o aluno (HTTP ${response.status}).`);
        }

        const aluno = await response.json();
        document.getElementById("id").value = aluno.id;
        document.getElementById("nome").value = aluno.nome || aluno.username || "";
        document.getElementById("email").value = aluno.email || "";
        document.getElementById("telefone").value = aluno.telefone || "";
        document.getElementById("cpf").value = aluno.cpf || "";

        const senha = document.getElementById("senha");
        senha.value = "";
        senha.required = false;
        senha.disabled = true;

        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        console.error(error);
        mostrarMensagem(error.message || "Erro ao consultar aluno.", "danger");
    }
}

async function excluirAluno(id) {
    if (!window.confirm("Deseja realmente excluir este aluno?")) return;

    try {
        const response = await solicitar(`${API_URL}/${id}`, { method: "DELETE" });
        if (!response.ok) {
            throw new Error(`Não foi possível excluir o aluno (HTTP ${response.status}).`);
        }
        mostrarMensagem("Aluno excluído com sucesso.", "success");
        await carregarAlunos();
    } catch (error) {
        console.error(error);
        mostrarMensagem(error.message || "Erro ao excluir aluno.", "danger");
    }
}

function limparFormulario() {
    document.getElementById("formAluno").reset();
    document.getElementById("id").value = "";
    const senha = document.getElementById("senha");
    senha.disabled = false;
    senha.required = true;
}

function sair() {
    localStorage.removeItem("key");
    window.location.href = "login.html";
}

function mostrarMensagem(texto, tipo) {
    const container = document.getElementById("mensagem");
    const alerta = document.createElement("div");
    alerta.className = `alert alert-${tipo}`;
    alerta.setAttribute("role", "alert");
    alerta.textContent = texto;
    container.replaceChildren(alerta);
}