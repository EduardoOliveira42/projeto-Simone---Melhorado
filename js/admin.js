let paginaAtual = 'dashboard';
let calendarioData = new Date();
let idEdicao = null;

document.addEventListener('DOMContentLoaded', () => {
  atualizarDataTopBar();
  navegarPara('dashboard');
  configurarSidebar();
  configurarModal();
  configurarAtalhos();
});

function atualizarDataTopBar() {
  const el = document.getElementById('topDate');
  if (el) {
    const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
    const dias = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
    const hoje = new Date();
    el.textContent = `${dias[hoje.getDay()]}, ${hoje.getDate()} de ${meses[hoje.getMonth()]} de ${hoje.getFullYear()}`;
  }
}

function configurarSidebar() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const pagina = item.dataset.pagina;
      if (pagina) navegarPara(pagina);
      document.querySelector('.sidebar').classList.remove('aberta');
    });
  });

  const btnMenu = document.getElementById('btnMenu');
  if (btnMenu) {
    btnMenu.addEventListener('click', () => {
      document.querySelector('.sidebar').classList.toggle('aberta');
    });
  }

  document.addEventListener('click', e => {
    const sidebar = document.querySelector('.sidebar');
    const btnMenu = document.getElementById('btnMenu');
    if (sidebar && sidebar.classList.contains('aberta') && !sidebar.contains(e.target) && e.target !== btnMenu) {
      sidebar.classList.remove('aberta');
    }
  });
}

function configurarAtalhos() {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.ativo').forEach(m => fecharModal(m.id));
    }
  });
}

function navegarPara(pagina) {
  paginaAtual = pagina;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('ativo'));
  const navBtn = document.querySelector(`[data-pagina="${pagina}"]`);
  if (navBtn) navBtn.classList.add('ativo');

  document.querySelectorAll('.page').forEach(p => p.classList.remove('ativa'));
  const page = document.getElementById('page-' + pagina);
  if (page) page.classList.add('ativa');

  const titulos = {
    dashboard: 'Dashboard',
    clientes: 'Cadastro de Clientes',
    agendamentos: 'Agendamentos',
    servicos: 'Serviços',
    historico: 'Histórico',
    relatorios: 'Relatórios',
    backup: 'Backup'
  };
  const topTitle = document.getElementById('topTitle');
  if (topTitle) topTitle.textContent = titulos[pagina] || pagina;

  if (pagina === 'dashboard') renderDashboard();
  else if (pagina === 'clientes') renderClientes();
  else if (pagina === 'agendamentos') renderAgendamentos();
  else if (pagina === 'servicos') renderServicos();
  else if (pagina === 'historico') renderHistorico();
  else if (pagina === 'relatorios') renderRelatorios();
  else if (pagina === 'backup') renderBackup();
}

// ==================== DASHBOARD ====================
function renderDashboard() {
  const stats = DB.obterEstatisticas();
  const container = document.getElementById('dashboard-content');

  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon rosa">👥</div>
        <div class="stat-valor">${stats.totalClientes}</div>
        <div class="stat-label">Total de Clientes</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon verde">📅</div>
        <div class="stat-valor">${stats.agendamentosHoje}</div>
        <div class="stat-label">Agendamentos Hoje</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon azul">📋</div>
        <div class="stat-valor">${stats.proximosAgendamentos}</div>
        <div class="stat-label">Próximos Atendimentos</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon laranja">💰</div>
        <div class="stat-valor">R$ ${stats.faturamentoMes.toFixed(2)}</div>
        <div class="stat-label">Faturamento Mensal</div>
      </div>
    </div>

    <div class="relatorio-grid">
      <div class="relatorio-card">
        <h4>Próximos Agendamentos</h4>
        <div id="proxAgendamentos"></div>
      </div>
      <div class="relatorio-card">
        <h4>Serviços Mais Realizados</h4>
        <div id="rankServicos"></div>
      </div>
      <div class="relatorio-card">
        <h4>Resumo do Dia</h4>
        <div id="resumoDia"></div>
      </div>
    </div>
  `;

  const agds = DB.listarAgendamentos().filter(a => a.status !== 'cancelado').slice(0, 5);
  const proxDiv = container.querySelector('#proxAgendamentos');
  if (agds.length === 0) {
    proxDiv.innerHTML = '<div class="empty-state"><div class="empty-icon">📅</div><p>Nenhum agendamento próximo.</p></div>';
  } else {
    proxDiv.innerHTML = agds.map(a => `
      <div class="relatorio-item">
        <span class="label">${a.clienteNome} - ${a.servicoNome}</span>
        <span class="valor">${formatarDataBR(a.data)} ${a.hora}</span>
      </div>
    `).join('');
  }

  const rankDiv = container.querySelector('#rankServicos');
  if (stats.rankingServicos.length === 0) {
    rankDiv.innerHTML = '<div class="empty-state"><div class="empty-icon">💅</div><p>Nenhum atendimento registrado.</p></div>';
  } else {
    rankDiv.innerHTML = stats.rankingServicos.map(([nome, qtd]) => `
      <div class="relatorio-item">
        <span class="label">${nome}</span>
        <span class="valor">${qtd}x</span>
      </div>
    `).join('');
  }

  const hoje = new Date().toISOString().split('T')[0];
  const agdsHoje = DB.listarAgendamentos({ data: hoje });
  const resumoDiv = container.querySelector('#resumoDia');
  if (agdsHoje.length === 0) {
    resumoDiv.innerHTML = '<div class="empty-state"><div class="empty-icon">✨</div><p>Nenhum agendamento para hoje.</p></div>';
  } else {
    const statusCount = { agendado: 0, confirmado: 0, concluido: 0 };
    agdsHoje.forEach(a => { if (statusCount[a.status] !== undefined) statusCount[a.status]++; });
    resumoDiv.innerHTML = `
      <div class="relatorio-item">
        <span class="label">Agendados</span>
        <span class="valor">${statusCount.agendado}</span>
      </div>
      <div class="relatorio-item">
        <span class="label">Confirmados</span>
        <span class="valor">${statusCount.confirmado}</span>
      </div>
      <div class="relatorio-item">
        <span class="label">Concluídos</span>
        <span class="valor">${statusCount.concluido}</span>
      </div>
      <div class="relatorio-item">
        <span class="label">Total Hoje</span>
        <span class="valor">${agdsHoje.length}</span>
      </div>
    `;
  }
}

// ==================== CLIENTES ====================
function renderClientes(filtro) {
  const clientes = DB.listarClientes(filtro);
  const container = document.getElementById('page-clientes');
  container.innerHTML = `
    <div class="tabela-container">
      <div class="tabela-header">
        <h3>Clientes Cadastrados</h3>
        <div class="tabela-filtros">
          <input type="text" id="buscaCliente" placeholder="Buscar por nome ou telefone..." value="${filtro || ''}">
          <button class="btn-novo" onclick="abrirModalCliente()">+ Novo Cliente</button>
        </div>
      </div>
      <div style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>WhatsApp</th>
              <th>Data Nasc.</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${clientes.length === 0 ? '<tr><td colspan="5" style="text-align:center;color:var(--cinza-claro);padding:30px">Nenhum cliente encontrado.</td></tr>' :
              clientes.map(c => `
                <tr>
                  <td><strong>${c.nome}</strong></td>
                  <td>${c.telefone || '-'}</td>
                  <td>${c.whatsapp || '-'}</td>
                  <td>${c.dataNascimento ? formatarDataBR(c.dataNascimento) : '-'}</td>
                  <td>
                    <button class="btn-acao btn-editar" onclick="editarCliente('${c.id}')">Editar</button>
                    <button class="btn-acao btn-excluir" onclick="confirmarExcluirCliente('${c.id}','${c.nome.replace(/'/g, "\\'")}')">Excluir</button>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('buscaCliente').addEventListener('input', e => {
    renderClientes(e.target.value);
  });
}

function abrirModalCliente(cliente) {
  idEdicao = cliente ? cliente.id : null;
  const modal = document.getElementById('modalCliente');
  document.getElementById('modalClienteTitle').textContent = cliente ? 'Editar Cliente' : 'Novo Cliente';
  document.getElementById('clienteNome').value = cliente ? cliente.nome : '';
  document.getElementById('clienteTelefone').value = cliente ? (cliente.telefone || '') : '';
  document.getElementById('clienteWhatsApp').value = cliente ? (cliente.whatsapp || '') : '';
  document.getElementById('clienteNascimento').value = cliente ? (cliente.dataNascimento || '') : '';
  document.getElementById('clienteObs').value = cliente ? (cliente.observacoes || '') : '';
  modal.classList.add('ativo');
  document.getElementById('clienteNome').focus();
}

function editarCliente(id) {
  const c = DB.buscarCliente(id);
  if (c) abrirModalCliente(c);
}

function confirmarExcluirCliente(id, nome) {
  if (confirm(`Excluir cliente "${nome}"?\nTodos os agendamentos também serão removidos.`)) {
    DB.excluirCliente(id);
    toast('Cliente excluído.', 'sucesso');
    renderClientes();
  }
}

function salvarClienteForm() {
  const dados = {
    id: idEdicao,
    nome: document.getElementById('clienteNome').value.trim(),
    telefone: document.getElementById('clienteTelefone').value.trim(),
    whatsapp: document.getElementById('clienteWhatsApp').value.trim(),
    dataNascimento: document.getElementById('clienteNascimento').value,
    observacoes: document.getElementById('clienteObs').value.trim()
  };
  if (!dados.nome) { toast('Informe o nome.', 'erro'); return; }
  DB.salvarCliente(dados);
  fecharModal('modalCliente');
  toast(idEdicao ? 'Cliente atualizado!' : 'Cliente cadastrado!', 'sucesso');
  idEdicao = null;
  renderClientes();
}

// ==================== AGENDAMENTOS ====================
function renderAgendamentos() {
  const container = document.getElementById('page-agendamentos');

  container.innerHTML = `
    <div style="display:flex;gap:20px;flex-wrap:wrap;margin-bottom:24px">
      <div class="tabela-container" style="flex:1;min-width:320px">
        <div class="tabela-header">
          <h3>Calendário</h3>
          <div style="display:flex;gap:8px;align-items:center">
            <button class="btn-novo" onclick="abrirModalAgendamento()">+ Novo Agendamento</button>
          </div>
        </div>
        <div style="padding:20px">
          <div class="calendario-header">
            <button onclick="calMudarMes(-1)">◀</button>
            <h3 id="calMesAno"></h3>
            <button onclick="calMudarMes(1)">▶</button>
          </div>
          <div class="calendario-grid" id="calGrid"></div>
        </div>
      </div>

      <div class="tabela-container" style="flex:1;min-width:320px">
        <div class="tabela-header">
          <h3>Agendamentos</h3>
          <div class="tabela-filtros">
            <input type="text" id="buscaAgd" placeholder="Buscar cliente...">
            <select id="filtroStatusAgd">
              <option value="">Todos</option>
              <option value="agendado">Agendado</option>
              <option value="confirmado">Confirmado</option>
              <option value="concluido">Concluído</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
        </div>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Serviço</th>
                <th>Data</th>
                <th>Hora</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody id="tabelaAgds"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.getElementById('filtroStatusAgd').addEventListener('change', () => renderTabelaAgds());
  document.getElementById('buscaAgd').addEventListener('input', () => renderTabelaAgds());
  renderCalendario();
  renderTabelaAgds();
}

function renderTabelaAgds(filtroData) {
  const statusFiltro = document.getElementById('filtroStatusAgd')?.value || '';
  const buscaFiltro = document.getElementById('buscaAgd')?.value?.toLowerCase() || '';
  let agds = DB.listarAgendamentos();

  if (filtroData) agds = agds.filter(a => a.data === filtroData);
  if (statusFiltro) agds = agds.filter(a => a.status === statusFiltro);
  if (buscaFiltro) agds = agds.filter(a => a.clienteNome.toLowerCase().includes(buscaFiltro));

  const tbody = document.getElementById('tabelaAgds');
  if (!tbody) return;

  if (agds.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--cinza-claro);padding:24px">Nenhum agendamento encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = agds.map(a => `
    <tr>
      <td><strong>${a.clienteNome}</strong></td>
      <td>${a.servicoNome}</td>
      <td>${formatarDataBR(a.data)}</td>
      <td>${a.hora}</td>
      <td><span class="status-badge status-${a.status}">${a.status.charAt(0).toUpperCase() + a.status.slice(1)}</span></td>
      <td>
        <button class="btn-acao btn-editar" onclick="editarAgendamento('${a.id}')">Editar</button>
        ${a.status !== 'cancelado' && a.status !== 'concluido' ? `
          <button class="btn-acao" style="background:#E8F5E9;color:#2E7D32" onclick="mudarStatus('${a.id}','confirmado')">Confirmar</button>
          <button class="btn-acao" style="background:#E3F2FD;color:#1565C0" onclick="mudarStatus('${a.id}','concluido')">Concluir</button>
          <button class="btn-acao btn-excluir" onclick="mudarStatus('${a.id}','cancelado')">Cancelar</button>
        ` : ''}
      </td>
    </tr>
  `).join('');
}

function renderCalendario() {
  const grid = document.getElementById('calGrid');
  const mesAnoEl = document.getElementById('calMesAno');
  if (!grid || !mesAnoEl) return;

  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  mesAnoEl.textContent = `${meses[calendarioData.getMonth()]} ${calendarioData.getFullYear()}`;

  const primeiroDia = new Date(calendarioData.getFullYear(), calendarioData.getMonth(), 1).getDay();
  const diasNoMes = new Date(calendarioData.getFullYear(), calendarioData.getMonth() + 1, 0).getDate();
  const diasMesAnt = new Date(calendarioData.getFullYear(), calendarioData.getMonth(), 0).getDate();
  const hoje = new Date();
  const hojeStr = hoje.toISOString().split('T')[0];

  const agds = DB.listarAgendamentos();
  const datasComAgd = new Set(agds.filter(a => a.status !== 'cancelado').map(a => a.data));

  let html = '';
  const diasSemana = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  diasSemana.forEach(d => { html += `<div class="dia-semana">${d}</div>`; });

  for (let i = 0; i < primeiroDia; i++) {
    const dia = diasMesAnt - primeiroDia + i + 1;
    html += `<div class="dia outro-mes">${dia}</div>`;
  }

  for (let d = 1; d <= diasNoMes; d++) {
    const dataStr = `${calendarioData.getFullYear()}-${String(calendarioData.getMonth()+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const ehHoje = dataStr === hojeStr;
    const temAgd = datasComAgd.has(dataStr);
    html += `<div class="dia ${ehHoje ? 'hoje' : ''}" onclick="filtrarPorData('${dataStr}')">${d}${temAgd ? '<div class="ponto-agendamento"></div>' : ''}</div>`;
  }

  const totalCelulas = primeiroDia + diasNoMes;
  const restante = totalCelulas % 7 === 0 ? 0 : 7 - (totalCelulas % 7);
  for (let i = 1; i <= restante; i++) {
    html += `<div class="dia outro-mes">${i}</div>`;
  }

  grid.innerHTML = html;
}

function calMudarMes(direcao) {
  calendarioData.setMonth(calendarioData.getMonth() + direcao);
  renderCalendario();
}

function filtrarPorData(data) {
  renderTabelaAgds(data);
}

function abrirModalAgendamento(agendamento) {
  idEdicao = agendamento ? agendamento.id : null;
  const modal = document.getElementById('modalAgendamento');
  document.getElementById('modalAgendamentoTitle').textContent = agendamento ? 'Editar Agendamento' : 'Novo Agendamento';

  const selectServ = document.getElementById('agdServico');
  selectServ.innerHTML = '<option value="">Selecione...</option>';
  DB.listarServicos().forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = `${s.nome} - R$ ${s.preco}`;
    if (agendamento && agendamento.servicoId == s.id) opt.selected = true;
    selectServ.appendChild(opt);
  });

  document.getElementById('agdCliente').value = agendamento ? agendamento.clienteNome : '';
  document.getElementById('agdTelefone').value = agendamento ? (agendamento.telefone || '') : '';
  document.getElementById('agdData').value = agendamento ? agendamento.data : '';
  document.getElementById('agdHora').value = agendamento ? agendamento.hora : '';
  document.getElementById('agdObs').value = agendamento ? (agendamento.observacoes || '') : '';
  modal.classList.add('ativo');
  document.getElementById('agdCliente').focus();
}

function editarAgendamento(id) {
  const a = DB.buscarAgendamento(id);
  if (a) abrirModalAgendamento(a);
}

function mudarStatus(id, status) {
  const msgs = {
    confirmado: 'Agendamento confirmado!',
    concluido: 'Atendimento concluído e registrado no histórico.',
    cancelado: 'Agendamento cancelado.'
  };
  DB.alterarStatus(id, status);
  toast(msgs[status] || 'Status atualizado.', 'sucesso');
  renderAgendamentos();
}

function salvarAgendamentoForm() {
  const selectServ = document.getElementById('agdServico');
  const servico = DB.listarServicos().find(s => s.id == selectServ.value);
  const dados = {
    id: idEdicao,
    clienteNome: document.getElementById('agdCliente').value.trim(),
    telefone: document.getElementById('agdTelefone').value.trim(),
    servicoId: parseInt(selectServ.value),
    servicoNome: servico ? servico.nome : '',
    data: document.getElementById('agdData').value,
    hora: document.getElementById('agdHora').value,
    observacoes: document.getElementById('agdObs').value.trim(),
    status: idEdicao ? undefined : 'agendado'
  };
  if (!dados.clienteNome) { toast('Informe o nome da cliente.', 'erro'); return; }
  if (!dados.data || !dados.hora) { toast('Informe data e hora.', 'erro'); return; }
  DB.salvarAgendamento(dados);
  fecharModal('modalAgendamento');
  toast(idEdicao ? 'Agendamento atualizado!' : 'Agendamento criado!', 'sucesso');
  idEdicao = null;
  renderAgendamentos();
}

// ==================== SERVICOS ====================
function renderServicos() {
  const servicos = DB.listarServicos();
  const container = document.getElementById('page-servicos');
  container.innerHTML = `
    <div class="tabela-container">
      <div class="tabela-header">
        <h3>Serviços Disponíveis</h3>
        <button class="btn-novo" onclick="abrirModalServico()">+ Novo Serviço</button>
      </div>
      <div style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Preço</th>
              <th>Duração</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${servicos.map(s => `
              <tr>
                <td><strong>${s.nome}</strong></td>
                <td>R$ ${s.preco.toFixed(2)}</td>
                <td>${s.duracao} min</td>
                <td>
                  <button class="btn-acao btn-editar" onclick="editarServico(${s.id})">Editar</button>
                  <button class="btn-acao btn-excluir" onclick="excluirServico(${s.id},'${s.nome.replace(/'/g, "\\'")}')">Excluir</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function abrirModalServico(servico) {
  idEdicao = servico ? servico.id : null;
  document.getElementById('modalServicoTitle').textContent = servico ? 'Editar Serviço' : 'Novo Serviço';
  document.getElementById('servNome').value = servico ? servico.nome : '';
  document.getElementById('servPreco').value = servico ? servico.preco : '';
  document.getElementById('servDuracao').value = servico ? servico.duracao : 60;
  document.getElementById('modalServico').classList.add('ativo');
  document.getElementById('servNome').focus();
}

function editarServico(id) {
  const s = DB.listarServicos().find(s => s.id === id);
  if (s) abrirModalServico(s);
}

function excluirServico(id, nome) {
  if (confirm(`Excluir serviço "${nome}"?`)) {
    DB.excluirServico(id);
    toast('Serviço excluído.', 'sucesso');
    renderServicos();
  }
}

function salvarServicoForm() {
  const dados = {
    id: idEdicao,
    nome: document.getElementById('servNome').value.trim(),
    preco: parseFloat(document.getElementById('servPreco').value) || 0,
    duracao: parseInt(document.getElementById('servDuracao').value) || 60
  };
  if (!dados.nome) { toast('Informe o nome do serviço.', 'erro'); return; }
  DB.salvarServico(dados);
  fecharModal('modalServico');
  toast(idEdicao ? 'Serviço atualizado!' : 'Serviço cadastrado!', 'sucesso');
  idEdicao = null;
  renderServicos();
}

// ==================== HISTORICO ====================
function renderHistorico() {
  const historico = DB.listarHistorico();
  const container = document.getElementById('page-historico');
  container.innerHTML = `
    <div class="tabela-container">
      <div class="tabela-header">
        <h3>Histórico de Atendimentos</h3>
        <div class="tabela-filtros">
          <input type="text" id="buscaHistorico" placeholder="Buscar cliente...">
        </div>
      </div>
      <div style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Serviço</th>
              <th>Valor</th>
              <th>Data</th>
              <th>Hora</th>
            </tr>
          </thead>
          <tbody>
            ${historico.length === 0 ? '<tr><td colspan="5" style="text-align:center;color:var(--cinza-claro);padding:30px">Nenhum atendimento registrado.</td></tr>' :
              historico.map(h => `
                <tr>
                  <td><strong>${h.clienteNome}</strong></td>
                  <td>${h.servicoNome}</td>
                  <td>R$ ${(h.valor || 0).toFixed(2)}</td>
                  <td>${formatarDataBR(h.data)}</td>
                  <td>${h.hora || '-'}</td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('buscaHistorico').addEventListener('input', e => {
    const busca = e.target.value.toLowerCase();
    const tbody = container.querySelector('tbody');
    const rows = tbody.querySelectorAll('tr');
    rows.forEach(row => {
      const text = row.textContent.toLowerCase();
      row.style.display = text.includes(busca) ? '' : 'none';
    });
  });
}

// ==================== RELATORIOS ====================
function renderRelatorios() {
  const stats = DB.obterEstatisticas();
  const container = document.getElementById('page-relatorios');

  let rankingHtml = '';
  if (stats.rankingServicos.length === 0) {
    rankingHtml = '<div class="empty-state"><div class="empty-icon">📊</div><p>Sem dados suficientes.</p></div>';
  } else {
    rankingHtml = stats.rankingServicos.map(([nome, qtd], i) => `
      <div class="relatorio-item">
        <span class="label">${i + 1}º ${nome}</span>
        <span class="valor">${qtd}x realizado</span>
      </div>
    `).join('');
  }

  container.innerHTML = `
    <div class="relatorio-grid">
      <div class="relatorio-card">
        <h4>Resumo Geral</h4>
        <div class="relatorio-item">
          <span class="label">Total de Clientes</span>
          <span class="valor">${stats.totalClientes}</span>
        </div>
        <div class="relatorio-item">
          <span class="label">Total de Atendimentos</span>
          <span class="valor">${stats.totalAtendimentos}</span>
        </div>
        <div class="relatorio-item">
          <span class="label">Agendamentos no Mês</span>
          <span class="valor">${stats.agendamentosMes}</span>
        </div>
      </div>
      <div class="relatorio-card">
        <h4>Faturamento</h4>
        <div class="relatorio-item">
          <span class="label">Este Mês</span>
          <span class="valor">R$ ${stats.faturamentoMes.toFixed(2)}</span>
        </div>
        <div class="relatorio-item">
          <span class="label">Este Ano</span>
          <span class="valor">R$ ${stats.faturamentoAno.toFixed(2)}</span>
        </div>
        <div class="relatorio-item">
          <span class="label">Ticket Médio</span>
          <span class="valor">R$ ${stats.totalAtendimentos > 0 ? (stats.faturamentoMes / stats.totalAtendimentos).toFixed(2) : '0.00'}</span>
        </div>
      </div>
      <div class="relatorio-card">
        <h4>Serviços Mais Realizados</h4>
        ${rankingHtml}
      </div>
    </div>
  `;
}

// ==================== BACKUP ====================
function renderBackup() {
  const container = document.getElementById('page-backup');
  container.innerHTML = `
    <div class="backup-area">
      <h3>Backup e Restauração</h3>
      <p style="color:var(--cinza-claro);margin-bottom:24px">Exporte seus dados para um arquivo JSON ou importe um backup anterior.</p>
      <div class="backup-btns">
        <button class="backup-btn backup-exportar" onclick="DB.exportarDados();toast('Backup exportado!','sucesso')">
          📥 Exportar Backup
        </button>
        <label class="backup-btn backup-importar" style="cursor:pointer">
          📤 Importar Backup
          <input type="file" accept=".json" style="display:none" onchange="importarBackup(event)">
        </label>
      </div>
    </div>
  `;
}

function importarBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    if (DB.importarDados(e.target.result)) {
      toast('Backup importado com sucesso!', 'sucesso');
      navegarPara(paginaAtual);
    } else {
      toast('Arquivo de backup inválido.', 'erro');
    }
  };
  reader.readAsText(file);
}

// ==================== MODALS ====================
function configurarModal() {
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) fecharModal(overlay.id);
    });
  });
  document.querySelectorAll('.fechar').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal-overlay');
      if (modal) fecharModal(modal.id);
    });
  });
}

function fecharModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('ativo');
  idEdicao = null;
}

// ==================== UTILS ====================
function formatarDataBR(data) {
  if (!data) return '-';
  const [y, m, d] = data.split('-');
  return `${d}/${m}/${y}`;
}

function toast(msg, tipo) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = `toast ${tipo || 'info'}`;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
