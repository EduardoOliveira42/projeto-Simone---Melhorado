let paginaAtual = 'dashboard';
let calendarioData = new Date();
let idEdicao = null;
let dataSelecionada = null;

document.addEventListener('DOMContentLoaded', () => {
  // Verificar autenticação
  if (localStorage.getItem('admin_autenticado') === 'true') {
    document.getElementById('loginOverlay').classList.add('oculto');
  }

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
    historico: 'Histórico de Atendimentos',
    relatorios: 'Relatórios',
    config: 'Configurações',
    backup: 'Backup e Restauração'
  };
  const topTitle = document.getElementById('topTitle');
  if (topTitle) topTitle.textContent = titulos[pagina] || pagina;

  if (pagina === 'dashboard') renderDashboard();
  else if (pagina === 'clientes') renderClientes();
  else if (pagina === 'agendamentos') renderAgendamentos();
  else if (pagina === 'servicos') renderServicos();
  else if (pagina === 'historico') renderHistorico();
  else if (pagina === 'relatorios') renderRelatorios();
  else if (pagina === 'config') renderConfig();
  else if (pagina === 'backup') renderBackup();
}

// ==================== DASHBOARD ====================
function renderDashboard() {
  const stats = DB.obterEstatisticas();
  const container = document.getElementById('dashboard-content');
  const config = DB.obterConfig();

  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

  const hoje = new Date();
  const dataHoje = hoje.toISOString().split('T')[0];
  const agdsHoje = DB.obterAgendamentosPorData(dataHoje);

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
        <div class="stat-label">Atendimentos Hoje</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon azul">📋</div>
        <div class="stat-valor">${stats.proximosAgendamentos}</div>
        <div class="stat-label">Próximos Agendamentos</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon laranja">💰</div>
        <div class="stat-valor">R$ ${stats.faturamentoMes.toFixed(2)}</div>
        <div class="stat-label">Faturamento Mensal</div>
        ${stats.variacaoFaturamento > 0
          ? `<div class="stat-tendencia positiva">↑ ${stats.variacaoFaturamento}% vs mês anterior</div>`
          : stats.variacaoFaturamento < 0
            ? `<div class="stat-tendencia negativa">↓ ${Math.abs(stats.variacaoFaturamento)}% vs mês anterior</div>`
            : ''}
      </div>
      <div class="stat-card">
        <div class="stat-icon roxo">🎯</div>
        <div class="stat-valor">${stats.totalAtendimentos}</div>
        <div class="stat-label">Total de Atendimentos</div>
      </div>
    </div>

    <!-- AÇÕES RÁPIDAS -->
    <div class="acoes-rapidas">
      <button class="btn-acao-rapida" onclick="abrirModalAgendamento()">
        <span class="acao-icono">📅</span>
        <span>Novo Agendamento</span>
      </button>
      <button class="btn-acao-rapida" onclick="abrirModalCliente()">
        <span class="acao-icono">👤</span>
        <span>Novo Cliente</span>
      </button>
      <button class="btn-acao-rapida" onclick="navegarPara('historico')">
        <span class="acao-icono">📋</span>
        <span>Ver Histórico</span>
      </button>
      <button class="btn-acao-rapida" onclick="navegarPara('relatorios')">
        <span class="acao-icono">📈</span>
        <span>Relatórios</span>
      </button>
    </div>

    <div class="grid-2">
      <div class="relatorio-card">
        <h4>📊 Faturamento da Semana</h4>
        <div class="chart-bars" id="chartSemana"></div>
      </div>
      <div class="relatorio-card">
        <h4>📅 Agenda de Hoje</h4>
        <div id="timelineHoje"></div>
      </div>
    </div>

    <div class="grid-3">
      <div class="relatorio-card">
        <h4>🔥 Serviços Populares</h4>
        <div id="rankServicos"></div>
      </div>
      <div class="relatorio-card">
        <h4>⭐ Clientes Frequentes</h4>
        <div id="rankClientes"></div>
      </div>
      <div class="relatorio-card">
        <h4>💅 Faturamento por Categoria</h4>
        <div id="fatCategoria"></div>
      </div>
    </div>
  `;

  // Gráfico de barras semanal
  const chartSemana = container.querySelector('#chartSemana');
  const maxValor = Math.max(...stats.faturamentoSemana.map(d => d.valor), 1);
  chartSemana.innerHTML = stats.faturamentoSemana.map(d => {
    const altura = (d.valor / maxValor) * 100;
    return `
      <div class="chart-bar">
        <div class="chart-bar-value">R$ ${d.valor.toFixed(0)}</div>
        <div class="chart-bar-fill" style="height: ${Math.max(altura, 5)}%"></div>
        <div class="chart-bar-label">${d.dia}</div>
      </div>
    `;
  }).join('');

  // Timeline de hoje
  const timelineDiv = container.querySelector('#timelineHoje');
  if (agdsHoje.length === 0) {
    timelineDiv.innerHTML = '<div class="empty-state"><div class="empty-icon">✨</div><p>Nenhum agendamento para hoje.</p></div>';
  } else {
    timelineDiv.innerHTML = '<div class="timeline">' + agdsHoje.map(a => `
      <div class="timeline-item ${a.status}">
        <div class="timeline-time">${a.hora}</div>
        <div class="timeline-content">
          <div class="timeline-client">${a.clienteNome}</div>
          <div class="timeline-service">${a.servicoNome} • <span class="status-badge status-${a.status}">${formatarStatus(a.status)}</span></div>
        </div>
      </div>
    `).join('') + '</div>';
  }

  // Ranking serviços
  const rankDiv = container.querySelector('#rankServicos');
  if (stats.rankingServicos.length === 0) {
    rankDiv.innerHTML = '<div class="empty-state"><div class="empty-icon">💅</div><p>Sem dados ainda.</p></div>';
  } else {
    rankDiv.innerHTML = stats.rankingServicos.map(([nome, qtd], i) => `
      <div class="relatorio-item">
        <span class="label">${i + 1}º ${nome}</span>
        <span class="valor">${qtd}x</span>
      </div>
    `).join('');
  }

  // Ranking clientes
  const rankClientesDiv = container.querySelector('#rankClientes');
  if (stats.rankingClientes.length === 0) {
    rankClientesDiv.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><p>Sem dados ainda.</p></div>';
  } else {
    rankClientesDiv.innerHTML = stats.rankingClientes.map(([nome, qtd], i) => `
      <div class="relatorio-item">
        <span class="label">${i + 1}º ${nome}</span>
        <span class="valor">${qtd} visitas</span>
      </div>
    `).join('');
  }

  // Faturamento por categoria
  const catDiv = container.querySelector('#fatCategoria');
  const categorias = stats.faturamentoPorCategoria;
  catDiv.innerHTML = `
    <div class="relatorio-item">
      <span class="label">Unhas Simples</span>
      <span class="valor">R$ ${categorias.simples.toFixed(2)}</span>
    </div>
    <div class="relatorio-item">
      <span class="label">Alongamentos</span>
      <span class="valor">R$ ${categorias.alongamento.toFixed(2)}</span>
    </div>
    <div class="relatorio-item">
      <span class="label">Extras/Manutenção</span>
      <span class="valor">R$ ${categorias.extra.toFixed(2)}</span>
    </div>
  `;
}

// ==================== CLIENTES ====================
function renderClientes(filtro) {
  const clientes = DB.listarClientes(filtro);
  const container = document.getElementById('page-clientes');
  container.innerHTML = `
    <div class="tabela-container">
      <div class="tabela-header">
        <h3>Clientes Cadastrados (${clientes.length})</h3>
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
              <th>Categoria</th>
              <th>Última Visita</th>
              <th>Total Gasto</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${clientes.length === 0 ? '<tr><td colspan="6" style="text-align:center;color:var(--cinza-claro);padding:30px">Nenhum cliente encontrado.</td></tr>' :
              clientes.map(c => {
                const stats = DB.obterEstatisticasCliente(c.id);
                return `
                  <tr>
                    <td><strong>${c.nome}</strong></td>
                    <td>${c.whatsapp || c.telefone || '-'}</td>
                    <td><span class="cliente-card-categoria categoria-${c.categoria || 'normal'}">${(c.categoria || 'normal').toUpperCase()}</span></td>
                    <td>${stats.ultimaVisita ? formatarDataBR(stats.ultimaVisita.data) : 'Nunca'}</td>
                    <td>R$ ${stats.totalGasto.toFixed(2)}</td>
                    <td>
                      <button class="btn-acao btn-ver" onclick="verDetalhesCliente('${c.id}')">Ver</button>
                      <button class="btn-acao btn-editar" onclick="editarCliente('${c.id}')">Editar</button>
                      <button class="btn-acao btn-excluir" onclick="confirmarExcluirCliente('${c.id}','${c.nome.replace(/'/g, "\\'")}')">Excluir</button>
                    </td>
                  </tr>
                `;
              }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('buscaCliente').addEventListener('input', e => {
    renderClientes(e.target.value);
  });
}

function verDetalhesCliente(id) {
  const cliente = DB.buscarCliente(id);
  if (!cliente) return;

  const stats = DB.obterEstatisticasCliente(id);
  const modal = document.getElementById('modalDetalheCliente');
  document.getElementById('detalheClienteNome').textContent = cliente.nome;

  const content = document.getElementById('detalheClienteContent');
  content.innerHTML = `
    <div class="cliente-card">
      <div class="cliente-card-header">
        <span class="cliente-card-nome">${cliente.nome}</span>
        <span class="cliente-card-categoria categoria-${cliente.categoria || 'normal'}">${(cliente.categoria || 'normal').toUpperCase()}</span>
      </div>
      <div class="cliente-card-info">
        <span>📞 ${cliente.whatsapp || cliente.telefone || 'Sem telefone'}</span>
        <span>🎂 ${cliente.dataNascimento ? formatarDataBR(cliente.dataNascimento) : 'Sem data'}</span>
      </div>
      ${cliente.observacoes ? `<p style="margin-top:8px;font-size:0.85rem;color:var(--cinza-claro)">${cliente.observacoes}</p>` : ''}
    </div>

    <div class="stats-grid" style="margin:16px 0">
      <div class="stat-card">
        <div class="stat-valor">${stats.totalVisitas}</div>
        <div class="stat-label">Total de Visitas</div>
      </div>
      <div class="stat-card">
        <div class="stat-valor">R$ ${stats.totalGasto.toFixed(2)}</div>
        <div class="stat-label">Total Gasto</div>
      </div>
      <div class="stat-card">
        <div class="stat-valor">${stats.servicoFavorito || '-'}</div>
        <div class="stat-label">Serviço Favorito</div>
      </div>
    </div>

    ${stats.proximoAgendamento ? `
      <div class="config-card" style="border-left:4px solid var(--rosa-antigo)">
        <h4 style="margin-bottom:8px">Próximo Agendamento</h4>
        <p><strong>${stats.proximoAgendamento.servicoNome}</strong></p>
        <p>${formatarDataBR(stats.proximoAgendamento.data)} às ${stats.proximoAgendamento.hora}</p>
      </div>
    ` : ''}

    <div class="config-card">
      <h4>Histórico de Atendimentos</h4>
      ${stats.historico.length === 0 ? '<p style="color:var(--cinza-claro)">Nenhum atendimento registrado.</p>' :
        `<table style="width:100%">
          <thead>
            <tr>
              <th>Serviço</th>
              <th>Valor</th>
              <th>Data</th>
            </tr>
          </thead>
          <tbody>
            ${stats.historico.slice(0, 10).map(h => `
              <tr>
                <td>${h.servicoNome}</td>
                <td>R$ ${(h.valor || 0).toFixed(2)}</td>
                <td>${formatarDataBR(h.data)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>`}
    </div>
  `;

  modal.classList.add('ativo');
}

function abrirModalCliente(cliente) {
  idEdicao = cliente ? cliente.id : null;
  const modal = document.getElementById('modalCliente');
  document.getElementById('modalClienteTitle').textContent = cliente ? 'Editar Cliente' : 'Novo Cliente';
  document.getElementById('clienteNome').value = cliente ? cliente.nome : '';
  document.getElementById('clienteTelefone').value = cliente ? (cliente.telefone || '') : '';
  document.getElementById('clienteWhatsApp').value = cliente ? (cliente.whatsapp || '') : '';
  document.getElementById('clienteNascimento').value = cliente ? (cliente.dataNascimento || '') : '';
  document.getElementById('clienteCategoria').value = cliente ? (cliente.categoria || 'normal') : 'normal';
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
    categoria: document.getElementById('clienteCategoria').value,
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
    <div class="grid-2">
      <div class="tabela-container">
        <div class="tabela-header">
          <h3>Calendário</h3>
          <button class="btn-novo" onclick="abrirModalAgendamento()">+ Novo Agendamento</button>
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

      <div class="tabela-container">
        <div class="tabela-header">
          <h3 id="tituloDiaSelecionado">Agendamentos</h3>
          <div class="tabela-filtros">
            <select id="filtroStatusAgd">
              <option value="">Todos</option>
              <option value="agendado">Agendado</option>
              <option value="confirmado">Confirmado</option>
              <option value="em_andamento">Em Andamento</option>
              <option value="concluido">Concluído</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
        </div>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr>
                <th>Hora</th>
                <th>Cliente</th>
                <th>Serviço</th>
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
  renderCalendario();
  renderTabelaAgds();
}

function renderTabelaAgds(filtroData) {
  const statusFiltro = document.getElementById('filtroStatusAgd')?.value || '';
  let agds = DB.listarAgendamentos();

  if (filtroData) agds = agds.filter(a => a.data === filtroData);
  if (statusFiltro) agds = agds.filter(a => a.status === statusFiltro);

  const tbody = document.getElementById('tabelaAgds');
  if (!tbody) return;

  if (agds.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--cinza-claro);padding:24px">Nenhum agendamento encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = agds.map(a => `
    <tr>
      <td><strong>${a.hora}</strong></td>
      <td>${a.clienteNome}</td>
      <td>${a.servicoNome}</td>
      <td><span class="status-badge status-${a.status}">${formatarStatus(a.status)}</span></td>
      <td>
        <button class="btn-acao btn-editar" onclick="editarAgendamento('${a.id}')">Editar</button>
        ${a.status === 'agendado' ? `
          <button class="btn-acao btn-confirmar" onclick="mudarStatus('${a.id}','confirmado')">Confirmar</button>
        ` : ''}
        ${a.status === 'confirmado' ? `
          <button class="btn-acao btn-concluir" onclick="mudarStatus('${a.id}','em_andamento')">Iniciar</button>
        ` : ''}
        ${a.status === 'em_andamento' ? `
          <button class="btn-acao btn-concluir" onclick="mudarStatus('${a.id}','concluido')">Concluir</button>
        ` : ''}
        ${a.status !== 'cancelado' && a.status !== 'concluido' ? `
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
  const hojeStr = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}-${String(hoje.getDate()).padStart(2,'0')}`;

  const agds = DB.listarAgendamentos();
  const agdsPorData = {};
  agds.filter(a => a.status !== 'cancelado').forEach(a => {
    if (!agdsPorData[a.data]) agdsPorData[a.data] = [];
    agdsPorData[a.data].push(a.status);
  });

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
    const ehSelecionado = dataStr === dataSelecionada;
    const statuses = agdsPorData[dataStr] || [];

    let pontosHtml = '';
    if (statuses.length > 0) {
      const unicos = [...new Set(statuses)].slice(0, 3);
      pontosHtml = '<div class="pontos-agendamento">' +
        unicos.map(s => `<div class="ponto ${s}"></div>`).join('') +
        '</div>';
    }

    html += `<div class="dia ${ehHoje ? 'hoje' : ''} ${ehSelecionado ? 'selecionado' : ''}" onclick="selecionarData('${dataStr}')">${d}${pontosHtml}</div>`;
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

function selecionarData(data) {
  dataSelecionada = data;
  const tituloDia = document.getElementById('tituloDiaSelecionado');
  if (tituloDia) tituloDia.textContent = `Agendamentos - ${formatarDataBR(data)}`;
  renderCalendario();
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

  // Preencher datalist de clientes
  const datalist = document.getElementById('listaClientes');
  datalist.innerHTML = '';
  DB.listarClientes().forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.nome;
    datalist.appendChild(opt);
  });

  document.getElementById('agdCliente').value = agendamento ? agendamento.clienteNome : '';
  document.getElementById('agdTelefone').value = agendamento ? (agendamento.telefone || '') : '';
  document.getElementById('agdData').value = agendamento ? agendamento.data : (dataSelecionada || '');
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
    em_andamento: 'Atendimento iniciado!',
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
    observacoes: document.getElementById('agdObs').value.trim()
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

  const categorias = {
    simples: servicos.filter(s => s.categoria === 'simples'),
    alongamento: servicos.filter(s => s.categoria === 'alongamento'),
    extra: servicos.filter(s => s.categoria === 'extra')
  };

  container.innerHTML = `
    <div class="tabela-header" style="background:var(--branco);border-radius:var(--raio);box-shadow:var(--sombra-leve);margin-bottom:20px">
      <h3>Serviços Disponíveis</h3>
      <button class="btn-novo" onclick="abrirModalServico()">+ Novo Serviço</button>
    </div>

    ${Object.entries(categorias).map(([cat, lista]) => `
      <div class="config-card" style="margin-bottom:16px">
        <h3>${cat === 'simples' ? '💅 Unhas Simples' : cat === 'alongamento' ? '✨ Alongamentos' : '🔧 Extras/Manutenção'}</h3>
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Preço</th>
              <th>Duração</th>
              <th>Descrição</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            ${lista.length === 0 ? '<tr><td colspan="5" style="text-align:center;color:var(--cinza-claro)">Nenhum serviço nesta categoria.</td></tr>' :
              lista.map(s => `
                <tr>
                  <td><strong>${s.nome}</strong></td>
                  <td>R$ ${s.preco.toFixed(2)}</td>
                  <td>${s.duracao} min</td>
                  <td>${s.descricao || '-'}</td>
                  <td>
                    <button class="btn-acao btn-editar" onclick="editarServico(${s.id})">Editar</button>
                    <button class="btn-acao btn-excluir" onclick="excluirServico(${s.id},'${s.nome.replace(/'/g, "\\'")}')">Excluir</button>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    `).join('')}
  `;
}

function abrirModalServico(servico) {
  idEdicao = servico ? servico.id : null;
  document.getElementById('modalServicoTitle').textContent = servico ? 'Editar Serviço' : 'Novo Serviço';
  document.getElementById('servNome').value = servico ? servico.nome : '';
  document.getElementById('servPreco').value = servico ? servico.preco : '';
  document.getElementById('servDuracao').value = servico ? servico.duracao : 60;
  document.getElementById('servCategoria').value = servico ? (servico.categoria || 'simples') : 'simples';
  document.getElementById('servDescricao').value = servico ? (servico.descricao || '') : '';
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
    duracao: parseInt(document.getElementById('servDuracao').value) || 60,
    categoria: document.getElementById('servCategoria').value,
    descricao: document.getElementById('servDescricao').value.trim()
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

  const totalPeriodo = historico.reduce((s, h) => s + (h.valor || 0), 0);

  container.innerHTML = `
    <div class="stats-grid" style="margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon rosa">📋</div>
        <div class="stat-valor">${historico.length}</div>
        <div class="stat-label">Total de Atendimentos</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon laranja">💰</div>
        <div class="stat-valor">R$ ${totalPeriodo.toFixed(2)}</div>
        <div class="stat-label">Faturamento Total</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon verde">📊</div>
        <div class="stat-valor">R$ ${historico.length > 0 ? (totalPeriodo / historico.length).toFixed(2) : '0.00'}</div>
        <div class="stat-label">Ticket Médio</div>
      </div>
    </div>

    <div class="tabela-container">
      <div class="tabela-header">
        <h3>Histórico de Atendimentos</h3>
        <div class="tabela-filtros">
          <input type="date" id="histDataInicio" placeholder="Data início">
          <input type="date" id="histDataFim" placeholder="Data fim">
          <input type="text" id="buscaHistorico" placeholder="Buscar cliente...">
          <button class="btn-novo" onclick="filtrarHistorico()">🔍 Filtrar</button>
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

function filtrarHistorico() {
  const dataInicio = document.getElementById('histDataInicio').value;
  const dataFim = document.getElementById('histDataFim').value;

  const historico = DB.listarHistorico({
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined
  });

  const tbody = document.querySelector('#page-historico tbody');
  const totalPeriodo = historico.reduce((s, h) => s + (h.valor || 0), 0);

  // Atualizar stats
  const statCards = document.querySelectorAll('#page-historico .stat-valor');
  if (statCards.length >= 3) {
    statCards[0].textContent = historico.length;
    statCards[1].textContent = `R$ ${totalPeriodo.toFixed(2)}`;
    statCards[2].textContent = `R$ ${historico.length > 0 ? (totalPeriodo / historico.length).toFixed(2) : '0.00'}`;
  }

  if (tbody) {
    tbody.innerHTML = historico.length === 0
      ? '<tr><td colspan="5" style="text-align:center;color:var(--cinza-claro);padding:30px">Nenhum atendimento encontrado.</td></tr>'
      : historico.map(h => `
          <tr>
            <td><strong>${h.clienteNome}</strong></td>
            <td>${h.servicoNome}</td>
            <td>R$ ${(h.valor || 0).toFixed(2)}</td>
            <td>${formatarDataBR(h.data)}</td>
            <td>${h.hora || '-'}</td>
          </tr>
        `).join('');
  }
}

// ==================== RELATORIOS ====================
function renderRelatorios() {
  const stats = DB.obterEstatisticas();
  const container = document.getElementById('page-relatorios');

  container.innerHTML = `
    <div class="relatorio-grid">
      <div class="relatorio-card">
        <h4>📊 Resumo Geral</h4>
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
        <div class="relatorio-item">
          <span class="label">Ticket Médio</span>
          <span class="valor">R$ ${stats.totalAtendimentos > 0 ? (stats.faturamentoMes / stats.totalAtendimentos).toFixed(2) : '0.00'}</span>
        </div>
      </div>

      <div class="relatorio-card">
        <h4>💰 Faturamento</h4>
        <div class="relatorio-item">
          <span class="label">Este Mês</span>
          <span class="valor">R$ ${stats.faturamentoMes.toFixed(2)}</span>
        </div>
        <div class="relatorio-item">
          <span class="label">Mês Anterior</span>
          <span class="valor">R$ ${stats.faturamentoMesAnterior.toFixed(2)}</span>
        </div>
        <div class="relatorio-item">
          <span class="label">Este Ano</span>
          <span class="valor">R$ ${stats.faturamentoAno.toFixed(2)}</span>
        </div>
        <div class="relatorio-item">
          <span class="label">Variação Mensal</span>
          <span class="valor ${stats.variacaoFaturamento >= 0 ? 'stat-tendencia positiva' : 'stat-tendencia negativa'}">
            ${stats.variacaoFaturamento >= 0 ? '↑' : '↓'} ${Math.abs(stats.variacaoFaturamento)}%
          </span>
        </div>
      </div>

      <div class="relatorio-card">
        <h4>🔥 Serviços Mais Realizados</h4>
        ${stats.rankingServicos.length === 0 ? '<div class="empty-state"><p>Sem dados suficientes.</p></div>' :
          stats.rankingServicos.map(([nome, qtd], i) => `
            <div class="relatorio-item">
              <span class="label">${i + 1}º ${nome}</span>
              <span class="valor">${qtd}x realizado</span>
            </div>
          `).join('')}
      </div>

      <div class="relatorio-card">
        <h4>⭐ Clientes Mais Frequentes</h4>
        ${stats.rankingClientes.length === 0 ? '<div class="empty-state"><p>Sem dados suficientes.</p></div>' :
          stats.rankingClientes.map(([nome, qtd], i) => `
            <div class="relatorio-item">
              <span class="label">${i + 1}º ${nome}</span>
              <span class="valor">${qtd} visitas</span>
            </div>
          `).join('')}
      </div>

      <div class="relatorio-card" style="grid-column: span 2">
        <h4>💰 Faturamento por Categoria</h4>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:12px">
          <div style="text-align:center">
            <div style="font-size:2rem;margin-bottom:8px">💅</div>
            <div style="font-size:1.2rem;font-weight:700;color:var(--rosa-escuro)">R$ ${stats.faturamentoPorCategoria.simples.toFixed(2)}</div>
            <div style="font-size:0.85rem;color:var(--cinza-claro)">Unhas Simples</div>
          </div>
          <div style="text-align:center">
            <div style="font-size:2rem;margin-bottom:8px">✨</div>
            <div style="font-size:1.2rem;font-weight:700;color:var(--rosa-escuro)">R$ ${stats.faturamentoPorCategoria.alongamento.toFixed(2)}</div>
            <div style="font-size:0.85rem;color:var(--cinza-claro)">Alongamentos</div>
          </div>
          <div style="text-align:center">
            <div style="font-size:2rem;margin-bottom:8px">🔧</div>
            <div style="font-size:1.2rem;font-weight:700;color:var(--rosa-escuro)">R$ ${stats.faturamentoPorCategoria.extra.toFixed(2)}</div>
            <div style="font-size:0.85rem;color:var(--cinza-claro)">Extras/Manutenção</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ==================== CONFIG ====================
function renderConfig() {
  const config = DB.obterConfig();
  const container = document.getElementById('page-config');

  container.innerHTML = `
    <div class="config-card">
      <h3>📋 Dados do Negócio</h3>
      <div class="config-row">
        <div class="config-item">
          <label>Nome do Negócio</label>
          <input type="text" id="configNome" value="${config.nomeNegocio || ''}">
        </div>
        <div class="config-item">
          <label>Telefone</label>
          <input type="tel" id="configTelefone" value="${config.telefone || ''}">
        </div>
      </div>
      <div class="config-item">
        <label>Número WhatsApp (com código do país)</label>
        <input type="text" id="configWhatsApp" value="${config.whatsapp || ''}" placeholder="5599984235926">
      </div>
      <div class="config-item">
        <label>Endereço</label>
        <input type="text" id="configEndereco" value="${config.endereco || ''}">
      </div>
    </div>

    <div class="config-card">
      <h3>🕐 Horário de Funcionamento</h3>
      <div class="config-item">
        <label>Horário</label>
        <input type="text" id="configHorario" value="${config.horarioFuncionamento || ''}" placeholder="Seg - Sáb: 9h às 19h">
      </div>
      <div class="config-item">
        <label>Observações</label>
        <textarea id="configObs" rows="2">${config.observacoes || ''}</textarea>
      </div>
    </div>

    <button class="btn-config-salvar" onclick="salvarConfig()">💾 Salvar Configurações</button>
  `;
}

function salvarConfig() {
  const config = {
    nomeNegocio: document.getElementById('configNome').value.trim(),
    telefone: document.getElementById('configTelefone').value.trim(),
    whatsapp: document.getElementById('configWhatsApp').value.trim(),
    endereco: document.getElementById('configEndereco').value.trim(),
    horarioFuncionamento: document.getElementById('configHorario').value.trim(),
    observacoes: document.getElementById('configObs').value.trim()
  };
  DB.salvarConfig(config);
  toast('Configurações salvas!', 'sucesso');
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

function formatarStatus(status) {
  const statusMap = {
    agendado: 'Agendado',
    confirmado: 'Confirmado',
    em_andamento: 'Em Andamento',
    concluido: 'Concluído',
    cancelado: 'Cancelado'
  };
  return statusMap[status] || status;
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

// ==================== LOGIN ====================
const SENHA_ADMIN = 'simone2026';

function verificarSenha() {
  const input = document.getElementById('senhaAdmin');
  const erro = document.getElementById('loginErro');
  if (input.value === SENHA_ADMIN) {
    localStorage.setItem('admin_autenticado', 'true');
    document.getElementById('loginOverlay').classList.add('oculto');
    input.value = '';
    erro.classList.remove('visivel');
  } else {
    erro.classList.add('visivel');
    input.value = '';
    input.focus();
  }
}

function sairAdmin() {
  localStorage.removeItem('admin_autenticado');
  document.getElementById('loginOverlay').classList.remove('oculto');
  document.getElementById('senhaAdmin').focus();
}
