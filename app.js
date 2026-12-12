// Funções de tela compartilhadas pelas páginas.

// 80 -> "R$ 80,00"
function formatarPreco(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Agrupa a lista por categoria: { Cabelo: [..], Unhas: [..] }
function agruparPorCategoria(servicos) {
  const grupos = {};
  for (const s of servicos) {
    (grupos[s.categoria] ||= []).push(s);
  }
  return grupos;
}

// HOME: cria os blocos de categoria
function mostrarCategorias(servicos, destino) {
  const grupos = agruparPorCategoria(servicos);
  destino.innerHTML = Object.entries(grupos).map(([nome, lista]) => `
<a class="categoria" href="./servicos.html?categoria=${encodeURIComponent(nome)}">
      <strong>${nome}</strong>
      <span>${lista.length} ${lista.length === 1 ? "serviço" : "serviços"}</span>
    </a>`).join("");
}

// PÁGINA DE SERVIÇOS: filtros + listas por categoria
function iniciarPaginaServicos(servicos) {
  const filtros = document.getElementById("filtros");
  const lista = document.getElementById("lista-servicos");
  const grupos = agruparPorCategoria(servicos);
  let ativo = decodeURIComponent(location.hash.slice(1)) || "Todos";
  if (ativo !== "Todos" && !grupos[ativo]) ativo = "Todos";

  function desenhar() {
    // botões de filtro
    filtros.innerHTML = ["Todos", ...Object.keys(grupos)].map(c =>
      `<button class="filtro" data-cat="${c}" aria-pressed="${c === ativo}">${c}</button>`).join("");

    // serviços (só da categoria escolhida)
   const parametros = new URLSearchParams(window.location.search);
let ativo = parametros.get("categoria") || "Todos";
    lista.innerHTML = visiveis.map(([cat, itens]) => `
      <section class="grupo">
        <h2>${cat}</h2>
        ${itens.map(s => `
          <div class="servico">
            <div>${s.nome}<small>${s.duracao_min} min</small></div>
            <span class="preco">${formatarPreco(s.preco)}</span>
          </div>`).join("")}
      </section>`).join("");
  }

  filtros.addEventListener("click", e => {
    const botao = e.target.closest("button");
    if (!botao) return;
    ativo = botao.dataset.cat;
    desenhar();
  });
  desenhar();
}