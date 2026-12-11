
// Funções de tela compartilhadas pelas páginas.

// Formata valores em reais
function formatarPreco(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// Agrupa os serviços por categoria
function agruparPorCategoria(servicos) {
  const grupos = {};

  for (const s of servicos) {
    if (!s.categoria) continue;
    (grupos[s.categoria] ||= []).push(s);
  }

  return grupos;
}

// HOME: cria os blocos de categoria
function mostrarCategorias(servicos, destino) {
  const grupos = agruparPorCategoria(servicos);

  destino.innerHTML = Object.entries(grupos).map(([nome, lista]) => `
    <a class="categoria"
       href="./servicos.html?categoria=${encodeURIComponent(nome)}">
      <strong>${nome}</strong>
      <span>${lista.length} ${lista.length === 1 ? "serviço" : "serviços"}</span>
    </a>
  `).join("");
}
