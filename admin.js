
(() => {
  "use strict";


const SUPABASE_URL = "https://myfigyuhjkvfgyletyjw.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_Kc6PGH1d_l4Lf80mSwxWzQ_Wse_Ql3J";

  if (!window.supabase) {
    alert("Não foi possível carregar o Supabase.");
    return;
  }

  const sb = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

  const $ = (id) => document.getElementById(id);

  const areaLogin = $("area-login");
  const areaPainel = $("area-painel");
  const formLogin = $("form-login");
  const formServico = $("form-servico");

  let servicos = [];

  const dinheiro = (valor) =>
    Number(valor).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

  function mensagem(elemento, texto, erro = false) {
    if (!elemento) return;

    elemento.textContent = texto || "";
    elemento.classList.toggle("is-error", erro);
    elemento.classList.toggle(
      "is-success",
      Boolean(texto) && !erro
    );
  }

  function mostrarLogin() {
    areaLogin.hidden = false;
    areaPainel.hidden = true;
    $("btn-sair").hidden = true;
  }

  function mostrarPainel() {
    areaLogin.hidden = true;
    areaPainel.hidden = false;
    $("btn-sair").hidden = false;
  }

  async function validarAdmin() {
    const { data, error } = await sb.auth.getSession();

    const session = data?.session;

    if (error || !session) {
      mostrarLogin();
      return false;
    }

    // A permissão administrativa deve estar no app_metadata
    // do usuário, configurada de forma segura pelo administrador.
    if (session.user?.app_metadata?.role !== "admin") {
      await sb.auth.signOut();

      mostrarLogin();

      mensagem(
        $("login-msg"),
        "Esta conta não possui permissão administrativa.",
        true
      );

      return false;
    }

    mostrarPainel();

    await carregarServicos();

    return true;
  }

  async function carregarServicos() {
    mensagem($("lista-msg"), "Atualizando catálogo...");

    const { data, error } = await sb
      .from("servicos")
      .select("id, categoria, nome, descricao, duracao_min, preco, ativo")
      .order("categoria")
      .order("nome");

    if (error) {
      mensagem(
        $("lista-msg"),
        `Não foi possível carregar os serviços: ${error.message}`,
        true
      );
      return;
    }

    servicos = data || [];

    desenharServicos();

    $("total-servicos").textContent = servicos.length;

    $("total-ativos").textContent =
      servicos.filter(s => s.ativo).length;

    $("total-inativos").textContent =
      servicos.filter(s => !s.ativo).length;

    mensagem($("lista-msg"), "");
  }

  function criarCelula(texto) {
    const td = document.createElement("td");
    td.textContent = texto ?? "";
    return td;
  }

  function desenharServicos() {
    const corpo = $("corpo-servicos");

    const termo = $("filtro-servicos")
      .value
      .trim()
      .toLocaleLowerCase("pt-BR");

    const filtrados = servicos.filter(s => {
      const texto = `${s.nome} ${s.categoria} ${s.descricao || ""}`;

      return texto.toLocaleLowerCase("pt-BR").includes(termo);
    });

    corpo.replaceChildren();

    if (!filtrados.length) {
      const tr = document.createElement("tr");
      const td = criarCelula("Nenhum serviço encontrado.");

      td.colSpan = 6;

      tr.appendChild(td);
      corpo.appendChild(tr);

      return;
    }

    filtrados.forEach(s => {
      const tr = document.createElement("tr");

      // Nome e descrição
      const nome = document.createElement("td");

      const strong = document.createElement("strong");
      strong.textContent = s.nome;

      nome.appendChild(strong);

      if (s.descricao) {
        const small = document.createElement("small");
        small.textContent = s.descricao;
        nome.appendChild(small);
      }

      tr.append(
        nome,
        criarCelula(s.categoria),
        criarCelula(dinheiro(s.preco)),
        criarCelula(`${s.duracao_min} min`)
      );

      // Status
      const statusTd = document.createElement("td");

      const status = document.createElement("span");

      status.className = `admin-status ${
        s.ativo ? "ativo" : "inativo"
      }`;

      status.textContent = s.ativo ? "Ativo" : "Inativo";

      statusTd.appendChild(status);
      tr.appendChild(statusTd);

      // Ações
      const acoes = document.createElement("td");
      acoes.className = "admin-actions";

      const editar = document.createElement("button");

      editar.type = "button";
      editar.className = "admin-small-btn";
      editar.textContent = "Editar";

      editar.addEventListener("click", () => {
        editarServico(s.id);
      });

      const alternar = document.createElement("button");

      alternar.type = "button";
      alternar.className = "admin-small-btn";
      alternar.textContent = s.ativo ? "Desativar" : "Ativar";

      alternar.addEventListener("click", () => {
        alterarStatus(s);
      });

      acoes.append(editar, alternar);
      tr.appendChild(acoes);

      corpo.appendChild(tr);
    });
  }

  function limparFormulario() {
    formServico.reset();

    $("servico-id").value = "";
    $("servico-ativo").value = "true";

    $("titulo-form").textContent = "Adicionar serviço";
    $("btn-salvar").textContent = "Salvar serviço";

    mensagem($("form-msg"), "");
  }

  function abrirEditor() {
    $("editor").hidden = false;

    $("editor").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    $("servico-nome").focus();
  }

  function editarServico(id) {
    const s = servicos.find(item => item.id === id);

    if (!s) return;

    $("servico-id").value = s.id;
    $("servico-nome").value = s.nome;
    $("servico-categoria").value = s.categoria;
    $("servico-preco").value = Number(s.preco).toFixed(2);
    $("servico-duracao").value = s.duracao_min;
    $("servico-descricao").value = s.descricao || "";
    $("servico-ativo").value = String(Boolean(s.ativo));

    $("titulo-form").textContent = "Editar serviço";
    $("btn-salvar").textContent = "Salvar alterações";

    mensagem($("form-msg"), "");

    abrirEditor();
  }

  async function alterarStatus(s) {
    const novoStatus = !s.ativo;

    const acao = novoStatus ? "ativar" : "desativar";

    if (!confirm(`Deseja ${acao} o serviço "${s.nome}"?`)) {
      return;
    }

    const { error } = await sb
      .from("servicos")
      .update({ ativo: novoStatus })
      .eq("id", s.id);

    if (error) {
      mensagem(
        $("lista-msg"),
        `Não foi possível alterar o status: ${error.message}`,
        true
      );

      return;
    }

    await carregarServicos();

    mensagem(
      $("lista-msg"),
      novoStatus
        ? "Serviço ativado com sucesso."
        : "Serviço desativado com sucesso."
    );
  }

  // LOGIN
  formLogin.addEventListener("submit", async (event) => {
    event.preventDefault();

    const botao = $("btn-login");

    botao.disabled = true;
    botao.textContent = "Entrando...";

    mensagem($("login-msg"), "");

    try {
      const { error } = await sb.auth.signInWithPassword({
        email: $("login-email").value.trim(),
        password: $("login-senha").value
      });

      if (error) {
        mensagem(
          $("login-msg"),
          "Não foi possível entrar. Confira seu e-mail e senha.",
          true
        );

        return;
      }

      await validarAdmin();

    } catch (erro) {
      mensagem(
        $("login-msg"),
        "Ocorreu um erro ao tentar entrar.",
        true
      );

    } finally {
      botao.disabled = false;
      botao.textContent = "Entrar no painel";
    }
  });


  // CADASTRO E EDIÇÃO DE SERVIÇOS
  formServico.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = $("servico-id").value;

    const payload = {
      nome: $("servico-nome").value.trim(),
      categoria: $("servico-categoria").value,
      descricao: $("servico-descricao").value.trim() || null,
      preco: Number($("servico-preco").value),
      duracao_min: Number($("servico-duracao").value),
      ativo: $("servico-ativo").value === "true"
    };

    if (
      !payload.nome ||
      !payload.categoria ||
      !Number.isFinite(payload.preco) ||
      payload.preco < 0 ||
      !Number.isInteger(payload.duracao_min) ||
      payload.duracao_min < 1
    ) {
      mensagem(
        $("form-msg"),
        "Confira o nome, a categoria, o preço e a duração.",
        true
      );

      return;
    }

    const botao = $("btn-salvar");

    botao.disabled = true;
    botao.textContent = "Salvando...";

    mensagem($("form-msg"), "");

    try {
      let resultado;

      if (id) {
        resultado = await sb
          .from("servicos")
          .update(payload)
          .eq("id", Number(id));
      } else {
        resultado = await sb
          .from("servicos")
          .insert(payload);
      }

      if (resultado.error) {
        mensagem(
          $("form-msg"),
          `Erro ao salvar: ${resultado.error.message}`,
          true
        );

        return;
      }

      limparFormulario();

      $("editor").hidden = true;

      await carregarServicos();

      mensagem(
        $("lista-msg"),
        id
          ? "Serviço atualizado com sucesso."
          : "Serviço cadastrado com sucesso."
      );

    } catch (erro) {
      mensagem(
        $("form-msg"),
        "Ocorreu um erro inesperado ao salvar o serviço.",
        true
      );

    } finally {
      botao.disabled = false;
      botao.textContent = id
        ? "Salvar alterações"
        : "Salvar serviço";
    }
  });


  // BOTÕES
  $("btn-novo").addEventListener("click", () => {
    limparFormulario();
    abrirEditor();
  });

  $("btn-fechar").addEventListener("click", () => {
    $("editor").hidden = true;
  });

  $("btn-cancelar").addEventListener("click", () => {
    limparFormulario();
    $("editor").hidden = true;
  });

  $("filtro-servicos").addEventListener("input", desenharServicos);

  $("btn-sair").addEventListener("click", async () => {
    await sb.auth.signOut();
    mostrarLogin();
  });


  // Verifica a sessão ao abrir a página.
  sb.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      mostrarLogin();
    }
  });

  validarAdmin();

})();
