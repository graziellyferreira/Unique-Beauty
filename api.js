
const SUPABASE_URL = "https://myfigyuhjkvfgyletyjw.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_Kc6PGH1d_l4Lf80mSwxWzQ_Wse_Ql3J";

const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// =====================================================
// CONTROLE DOS MENUS: CONTA E ADMINISTRATIVO
// =====================================================

function configurarMenuAdmin() {
  const linkAdmin = document.getElementById("link-admin");
  const linkConta = document.getElementById("link-conta");

  // Esconde os links inicialmente
  function atualizarVisibilidade(session) {
    const usuario = session?.user || null;

    // Minha Conta: somente usuários autenticados
    if (linkConta) {
      linkConta.hidden = !usuario;
    }

    // Administrativo: somente administradores
    const usuarioEhAdmin =
      usuario?.app_metadata?.role === "admin";

    if (linkAdmin) {
      linkAdmin.hidden = !usuarioEhAdmin;
    }
  }

  // Mantém tudo escondido até verificar a sessão
  atualizarVisibilidade(null);

  // Verifica a sessão atual
  sb.auth.getSession()
    .then(({ data, error }) => {
      if (error) {
        console.error("Erro ao verificar sessão:", error);
        atualizarVisibilidade(null);
        return;
      }

      atualizarVisibilidade(data.session);
    })
    .catch(erro => {
      console.error("Erro ao carregar sessão:", erro);
      atualizarVisibilidade(null);
    });

  // Atualiza os menus quando ocorrer login ou logout
  sb.auth.onAuthStateChange((_event, session) => {
    atualizarVisibilidade(session);
  });
}

// Executa o controle dos menus
configurarMenuAdmin();

// =====================================================
// AUTENTICAÇÃO
// =====================================================

// Endereço padrão para retorno de confirmação e recuperação
function obterUrlRetornoAuth() {
  return "https://graziellyferreira.github.io/Unique-Beauty/";
}

// =====================================================
// CADASTRAR CLIENTE
// =====================================================

async function cadastrarCliente(dados) {
  const { data, error } = await sb.auth.signUp({
    email: dados.email.trim(),
    password: dados.senha,
    options: {
      data: {
        nome: dados.nome.trim(),
        telefone: dados.telefone.trim()
      },
      emailRedirectTo: obterUrlRetornoAuth()
    }
  });

  if (error) throw error;

  return data;
}

// =====================================================
// LOGIN
// =====================================================

async function loginCliente(email, senha) {
  const { data, error } = await sb.auth.signInWithPassword({
    email: email.trim(),
    password: senha
  });

  if (error) throw error;

  return data;
}

// =====================================================
// LOGOUT
// =====================================================

async function logoutCliente() {
  const { error } = await sb.auth.signOut();

  if (error) throw error;
}

// =====================================================
// OBTER SESSÃO
// =====================================================

async function obterSessao() {
  const { data, error } = await sb.auth.getSession();

  if (error) throw error;

  return data.session;
}

// =====================================================
// OBTER CLIENTE LOGADO
// =====================================================

async function obterClienteLogado() {
  const { data, error } = await sb.auth.getUser();

  if (error) throw error;
  if (!data.user) return null;

  return {
    id: data.user.id,
    email: data.user.email,
    nome: data.user.user_metadata?.nome || "",
    telefone: data.user.user_metadata?.telefone || ""
  };
}

// =====================================================
// RECUPERAR SENHA
// =====================================================

async function recuperarSenha(email) {
  const { error } = await sb.auth.resetPasswordForEmail(
    email.trim(),
    {
      redirectTo: obterUrlRetornoAuth()
    }
  );

  if (error) throw error;
}

// =====================================================
// ATUALIZAR SENHA
// =====================================================

async function atualizarSenha(novaSenha) {
  const { data, error } = await sb.auth.updateUser({
    password: novaSenha
  });

  if (error) throw error;

  return data;
}

// =====================================================
// SERVIÇOS
// =====================================================

async function listarServicos() {
  const { data, error } = await sb
    .from("servicos")
    .select("id, categoria, nome, descricao, duracao_min, preco")
    .eq("ativo", true)
    .order("id");

  if (error) throw error;

  return data.map(s => ({
    ...s,
    preco: Number(s.preco),
    duracao: s.duracao_min
  }));
}

// =====================================================
// PACOTES
// =====================================================

async function listarPacotes() {
  const { data: pacotes, error: erroPacotes } = await sb
    .from("pacotes")
    .select("id, nome, descricao, preco, duracao_min")
    .eq("ativo", true)
    .order("id");

  if (erroPacotes) throw erroPacotes;

  const { data: itens, error: erroItens } = await sb
    .from("pacote_itens")
    .select("pacote_id, servico_id, ordem")
    .order("ordem");

  if (erroItens) throw erroItens;

  const servicos = await listarServicos();

  return pacotes.map(pacote => {
    const itensPacote = itens
      .filter(item => item.pacote_id === pacote.id)
      .sort((a, b) => a.ordem - b.ordem)
      .map(item => servicos.find(s => s.id === item.servico_id))
      .filter(Boolean);

    return {
      ...pacote,
      preco: Number(pacote.preco),
      duracao: pacote.duracao_min,
      servicos: itensPacote
    };
  });
}

// =====================================================
// HORÁRIOS DISPONÍVEIS
// =====================================================

async function listarHorariosLivres(data, servicoIds) {
  const { data: linhas, error } = await sb.rpc(
    "horarios_disponiveis",
    {
      p_data: data,
      p_servicos: servicoIds
    }
  );

  if (error) throw error;

  return linhas.map(l => l.horario);
}

// =====================================================
// CRIAR AGENDAMENTO
// =====================================================

async function criarAgendamento(dados) {
  const sessao = await obterSessao();

  if (!sessao) {
    const e = new Error("LOGIN_OBRIGATORIO");
    e.codigo = "LOGIN_OBRIGATORIO";
    throw e;
  }

  const { data, error } = await sb.rpc("criar_agendamento", {
    p_nome: dados.nome,
    p_telefone: dados.telefone,
    p_obs: dados.obs || null,
    p_data: dados.data,
    p_horario: dados.horario,
    p_servicos: dados.servicoIds
  });

  if (error) {
    const e = new Error(error.message);

    if ((error.message || "").includes("HORARIO_OCUPADO")) {
      e.codigo = "HORARIO_OCUPADO";
    } else if ((error.message || "").includes("DADOS_INVALIDOS")) {
      e.codigo = "DADOS_INVALIDOS";
    } else if ((error.message || "").includes("LOGIN_OBRIGATORIO")) {
      e.codigo = "LOGIN_OBRIGATORIO";
    }

    throw e;
  }

  return { id: data };
}

// =====================================================
// MINHA CONTA - HISTÓRICO DE AGENDAMENTOS
// =====================================================

async function listarMeusAgendamentos() {
  const cliente = await obterClienteLogado();

  if (!cliente) {
    throw new Error("LOGIN_OBRIGATORIO");
  }

  const { data, error } = await sb
    .from("agendamentos")
    .select(`
      id,
      nome,
      telefone,
      obs,
      data,
      inicio,
      fim,
      status,
      criado_em,
      agendamento_itens (
        id,
        servico_id,
        profissional_id,
        inicio,
        fim,
        preco,
        ativo,
        servicos (
          nome,
          categoria
        )
      )
    `)
    .eq("cliente_id", cliente.id)
    .order("data", { ascending: false })
    .order("inicio", { ascending: false });

  if (error) throw error;

  return data;
}

// =====================================================
// MINHA CONTA - CANCELAR AGENDAMENTO
// =====================================================

async function cancelarAgendamento(agendamentoId) {
  const { data, error } = await sb.rpc(
    "cancelar_agendamento",
    {
      p_agendamento_id: agendamentoId
    }
  );

  if (error) throw error;

  return data;
}
