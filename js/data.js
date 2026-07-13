const DB = {
  _chave: 'manicure_simone_rocha',

  _padrao() {
    return {
      clientes: [],
      agendamentos: [],
      servicos: [
        { id: 1, nome: 'Mão', preco: 30, duracao: 60, categoria: 'simples', descricao: 'Esmaltação simples nas mãos' },
        { id: 2, nome: 'Pé', preco: 30, duracao: 60, categoria: 'simples', descricao: 'Esmaltação simples nos pés' },
        { id: 3, nome: 'Mão e Pé Decorado', preco: 55, duracao: 90, categoria: 'simples', descricao: 'Esmaltação decorada mãos e pés' },
        { id: 4, nome: 'Spa nos Pés', preco: 90, duracao: 90, categoria: 'simples', descricao: 'Tratamento completo para os pés' },
        { id: 5, nome: 'Fibra', preco: 150, duracao: 120, categoria: 'alongamento', descricao: 'Alongamento em fibra de vidro' },
        { id: 6, nome: 'Molde F1', preco: 140, duracao: 120, categoria: 'alongamento', descricao: 'Alongamento com molde F1' },
        { id: 7, nome: 'Gel na Tips', preco: 140, duracao: 120, categoria: 'alongamento', descricao: 'Alongamento com gel e tips' },
        { id: 8, nome: 'Softgel', preco: 100, duracao: 100, categoria: 'alongamento', descricao: 'Alongamento em softgel' },
        { id: 9, nome: 'Manutenção Gel e Fibra', preco: 120, duracao: 90, categoria: 'extra', descricao: 'Manutenção de gel e fibra' },
        { id: 10, nome: 'Manutenção Softgel', preco: 100, duracao: 80, categoria: 'extra', descricao: 'Manutenção de softgel' },
        { id: 11, nome: 'Blindagem Unhas Naturais', preco: 70, duracao: 60, categoria: 'extra', descricao: 'Blindagem para unhas naturais' },
        { id: 12, nome: 'Banho de Gel Natural', preco: 100, duracao: 70, categoria: 'extra', descricao: 'Banho de gel nas unhas naturais' },
        { id: 13, nome: 'Remoção de Unha', preco: 30, duracao: 30, categoria: 'extra', descricao: 'Remoção de unhas artificiais' }
      ],
      historico: [],
      config: {
        nomeNegocio: 'Simone Rocha - Nail Designer',
        telefone: '(99) 98423-5926',
        whatsapp: '5599984235926',
        endereco: 'Rua Travessa Entroncamento, N:08 - Nova Trizidelha - Balsas/MA',
        horarioFuncionamento: 'Seg - Sáb: 9h às 19h',
        observacoes: 'Atendimento com hora marcada'
      },
      proximoIdCliente: 1,
      proximoIdAgendamento: 1
    };
  },

  _carregar() {
    const raw = localStorage.getItem(this._chave);
    if (!raw) {
      const padrao = this._padrao();
      this._salvar(padrao);
      return padrao;
    }
    try {
      const dados = JSON.parse(raw);
      if (!dados.config) dados.config = this._padrao().config;
      return dados;
    } catch {
      return this._padrao();
    }
  },

  _salvar(dados) {
    localStorage.setItem(this._chave, JSON.stringify(dados));
  },

  _gerarId(prefixo) {
    return prefixo + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
  },

  // CONFIG
  obterConfig() {
    return this._carregar().config || this._padrao().config;
  },

  salvarConfig(config) {
    const dados = this._carregar();
    dados.config = { ...dados.config, ...config };
    this._salvar(dados);
  },

  // CLIENTES
  listarClientes(filtro) {
    const dados = this._carregar();
    let lista = dados.clientes;
    if (filtro) {
      const f = filtro.toLowerCase();
      lista = lista.filter(c =>
        c.nome.toLowerCase().includes(f) ||
        (c.telefone && c.telefone.includes(f)) ||
        (c.whatsapp && c.whatsapp.includes(f))
      );
    }
    return lista.sort((a, b) => a.nome.localeCompare(b.nome));
  },

  buscarCliente(id) {
    const dados = this._carregar();
    return dados.clientes.find(c => c.id === id) || null;
  },

  salvarCliente(cliente) {
    const dados = this._carregar();
    if (cliente.id) {
      const idx = dados.clientes.findIndex(c => c.id === cliente.id);
      if (idx >= 0) dados.clientes[idx] = { ...dados.clientes[idx], ...cliente };
    } else {
      cliente.id = this._gerarId('cli');
      cliente.dataCadastro = new Date().toISOString();
      cliente.categoria = cliente.categoria || 'normal';
      dados.clientes.push(cliente);
    }
    this._salvar(dados);
    return cliente;
  },

  excluirCliente(id) {
    const dados = this._carregar();
    dados.clientes = dados.clientes.filter(c => c.id !== id);
    dados.agendamentos = dados.agendamentos.filter(a => a.clienteId !== id);
    this._salvar(dados);
  },

  obterEstatisticasCliente(clienteId) {
    const dados = this._carregar();
    const historico = dados.historico.filter(h => h.clienteId === clienteId);
    const agendamentos = dados.agendamentos.filter(a => a.clienteId === clienteId);

    const totalGasto = historico.reduce((soma, h) => soma + (h.valor || 0), 0);
    const totalVisitas = historico.length;
    const ultimaVisita = historico.length > 0
      ? historico.sort((a, b) => (b.data || '').localeCompare(a.data || ''))[0]
      : null;

    const servicosRealizados = {};
    historico.forEach(h => {
      const nome = h.servicoNome || 'Desconhecido';
      servicosRealizados[nome] = (servicosRealizados[nome] || 0) + 1;
    });

    const servicoFavorito = Object.entries(servicosRealizados)
      .sort((a, b) => b[1] - a[1])[0];

    return {
      totalGasto,
      totalVisitas,
      ultimaVisita,
      proximoAgendamento: agendamentos.find(a => a.data >= new Date().toISOString().split('T')[0] && a.status !== 'cancelado'),
      servicoFavorito: servicoFavorito ? servicoFavorito[0] : null,
      historico
    };
  },

  // AGENDAMENTOS
  listarAgendamentos(filtro) {
    const dados = this._carregar();
    let lista = dados.agendamentos;
    if (filtro && filtro.data) {
      lista = lista.filter(a => a.data === filtro.data);
    }
    if (filtro && filtro.status) {
      lista = lista.filter(a => a.status === filtro.status);
    }
    if (filtro && filtro.clienteId) {
      lista = lista.filter(a => a.clienteId === filtro.clienteId);
    }
    return lista.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  },

  buscarAgendamento(id) {
    const dados = this._carregar();
    return dados.agendamentos.find(a => a.id === id) || null;
  },

  salvarAgendamento(agendamento) {
    const dados = this._carregar();
    const cliente = dados.clientes.find(c => c.nome.toLowerCase() === agendamento.clienteNome.toLowerCase());

    if (agendamento.id) {
      const idx = dados.agendamentos.findIndex(a => a.id === agendamento.id);
      if (idx >= 0) dados.agendamentos[idx] = { ...dados.agendamentos[idx], ...agendamento };
    } else {
      agendamento.id = this._gerarId('agd');
      agendamento.clienteId = cliente ? cliente.id : null;
      agendamento.telefone = agendamento.telefone || (cliente ? cliente.telefone : '');
      agendamento.criadoEm = new Date().toISOString();
      agendamento.status = 'agendado';
      dados.agendamentos.push(agendamento);
    }
    this._salvar(dados);
    return agendamento;
  },

  excluirAgendamento(id) {
    const dados = this._carregar();
    dados.agendamentos = dados.agendamentos.filter(a => a.id !== id);
    this._salvar(dados);
  },

  alterarStatus(id, novoStatus) {
    const dados = this._carregar();
    const agd = dados.agendamentos.find(a => a.id === id);
    if (agd) {
      agd.status = novoStatus;
      agd.alteradoEm = new Date().toISOString();
      if (novoStatus === 'concluido') {
        const servico = dados.servicos.find(s => s.id === agd.servicoId);
        dados.historico.push({
          id: this._gerarId('hist'),
          clienteId: agd.clienteId,
          clienteNome: agd.clienteNome,
          servicoNome: servico ? servico.nome : agd.servicoNome,
          valor: servico ? servico.preco : 0,
          data: agd.data,
          hora: agd.hora,
          concluidoEm: new Date().toISOString()
        });
      }
      this._salvar(dados);
    }
    return agd;
  },

  // SERVICOS
  listarServicos(filtroCategoria) {
    const dados = this._carregar();
    let lista = dados.servicos;
    if (filtroCategoria) {
      lista = lista.filter(s => s.categoria === filtroCategoria);
    }
    return lista;
  },

  salvarServico(servico) {
    const dados = this._carregar();
    if (servico.id && servico.id !== 0) {
      const idx = dados.servicos.findIndex(s => s.id === servico.id);
      if (idx >= 0) dados.servicos[idx] = { ...dados.servicos[idx], ...servico };
    } else {
      servico.id = Date.now();
      dados.servicos.push(servico);
    }
    this._salvar(dados);
    return servico;
  },

  excluirServico(id) {
    const dados = this._carregar();
    dados.servicos = dados.servicos.filter(s => s.id !== id);
    this._salvar(dados);
  },

  // HISTORICO
  listarHistorico(filtro) {
    const dados = this._carregar();
    let lista = dados.historico;
    if (filtro && filtro.clienteId) {
      lista = lista.filter(h => h.clienteId === filtro.clienteId);
    }
    if (filtro && filtro.dataInicio) {
      lista = lista.filter(h => h.data >= filtro.dataInicio);
    }
    if (filtro && filtro.dataFim) {
      lista = lista.filter(h => h.data <= filtro.dataFim);
    }
    return lista.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  },

  // ESTATISTICAS
  obterEstatisticas() {
    const dados = this._carregar();
    const hoje = new Date().toISOString().split('T')[0];
    const mesAtual = hoje.substring(0, 7);
    const anoAtual = hoje.substring(0, 4);

    const agendamentosHoje = dados.agendamentos.filter(a => a.data === hoje && a.status !== 'cancelado');
    const agendamentosProximos = dados.agendamentos.filter(a => a.data >= hoje && a.status !== 'cancelado');

    const faturamentoMes = dados.historico
      .filter(h => h.data && h.data.startsWith(mesAtual))
      .reduce((soma, h) => soma + (h.valor || 0), 0);

    const faturamentoAno = dados.historico
      .filter(h => h.data && h.data.startsWith(anoAtual))
      .reduce((soma, h) => soma + (h.valor || 0), 0);

    const mesAnterior = this._obterMesAnterior(mesAtual);
    const faturamentoMesAnterior = dados.historico
      .filter(h => h.data && h.data.startsWith(mesAnterior))
      .reduce((soma, h) => soma + (h.valor || 0), 0);

    const servicosRealizados = {};
    dados.historico.forEach(h => {
      const nome = h.servicoNome || 'Desconhecido';
      servicosRealizados[nome] = (servicosRealizados[nome] || 0) + 1;
    });

    const rankingServicos = Object.entries(servicosRealizados)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const clientesFrequentes = {};
    dados.historico.forEach(h => {
      if (h.clienteNome) {
        clientesFrequentes[h.clienteNome] = (clientesFrequentes[h.clienteNome] || 0) + 1;
      }
    });

    const rankingClientes = Object.entries(clientesFrequentes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const faturamentoPorCategoria = { simples: 0, alongamento: 0, extra: 0 };
    dados.historico.forEach(h => {
      const servico = dados.servicos.find(s => s.nome === h.servicoNome);
      if (servico && faturamentoPorCategoria[servico.categoria] !== undefined) {
        faturamentoPorCategoria[servico.categoria] += h.valor || 0;
      }
    });

    const faturamentoSemana = this._obterFaturamentoSemana(dados.historico);

    return {
      totalClientes: dados.clientes.length,
      agendamentosHoje: agendamentosHoje.length,
      proximosAgendamentos: agendamentosProximos.length,
      faturamentoMes,
      faturamentoAno,
      faturamentoMesAnterior,
      variacaoFaturamento: faturamentoMesAnterior > 0
        ? ((faturamentoMes - faturamentoMesAnterior) / faturamentoMesAnterior * 100).toFixed(1)
        : 0,
      totalAtendimentos: dados.historico.length,
      rankingServicos,
      rankingClientes,
      faturamentoPorCategoria,
      faturamentoSemana,
      agendamentosMes: dados.agendamentos.filter(a => a.data && a.data.startsWith(mesAtual)).length
    };
  },

  _obterMesAnterior(mesAtual) {
    const [ano, mes] = mesAtual.split('-').map(Number);
    const mesAnterior = mes === 1 ? 12 : mes - 1;
    const anoAnterior = mes === 1 ? ano - 1 : ano;
    return `${anoAnterior}-${String(mesAnterior).padStart(2, '0')}`;
  },

  _obterFaturamentoSemana(historico) {
    const dias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const agora = new Date();
    const inicioSemana = new Date(agora);
    inicioSemana.setDate(agora.getDate() - agora.getDay());

    const faturamento = [0, 0, 0, 0, 0, 0, 0];

    historico.forEach(h => {
      if (h.data) {
        const data = new Date(h.data + 'T12:00:00');
        if (data >= inicioSemana && data <= agora) {
          faturamento[data.getDay()] += h.valor || 0;
        }
      }
    });

    return dias.map((dia, i) => ({
      dia,
      valor: faturamento[i]
    }));
  },

  obterAgendamentosPorData(data) {
    return this.listarAgendamentos({ data });
  },

  obterHorariosOcupados(data) {
    const agds = this.obterAgendamentosPorData(data);
    return agds
      .filter(a => a.status !== 'cancelado')
      .map(a => ({
        hora: a.hora,
        cliente: a.clienteNome,
        servico: a.servicoNome,
        status: a.status
      }));
  },

  // BACKUP
  exportarDados() {
    const dados = this._carregar();
    const json = JSON.stringify(dados, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_manicure_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  importarDados(jsonString) {
    try {
      const dados = JSON.parse(jsonString);
      if (!dados.servicos || !dados.clientes) throw new Error('Formato inválido');
      if (!dados.config) dados.config = this._padrao().config;
      this._salvar(dados);
      return true;
    } catch {
      return false;
    }
  }
};
