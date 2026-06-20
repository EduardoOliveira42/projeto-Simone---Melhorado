const DB = {
  _chave: 'manicure_simone_rocha',

  _padrao() {
    return {
      clientes: [],
      agendamentos: [],
      servicos: [
        { id: 1, nome: 'Manicure', preco: 45, duracao: 60 },
        { id: 2, nome: 'Pedicure', preco: 55, duracao: 75 },
        { id: 3, nome: 'Esmaltação em Gel', preco: 65, duracao: 90 },
        { id: 4, nome: 'Alongamento', preco: 120, duracao: 120 },
        { id: 5, nome: 'Spa dos Pés', preco: 80, duracao: 90 },
        { id: 6, nome: 'Outros', preco: 0, duracao: 60 }
      ],
      historico: [],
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
    try { return JSON.parse(raw); }
    catch { return this._padrao(); }
  },

  _salvar(dados) {
    localStorage.setItem(this._chave, JSON.stringify(dados));
  },

  _gerarId(prefixo) {
    return prefixo + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
  },

  // CLIENTES
  listarClientes(filtro) {
    const dados = this._carregar();
    let lista = dados.clientes;
    if (filtro) {
      const f = filtro.toLowerCase();
      lista = lista.filter(c =>
        c.nome.toLowerCase().includes(f) ||
        c.telefone.includes(f) ||
        (c.whatsapp && c.whatsapp.includes(f))
      );
    }
    return lista;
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
    return lista.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  },

  buscarAgendamento(id) {
    const dados = this._carregar();
    return dados.agendamentos.find(a => a.id === id) || null;
  },

  salvarAgendamento(agendamento) {
    const dados = this._carregar();
    if (agendamento.id) {
      const idx = dados.agendamentos.findIndex(a => a.id === agendamento.id);
      if (idx >= 0) dados.agendamentos[idx] = { ...dados.agendamentos[idx], ...agendamento };
    } else {
      agendamento.id = this._gerarId('agd');
      agendamento.criadoEm = new Date().toISOString();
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
  listarServicos() {
    return this._carregar().servicos;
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
    return lista.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  },

  // ESTATISTICAS
  obterEstatisticas() {
    const dados = this._carregar();
    const hoje = new Date().toISOString().split('T')[0];
    const mesAtual = hoje.substring(0, 7);

    const agendamentosHoje = dados.agendamentos.filter(a => a.data === hoje);
    const agendamentosProximos = dados.agendamentos.filter(a => a.data >= hoje && a.status !== 'cancelado');

    const faturamentoMes = dados.historico
      .filter(h => h.data && h.data.startsWith(mesAtual))
      .reduce((soma, h) => soma + (h.valor || 0), 0);

    const faturamentoAno = dados.historico
      .filter(h => h.data && h.data.startsWith(hoje.substring(0, 4)))
      .reduce((soma, h) => soma + (h.valor || 0), 0);

    const servicosRealizados = {};
    dados.historico.forEach(h => {
      const nome = h.servicoNome || 'Desconhecido';
      servicosRealizados[nome] = (servicosRealizados[nome] || 0) + 1;
    });

    const rankingServicos = Object.entries(servicosRealizados)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      totalClientes: dados.clientes.length,
      agendamentosHoje: agendamentosHoje.length,
      proximosAgendamentos: agendamentosProximos.length,
      faturamentoMes,
      faturamentoAno,
      totalAtendimentos: dados.historico.length,
      rankingServicos,
      agendamentosMes: dados.agendamentos.filter(a => a.data && a.data.startsWith(mesAtual)).length
    };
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
      this._salvar(dados);
      return true;
    } catch {
      return false;
    }
  }
};
