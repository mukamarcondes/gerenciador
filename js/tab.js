document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("modal");
  const btnNovo = document.getElementById("btnNovo");
  const btnUsados = document.getElementById("btnUsados");
  const btnFechar = document.getElementById("btnFechar");
  const btnImportarLivres = document.getElementById("btnImportarLivres");
  const btnExcluirTodosLivres = document.getElementById("btnExcluirTodosLivres");
  const importarLivresInput = document.getElementById("importarLivres");
  const empresaForm = document.getElementById("empresaForm");
  const empresasTable = document.getElementById("empresasTable");
  const pesquisar = document.getElementById("pesquisar");
  const btnSair = document.getElementById("btnSair");
  const modalUsado = document.getElementById("modalUsado");
  const formUsado = document.getElementById("formUsado");
  const btnFecharUsado = document.getElementById("btnFecharUsado");
  const prevPage = document.getElementById("prevPage");
  const nextPage = document.getElementById("nextPage");
  const paginaInfo = document.getElementById("paginaInfo");
  const observacaoLivreInput = document.getElementById("observacaoLivre");
  const bulkBarLivres = document.getElementById("bulkBarLivres");
  const bulkInfoLivres = document.getElementById("bulkInfoLivres");
  const bulkStatusLivres = document.getElementById("bulkStatusLivres");
  const btnAplicarStatusLivres = document.getElementById("btnAplicarStatusLivres");
  const btnExcluirSelecionadosLivres = document.getElementById("btnExcluirSelecionadosLivres");
  const btnLimparSelecaoLivres = document.getElementById("btnLimparSelecaoLivres");
  const selecionarTodosLivres = document.getElementById("selecionarTodosLivres");
  const modalObservacaoLivre = document.getElementById("modalObservacaoLivre");
  const formObservacaoLivre = document.getElementById("formObservacaoLivre");
  const observacaoLivreEditar = document.getElementById("observacaoLivreEditar");
  const btnFecharObservacaoLivre = document.getElementById("btnFecharObservacaoLivre");
  const modalHistoricoLivre = document.getElementById("modalHistoricoLivre");
  const historicoLivreLista = document.getElementById("historicoLivreLista");
  const btnFecharHistoricoLivre = document.getElementById("btnFecharHistoricoLivre");

  let tipoUsuario = localStorage.getItem("tipoUsuario") || "user";
  let numeroSelecionado = null;
  let empresasCache = [];
  let usadosCache = [];
  let paginaAtual = 1;
  let numeroEmObservacao = null;
  let historicoCache = null;
  let listaRenderizada = [];
  const selecionadosLivres = new Set();

  const itensPorPagina = 10;
  const TAMANHO_LOTE_IMPORTACAO = 200;
  const iconeLixeira = `<img src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237101ce' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M3 6h18'/><path d='M8 6V4h8v2'/><path d='M19 6l-1 14H6L5 6'/><path d='M10 11v6'/><path d='M14 11v6'/></svg>" alt="Excluir" title="Excluir" style="width:18px;height:18px;vertical-align:middle;">`;
  const iconeOlho = `<svg class="icone-acao" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const iconeHistorico = `<svg class="icone-acao" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/><path d="M12 7v5l3 3"/></svg>`;
  const iconeTroca = `<span aria-hidden="true">🔄</span>`;

  function abrirModal(elemento) {
    if (!elemento) return;
    elemento.classList.remove("hidden");
    elemento.style.display = "flex";
  }

  function fecharModal(elemento) {
    if (!elemento) return;
    elemento.classList.add("hidden");
    elemento.style.display = "none";
  }

  function fromDbEmpresa(row) {
    return {
      id: row.id,
      ddd: row.ddd || "",
      cidade: row.cidade || "",
      operadora: row.operadora || "",
      number: row.number || "",
      status: row.status || "livre",
      responsavel: row.responsavel || "",
      empresa: row.empresa || "",
      ativo: row.ativo || "",
      observacao: row.observacao || "",
      dataAlteracao: row.data_alteracao || ""
    };
  }

  function toDbEmpresa(item) {
    return {
      ddd: item.ddd || "",
      cidade: item.cidade || "",
      operadora: item.operadora || "",
      number: item.number || "",
      status: item.status || "livre",
      responsavel: item.responsavel || null,
      empresa: item.empresa || null,
      ativo: item.ativo || null,
      observacao: item.observacao || null,
      data_alteracao: item.dataAlteracao || ""
    };
  }

  function toDbUsado(item) {
    return {
      ddd: item.ddd || "",
      cidade: item.cidade || "",
      operadora: item.operadora || "",
      number: item.number || "",
      responsavel: item.responsavel || null,
      empresa: item.empresa || null,
      ativo: item.ativo || "ativado",
      observacao: item.observacao || null,
      data_alteracao: item.dataAlteracao || ""
    };
  }

  async function carregarCaches() {
    const [empresas, usados] = await Promise.all([
      window.appDb.list("empresas", { order: "id.asc" }),
      window.appDb.list("usados", { order: "id.asc" })
    ]);

    empresasCache = empresas.map(fromDbEmpresa);
    usadosCache = usados.map((item) => ({
      id: item.id,
      ddd: item.ddd || "",
      cidade: item.cidade || "",
      operadora: item.operadora || "",
      number: item.number || "",
      responsavel: item.responsavel || "",
      empresa: item.empresa || "",
      ativo: item.ativo || "ativado",
      observacao: item.observacao || "",
      dataAlteracao: item.data_alteracao || ""
    }));
  }

  function numeroExiste(numero, ignoreId = null) {
    const alvo = AppUtils.cleanNumber(numero);

    return [...empresasCache, ...usadosCache].some((item) => {
      if (ignoreId !== null && item.id === ignoreId) return false;
      return AppUtils.cleanNumber(item.number) === alvo;
    });
  }

  function sanitizarEmpresa(payload) {
    return {
      ddd: AppUtils.cleanNumber(payload.ddd).slice(0, 2),
      cidade: AppUtils.normalizeCity(payload.cidade),
      operadora: AppUtils.normalizeOperator(payload.operadora),
      number: AppUtils.cleanNumber(payload.number),
      status: payload.status,
      responsavel: payload.responsavel || "",
      empresa: (payload.empresa || "").trim(),
      ativo: payload.ativo || "",
      observacao: payload.observacao || "",
      dataAlteracao: payload.dataAlteracao || new Date().toLocaleString("pt-BR")
    };
  }

  function updateBulkBarLivres() {
    if (!bulkBarLivres || !bulkInfoLivres) return;
    const total = selecionadosLivres.size;
    bulkInfoLivres.textContent = `${total} selecionado(s)`;
    bulkBarLivres.classList.toggle("hidden", total === 0 || tipoUsuario !== "admin");
  }

  function detalheCombinaComNumero(detail, numeroLimpo) {
    if (!detail) return false;
    if (typeof detail === "string") return AppUtils.cleanNumber(detail).includes(numeroLimpo);

    return Object.values(detail).some((value) => {
      if (value && typeof value === "object") {
        return detalheCombinaComNumero(value, numeroLimpo);
      }
      return AppUtils.cleanNumber(value).includes(numeroLimpo);
    });
  }

  function formatarDetalheHistorico(detail) {
    if (!detail) return "<div>Sem detalhes adicionais.</div>";

    if (detail.field) {
      return `<div>${AppUtils.escapeHtml(detail.field)}: <strong>${AppUtils.escapeHtml(detail.before || "-")}</strong> ${iconeTroca} <strong>${AppUtils.escapeHtml(detail.after || "-")}</strong></div>`;
    }

    if (typeof detail === "object") {
      const pares = Object.entries(detail)
        .filter(([, value]) => value !== undefined && value !== null && value !== "")
        .map(([key, value]) => `<div><strong>${AppUtils.escapeHtml(key)}:</strong> ${AppUtils.escapeHtml(value)}</div>`);

      return pares.length ? pares.join("") : "<div>Sem detalhes adicionais.</div>";
    }

    return `<div>${AppUtils.escapeHtml(detail)}</div>`;
  }

  function formatarAcaoHistorico(action) {
    const mapa = {
      create: "Numero criado",
      update_status: "Status alterado",
      move_to_usados: "Movido para usados",
      update_observacao: "Observacao alterada",
      delete: "Numero excluido",
      delete_all: "Exclusao em massa",
      bulk_update_status: "Edicao em massa",
      bulk_delete: "Exclusao de selecionados",
      bulk_import: "Importacao em lote"
    };

    return mapa[action] || (action || "Alteracao");
  }

  function classeHistorico(action) {
    if ((action || "").includes("delete")) return "danger";
    if ((action || "").includes("create") || (action || "").includes("import")) return "success";
    if ((action || "").includes("move") || (action || "").includes("update")) return "info";
    return "default";
  }

  async function carregarHistoricoLivre(numeroItem) {
    if (!window.appDb) return [];
    if (!historicoCache) {
      try {
        historicoCache = await window.appDb.list("audit_logs", { order: "created_at.desc" });
      } catch (error) {
        console.error(error);
        historicoCache = [];
      }
    }

    const numeroLimpo = AppUtils.cleanNumber(numeroItem?.number);
    return historicoCache.filter((registro) => {
      const detalhes = AppUtils.parseAuditDetails(registro.details);
      const entityId = String(registro.entity_id || "");
      const detailsTexto = typeof registro.details === "string" ? registro.details : "";

      return (
        registro.entity_type === "empresas" &&
        (
          entityId === String(numeroItem?.id || "") ||
          detailsTexto.includes(numeroLimpo) ||
          detalhes.some((detail) => detalheCombinaComNumero(detail, numeroLimpo))
        )
      );
    });
  }

  function renderHistoricoLivre(registros) {
    if (!historicoLivreLista) return;
    if (!registros.length) {
      historicoLivreLista.innerHTML = `<div class="history-item">Nenhum historico encontrado para este numero.</div>`;
      return;
    }

    historicoLivreLista.innerHTML = registros.map((item) => {
      const detalhes = AppUtils.parseAuditDetails(item.details);
      const descricao = detalhes.length
        ? detalhes.map((detail) => formatarDetalheHistorico(detail)).join("")
        : "<div>Sem detalhes adicionais.</div>";

      return `
        <div class="history-item ${classeHistorico(item.action)}">
          <div class="history-dot"></div>
          <div class="history-body">
            <strong>${AppUtils.escapeHtml(formatarAcaoHistorico(item.action))}</strong>
            <div class="history-meta">${AppUtils.escapeHtml(item.actor || "local")} | ${AppUtils.escapeHtml(item.actor_role || "user")} | ${AppUtils.escapeHtml(item.created_at || "")}</div>
            <div class="history-details">${descricao}</div>
          </div>
        </div>
      `;
    }).join("");
  }

  async function carregarEmpresas() {
    try {
      await carregarCaches();
      renderTable(empresasCache);
    } catch (error) {
      console.error(error);
      AppUtils.toast("Nao foi possivel carregar os numeros.", "error");
    }
  }

  async function inserirEmpresa(item) {
    const [salvo] = await window.appDb.insert("empresas", toDbEmpresa(item));
    return fromDbEmpresa(salvo);
  }

  async function atualizarEmpresa(id, payload) {
    const [salvo] = await window.appDb.update("empresas", { id: `eq.${id}` }, payload);
    return fromDbEmpresa(salvo);
  }

  async function excluirEmpresaRemota(id) {
    await window.appDb.remove("empresas", { id: `eq.${id}` });
  }

  async function moverParaUsados(item) {
    await window.appDb.insert("usados", toDbUsado(item));
    await excluirEmpresaRemota(item.id);
  }

  async function inserirEmLotes(table, rows, mapFn, onProgress) {
    const inseridos = [];

    for (let index = 0; index < rows.length; index += TAMANHO_LOTE_IMPORTACAO) {
      const lote = rows.slice(index, index + TAMANHO_LOTE_IMPORTACAO);
      const resposta = await window.appDb.insert(table, lote.map(mapFn));
      inseridos.push(...resposta);

      if (onProgress) {
        onProgress({
          atual: Math.min(index + lote.length, rows.length),
          total: rows.length,
          lote: Math.floor(index / TAMANHO_LOTE_IMPORTACAO) + 1,
          lotes: Math.ceil(rows.length / TAMANHO_LOTE_IMPORTACAO)
        });
      }
    }

    return inseridos;
  }

  function aplicarPermissoes() {
    fecharModal(modal);
    fecharModal(modalUsado);
    fecharModal(modalObservacaoLivre);
    fecharModal(modalHistoricoLivre);

    if (tipoUsuario === "user" && btnNovo) btnNovo.style.display = "none";
    if (tipoUsuario === "user" && btnImportarLivres) btnImportarLivres.style.display = "none";
    if (tipoUsuario === "user" && btnExcluirTodosLivres) btnExcluirTodosLivres.style.display = "none";
    if (tipoUsuario === "user" && selecionarTodosLivres) selecionarTodosLivres.style.display = "none";
    updateBulkBarLivres();
  }

  if (btnSair) {
    btnSair.addEventListener("click", () => {
      localStorage.removeItem("tipoUsuario");
      localStorage.removeItem("usuarioEmail");
      window.location.href = "index.html";
    });
  }

  if (btnUsados) {
    btnUsados.addEventListener("click", () => {
      window.location.href = "tab2.html";
    });
  }

  if (btnFecharUsado) {
    btnFecharUsado.addEventListener("click", () => {
      fecharModal(modalUsado);
    });
  }

  if (modalUsado) {
    modalUsado.addEventListener("click", (e) => {
      if (e.target === modalUsado) {
        fecharModal(modalUsado);
      }
    });
  }

  if (btnNovo) {
    btnNovo.addEventListener("click", () => {
      abrirModal(modal);
    });
  }

  if (btnFechar) {
    btnFechar.addEventListener("click", () => {
      fecharModal(modal);
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === modal) {
      fecharModal(modal);
    }
  });

  if (btnImportarLivres && importarLivresInput) {
    btnImportarLivres.addEventListener("click", () => importarLivresInput.click());
    importarLivresInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) processarImportacaoLivres(file);
    });
  }

  if (btnExcluirTodosLivres) {
    btnExcluirTodosLivres.addEventListener("click", async () => {
      if (tipoUsuario !== "admin") return;
      const confirmado = await AppUtils.confirmDialog({
        title: "Excluir todos os numeros",
        message: "Essa acao remove todos os numeros livres e reservados. Deseja continuar?",
        confirmText: "Excluir Tudo",
        danger: true
      });
      if (!confirmado) return;

      try {
        await window.appDb.remove("empresas", { id: "gt.0" });
        await AppUtils.logAudit({
          entity_type: "empresas",
          entity_id: "all",
          action: "delete_all",
          details: [{ total: empresasCache.length }]
        });
        historicoCache = null;
        empresasCache = [];
        selecionadosLivres.clear();
        renderTable(empresasCache);
        AppUtils.toast("Todos os numeros livres foram excluidos.", "success");
      } catch (error) {
        console.error(error);
        AppUtils.toast("Nao foi possivel excluir todos os numeros.", "error");
      }
    });
  }

  if (empresaForm) {
    empresaForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const candidato = sanitizarEmpresa({
        ddd: document.getElementById("ddd").value,
        cidade: document.getElementById("cidade").value,
        operadora: document.getElementById("operadora").value,
        number: document.getElementById("number").value,
        status: document.getElementById("status").value,
        observacao: observacaoLivreInput ? observacaoLivreInput.value : ""
      });

      const erro = AppUtils.validateLivrePayload(candidato);
      if (erro) {
        AppUtils.toast(erro, "warning");
        return;
      }

      if (numeroExiste(candidato.number)) {
        AppUtils.toast("Esse numero ja existe em livres ou usados.", "warning");
        return;
      }

      try {
        const salvo = await inserirEmpresa(candidato);
        empresasCache.push(salvo);
        await AppUtils.logAudit({
          entity_type: "empresas",
          entity_id: salvo.id,
          action: "create",
          details: [salvo]
        });
        historicoCache = null;
        renderTable(empresasCache);

        empresaForm.reset();
        fecharModal(modal);
        AppUtils.toast("Numero cadastrado com sucesso.", "success");
      } catch (error) {
        console.error(error);
        AppUtils.toast("Nao foi possivel salvar no Supabase.", "error");
      }
    });
  }

  if (btnFecharObservacaoLivre) {
    btnFecharObservacaoLivre.addEventListener("click", () => {
      fecharModal(modalObservacaoLivre);
      numeroEmObservacao = null;
      if (formObservacaoLivre) formObservacaoLivre.reset();
    });
  }

  if (modalObservacaoLivre) {
    modalObservacaoLivre.addEventListener("click", (event) => {
      if (event.target === modalObservacaoLivre) {
        fecharModal(modalObservacaoLivre);
        numeroEmObservacao = null;
      }
    });
  }

  if (formObservacaoLivre) {
    formObservacaoLivre.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!numeroEmObservacao) return;

      const antes = { ...numeroEmObservacao };
      try {
        const salvo = await atualizarEmpresa(numeroEmObservacao.id, {
          observacao: observacaoLivreEditar.value.trim(),
          data_alteracao: new Date().toLocaleString("pt-BR")
        });
        const index = empresasCache.findIndex((item) => item.id === numeroEmObservacao.id);
        if (index >= 0) empresasCache[index] = salvo;
        await AppUtils.logAudit({
          entity_type: "empresas",
          entity_id: salvo.id,
          action: "update_observacao",
          details: AppUtils.diffObjects(antes, salvo, ["observacao", "dataAlteracao"])
        });
        historicoCache = null;
        fecharModal(modalObservacaoLivre);
        numeroEmObservacao = null;
        renderTable(listaAtualSource());
        AppUtils.toast("Observacao atualizada.", "success");
      } catch (error) {
        console.error(error);
        AppUtils.toast("Nao foi possivel salvar a observacao.", "error");
      }
    });
  }

  if (btnFecharHistoricoLivre) {
    btnFecharHistoricoLivre.addEventListener("click", () => fecharModal(modalHistoricoLivre));
  }

  if (modalHistoricoLivre) {
    modalHistoricoLivre.addEventListener("click", (event) => {
      if (event.target === modalHistoricoLivre) fecharModal(modalHistoricoLivre);
    });
  }

  function atualizarContador() {
    let livre = 0;
    let reservado = 0;
    let ocupado = 0;

    empresasCache.forEach((emp) => {
      if (emp.status === "livre") livre++;
      if (emp.status === "reservado") reservado++;
      if (emp.status === "ocupado") ocupado++;
    });

    document.getElementById("countLivre").innerText = livre;
    document.getElementById("countPendente").innerText = reservado;
    document.getElementById("countUsado").innerText = ocupado;
  }

  function paginar(lista) {
    const inicio = (paginaAtual - 1) * itensPorPagina;
    const fim = inicio + itensPorPagina;
    return lista.slice(inicio, fim);
  }

  function atualizarPaginacao(lista) {
    const totalPaginas = Math.ceil(lista.length / itensPorPagina) || 1;

    if (paginaInfo) paginaInfo.innerText = `${paginaAtual} de ${totalPaginas}`;
    if (prevPage) prevPage.disabled = paginaAtual === 1;
    if (nextPage) nextPage.disabled = paginaAtual === totalPaginas;
  }

  function renderTable(lista) {
    listaRenderizada = Array.isArray(lista) ? [...lista] : [];
    empresasTable.innerHTML = "";

    if (lista.length === 0) {
      empresasTable.innerHTML = `
      <tr>
      <td colspan="11">Nenhum numero cadastrado</td>
      </tr>
      `;
      atualizarPaginacao(lista);
      updateBulkBarLivres();
      return;
    }

    const listaPaginada = paginar(lista);

    listaPaginada.forEach((emp, i) => {
      const tr = document.createElement("tr");
      const botaoExcluir = tipoUsuario === "admin"
        ? `<button class="del-btn" aria-label="Excluir" title="Excluir">${iconeLixeira}</button>`
        : `<span style="color:#aaa;">Bloqueado</span>`;

      let opcoesStatus = `
      <option value="livre" ${emp.status === "livre" ? "selected" : ""}>Livre</option>
      <option value="reservado" ${emp.status === "reservado" ? "selected" : ""}>Reservado</option>
      `;

      if (tipoUsuario === "admin") {
        opcoesStatus += `<option value="ocupado" ${emp.status === "ocupado" ? "selected" : ""}>Ocupado</option>`;
      }

      tr.innerHTML = `
      <td>${tipoUsuario === "admin" ? `<input type="checkbox" class="selecionar-livre" data-id="${emp.id}" ${selecionadosLivres.has(emp.id) ? "checked" : ""}>` : ""}</td>
      <td>${String((paginaAtual - 1) * itensPorPagina + i + 1).padStart(3, "0")}</td>
      <td>${emp.ddd}</td>
      <td>${emp.cidade}</td>
      <td>${emp.operadora}</td>
      <td class="numero-copiavel" style="cursor:pointer;">${AppUtils.formatPhone(emp.number)}</td>
      <td>${emp.dataAlteracao || "-"}</td>
      <td>
      <select class="statusSelect">
      ${opcoesStatus}
      </select>
      </td>
      <td style="text-align:center;"><span class="table-action-btn btn-observacao-livre" title="Observacao">${iconeOlho}</span></td>
      <td style="text-align:center;"><span class="table-action-btn btn-historico-livre" title="Historico">${iconeHistorico}</span></td>
      <td>${botaoExcluir}</td>
      `;

      tr.querySelector(".numero-copiavel").addEventListener("click", () => {
        navigator.clipboard.writeText(emp.number);
        AppUtils.toast("Numero copiado.", "success");
      });

      const btnObservacaoLivre = tr.querySelector(".btn-observacao-livre");
      if (btnObservacaoLivre) {
        btnObservacaoLivre.addEventListener("click", () => {
          numeroEmObservacao = emp;
          if (observacaoLivreEditar) observacaoLivreEditar.value = emp.observacao || "";
          abrirModal(modalObservacaoLivre);
        });
      }

      const btnHistoricoLivre = tr.querySelector(".btn-historico-livre");
        if (btnHistoricoLivre) {
          btnHistoricoLivre.addEventListener("click", async () => {
            historicoLivreLista.innerHTML = `<div class="history-item">Carregando historico...</div>`;
            abrirModal(modalHistoricoLivre);
          const registros = await carregarHistoricoLivre(emp);
            renderHistoricoLivre(registros);
          });
        }

      tr.querySelector(".statusSelect").addEventListener("change", async (e) => {
        const novoStatus = e.target.value;

        if (novoStatus === "ocupado") {
          if (tipoUsuario !== "admin") {
            AppUtils.toast("Apenas administradores podem marcar como ocupado.", "warning");
            renderTable(empresasCache);
            return;
          }

          numeroSelecionado = emp;
          abrirModal(modalUsado);
          return;
        }

        const antes = { ...emp };

        try {
          const salvo = await atualizarEmpresa(emp.id, {
            status: novoStatus,
            data_alteracao: new Date().toLocaleString("pt-BR")
          });

          const index = empresasCache.findIndex((item) => item.id === emp.id);
          if (index >= 0) empresasCache[index] = salvo;
          await AppUtils.logAudit({
            entity_type: "empresas",
            entity_id: emp.id,
            action: "update_status",
            details: AppUtils.diffObjects(antes, salvo, ["status", "dataAlteracao"])
          });
          historicoCache = null;
          atualizarContador();
          renderTable(empresasCache);
          AppUtils.toast("Status atualizado.", "success");
        } catch (error) {
          console.error(error);
          AppUtils.toast("Nao foi possivel atualizar o numero.", "error");
          renderTable(empresasCache);
        }
      });

      if (tipoUsuario === "admin") {
        const checkbox = tr.querySelector(".selecionar-livre");
        if (checkbox) {
          checkbox.addEventListener("change", (event) => {
            if (event.target.checked) {
              selecionadosLivres.add(emp.id);
            } else {
              selecionadosLivres.delete(emp.id);
            }
            updateBulkBarLivres();
          });
        }

        tr.querySelector(".del-btn").addEventListener("click", async () => {
          const confirmado = await AppUtils.confirmDialog({
            title: "Excluir numero",
            message: `Deseja excluir o numero ${AppUtils.formatPhone(emp.number)}?`,
            confirmText: "Excluir",
            danger: true
          });
          if (!confirmado) return;

          try {
            await excluirEmpresaRemota(emp.id);
            await AppUtils.logAudit({
              entity_type: "empresas",
              entity_id: emp.id,
              action: "delete",
              details: [emp]
            });
            historicoCache = null;
            empresasCache = empresasCache.filter((item) => item.id !== emp.id);
            selecionadosLivres.delete(emp.id);
            renderTable(empresasCache);
            AppUtils.toast("Numero excluido.", "success");
          } catch (error) {
            console.error(error);
            AppUtils.toast("Nao foi possivel excluir o numero.", "error");
          }
        });
      }

      empresasTable.appendChild(tr);
    });

    atualizarContador();
    atualizarPaginacao(lista);
    if (selecionarTodosLivres && tipoUsuario === "admin") {
      const idsPagina = listaPaginada.map((item) => item.id);
      selecionarTodosLivres.checked = idsPagina.length > 0 && idsPagina.every((id) => selecionadosLivres.has(id));
    }
    updateBulkBarLivres();
  }

  function listaAtualSource() {
    return listaRenderizada.length ? listaRenderizada : empresasCache;
  }

  if (pesquisar) {
    pesquisar.addEventListener("input", () => {
      paginaAtual = 1;
      const q = pesquisar.value.toLowerCase();

      const filtrado = empresasCache.filter((e) =>
        (e.number && AppUtils.formatPhone(e.number).toLowerCase().includes(q)) ||
        (e.ddd && e.ddd.toLowerCase().includes(q)) ||
        (e.cidade && e.cidade.toLowerCase().includes(q)) ||
        (e.operadora && e.operadora.toLowerCase().includes(q)) ||
        (e.status && e.status.toLowerCase().includes(q))
      );

      renderTable(filtrado);
    });
  }

  if (selecionarTodosLivres) {
    selecionarTodosLivres.addEventListener("change", (event) => {
      if (tipoUsuario !== "admin") return;
      const idsPagina = paginar(listaAtualSource()).map((item) => item.id);
      idsPagina.forEach((id) => {
        if (event.target.checked) {
          selecionadosLivres.add(id);
        } else {
          selecionadosLivres.delete(id);
        }
      });
      renderTable(listaAtualSource());
    });
  }

  if (btnLimparSelecaoLivres) {
    btnLimparSelecaoLivres.addEventListener("click", () => {
      selecionadosLivres.clear();
      renderTable(listaAtualSource());
    });
  }

  if (btnAplicarStatusLivres) {
    btnAplicarStatusLivres.addEventListener("click", async () => {
      if (tipoUsuario !== "admin") return;
      const novoStatus = bulkStatusLivres ? bulkStatusLivres.value : "";
      if (!novoStatus || selecionadosLivres.size === 0) {
        AppUtils.toast("Selecione numeros e um status.", "warning");
        return;
      }

      const confirmacao = await AppUtils.confirmDialog({
        title: "Aplicar edicao em massa",
        message: `Alterar o status de ${selecionadosLivres.size} numero(s) para ${novoStatus}?`,
        confirmText: "Aplicar"
      });
      if (!confirmacao) return;

      try {
        for (const id of selecionadosLivres) {
          const item = empresasCache.find((empresa) => empresa.id === id);
          if (!item) continue;
          const antes = { ...item };
          const salvo = await atualizarEmpresa(id, {
            status: novoStatus,
            data_alteracao: new Date().toLocaleString("pt-BR")
          });
          const index = empresasCache.findIndex((empresa) => empresa.id === id);
          if (index >= 0) empresasCache[index] = salvo;
          await AppUtils.logAudit({
            entity_type: "empresas",
            entity_id: salvo.id,
            action: "bulk_update_status",
            details: AppUtils.diffObjects(antes, salvo, ["status", "dataAlteracao"])
          });
        }

        if (bulkStatusLivres) bulkStatusLivres.value = "";
        selecionadosLivres.clear();
        historicoCache = null;
        renderTable(empresasCache);
        AppUtils.toast("Edicao em massa concluida.", "success");
      } catch (error) {
        console.error(error);
        AppUtils.toast("Nao foi possivel aplicar a edicao em massa.", "error");
      }
    });
  }

  if (btnExcluirSelecionadosLivres) {
    btnExcluirSelecionadosLivres.addEventListener("click", async () => {
      if (tipoUsuario !== "admin" || selecionadosLivres.size === 0) return;
      const confirmacao = await AppUtils.confirmDialog({
        title: "Excluir selecionados",
        message: `Deseja excluir ${selecionadosLivres.size} numero(s) selecionado(s)?`,
        confirmText: "Excluir",
        danger: true
      });
      if (!confirmacao) return;

      try {
        for (const id of [...selecionadosLivres]) {
          const item = empresasCache.find((empresa) => empresa.id === id);
          if (!item) continue;
          await excluirEmpresaRemota(id);
          await AppUtils.logAudit({
            entity_type: "empresas",
            entity_id: id,
            action: "bulk_delete",
            details: [item]
          });
        }

        empresasCache = empresasCache.filter((item) => !selecionadosLivres.has(item.id));
        selecionadosLivres.clear();
        historicoCache = null;
        renderTable(empresasCache);
        AppUtils.toast("Numeros selecionados excluidos.", "success");
      } catch (error) {
        console.error(error);
        AppUtils.toast("Nao foi possivel excluir os selecionados.", "error");
      }
    });
  }

  const filtros = document.querySelectorAll(".filtro-btn");
  filtros.forEach((btn) => {
    btn.addEventListener("click", () => {
      paginaAtual = 1;
      const status = btn.dataset.status;

      if (status === "todos") {
        renderTable(empresasCache);
        return;
      }

      renderTable(empresasCache.filter((emp) => emp.status === status));
    });
  });

  const colunas = document.querySelectorAll(".ordenar");
  let ordemAsc = true;

  colunas.forEach((col) => {
    col.addEventListener("click", () => {
      const campo = col.dataset.col;
      empresasCache.sort((a, b) => {
        const valA = a[campo] || "";
        const valB = b[campo] || "";

        if (valA < valB) return ordemAsc ? -1 : 1;
        if (valA > valB) return ordemAsc ? 1 : -1;
        return 0;
      });

      ordemAsc = !ordemAsc;
      renderTable(empresasCache);
    });
  });

  if (formUsado) {
    formUsado.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!numeroSelecionado) return;

      const antes = { ...numeroSelecionado };
      numeroSelecionado.responsavel = document.getElementById("responsavel").value;
      numeroSelecionado.empresa = document.getElementById("empresaUsado").value.trim();
      numeroSelecionado.ativo = "ativado";
      numeroSelecionado.dataAlteracao = new Date().toLocaleString("pt-BR");

      try {
        await moverParaUsados(numeroSelecionado);
        await AppUtils.logAudit({
          entity_type: "empresas",
          entity_id: numeroSelecionado.id,
          action: "move_to_usados",
          details: AppUtils.diffObjects(antes, numeroSelecionado, ["responsavel", "empresa", "ativo", "dataAlteracao"])
        });
        historicoCache = null;
        empresasCache = empresasCache.filter((n) => n.id !== numeroSelecionado.id);
        AppUtils.toast("Numero movido para usados.", "success");
        window.location.href = "tab2.html";
      } catch (error) {
        console.error(error);
        AppUtils.toast("Nao foi possivel mover o numero para usados.", "error");
      }
    });
  }

  async function processarImportacaoLivres(file) {
    const reader = new FileReader();

    reader.onload = async function(event) {
      const linhas = event.target.result.split("\n");
      const novos = [];
      let importados = 0;
      let duplicados = 0;
      let invalidos = 0;

      linhas.slice(1).forEach((linha) => {
        if (!linha.trim()) return;
        const col = linha.split(";");
        if (col.length < 4) {
          invalidos++;
          return;
        }

        const candidato = sanitizarEmpresa({
          ddd: col[0]?.trim(),
          cidade: col[1]?.trim(),
          operadora: col[2]?.trim(),
          number: col[3]?.trim(),
          status: (col[4]?.trim() || "livre").toLowerCase()
        });

        const erro = AppUtils.validateLivrePayload(candidato);
        if (erro) {
          invalidos++;
          return;
        }

        if (numeroExiste(candidato.number) || novos.some((item) => item.number === candidato.number)) {
          duplicados++;
          return;
        }

        novos.push(candidato);
        importados++;
      });

      if (novos.length === 0) {
        AppUtils.toast(`Importados: ${importados} | Duplicados: ${duplicados} | Invalidos: ${invalidos}`, "warning", 4200);
        return;
      }

      const confirmarImportacao = await AppUtils.previewDialog({
        title: "Pre-visualizacao da importacao",
        summary: [
          { label: "Prontos para importar", value: novos.length },
          { label: "Duplicados", value: duplicados },
          { label: "Invalidos", value: invalidos }
        ],
        columns: [
          { key: "ddd", label: "DDD" },
          { key: "cidade", label: "Cidade" },
          { key: "operadora", label: "Operadora" },
          { key: "number", label: "Numero" },
          { key: "status", label: "Status" }
        ],
        rows: novos.slice(0, 8).map((item) => ({
          ...item,
          number: AppUtils.formatPhone(item.number)
        })),
        confirmText: "Importar Agora"
      });

      if (!confirmarImportacao) {
        AppUtils.toast("Importacao cancelada.", "info");
        return;
      }

      try {
        if (btnImportarLivres) {
          btnImportarLivres.disabled = true;
          btnImportarLivres.querySelector("span").textContent = "Importando...";
        }

        const inseridos = await inserirEmLotes("empresas", novos, toDbEmpresa, ({ lote, lotes }) => {
          if (btnImportarLivres) {
            btnImportarLivres.querySelector("span").textContent = `Lote ${lote}/${lotes}`;
          }
        });
        const salvos = inseridos.map(fromDbEmpresa);
        empresasCache = [...empresasCache, ...salvos];
        await AppUtils.logAudit({
          entity_type: "empresas",
          entity_id: "import",
          action: "bulk_import",
          details: [{ total: salvos.length }]
        });
        historicoCache = null;
        renderTable(empresasCache);
        AppUtils.toast(`Importados: ${importados} | Duplicados: ${duplicados} | Invalidos: ${invalidos}`, "success", 4200);
      } catch (error) {
        console.error(error);
        AppUtils.toast("Nao foi possivel importar os numeros livres.", "error");
      } finally {
        if (btnImportarLivres) {
          btnImportarLivres.disabled = false;
          btnImportarLivres.querySelector("span").textContent = "Importar";
        }
      }
    };

    reader.readAsText(file);
  }

  if (prevPage) {
    prevPage.addEventListener("click", () => {
      if (paginaAtual > 1) {
        paginaAtual--;
        renderTable(empresasCache);
      }
    });
  }

  if (nextPage) {
    nextPage.addEventListener("click", () => {
      const totalPaginas = Math.ceil(empresasCache.length / itensPorPagina);
      if (paginaAtual < totalPaginas) {
        paginaAtual++;
        renderTable(empresasCache);
      }
    });
  }

  async function init() {
    aplicarPermissoes();
    await carregarEmpresas();
  }

  init();
});
