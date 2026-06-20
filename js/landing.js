document.addEventListener('DOMContentLoaded', () => {
  // Smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const alvo = document.querySelector(link.getAttribute('href'));
      if (alvo) alvo.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Scroll reveal
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visivel');
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));

  // Header scroll effect
  const header = document.getElementById('header');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 50);
    });
  }

  // Mobile menu toggle
  const headerToggle = document.getElementById('headerToggle');
  const headerLinks = document.getElementById('headerLinks');
  if (headerToggle && headerLinks) {
    headerToggle.addEventListener('click', () => {
      headerLinks.classList.toggle('aberta');
    });
    headerLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => headerLinks.classList.remove('aberta'));
    });
  }

  // Modal agendamento
  const modal = document.getElementById('modalAgendar');
  const btnAgendar = document.getElementById('btnAgendar');
  const btnAgendarNav = document.getElementById('btnAgendarNav');
  const btnFechar = document.getElementById('btnFecharModal');

  [btnAgendar, btnAgendarNav].forEach(btn => {
    if (btn) {
      btn.addEventListener('click', e => {
        e.preventDefault();
        modal.classList.add('ativo');
      });
    }
  });

  if (btnFechar) {
    btnFechar.addEventListener('click', () => modal.classList.remove('ativo'));
  }

  if (modal) {
    modal.addEventListener('click', e => {
      if (e.target === modal) modal.classList.remove('ativo');
    });
  }

  // Preencher select de servicos
  const selectServico = document.getElementById('selectServico');
  if (selectServico) {
    const servicos = DB.listarServicos();
    servicos.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.nome} - R$ ${s.preco}`;
      selectServico.appendChild(opt);
    });
  }

  // Formulario de agendamento
  const formAgendar = document.getElementById('formAgendar');
  if (formAgendar) {
    formAgendar.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(formAgendar);
      const servicos = DB.listarServicos();
      const servico = servicos.find(s => s.id == fd.get('servicoId'));

      DB.salvarAgendamento({
        clienteNome: fd.get('clienteNome'),
        telefone: fd.get('telefone'),
        servicoId: parseInt(fd.get('servicoId')),
        servicoNome: servico ? servico.nome : '',
        data: fd.get('data'),
        hora: fd.get('hora'),
        status: 'agendado',
        observacoes: fd.get('observacoes') || ''
      });

      formAgendar.reset();
      modal.classList.remove('ativo');
      showToast('Agendamento realizado com sucesso!', 'sucesso');
    });
  }

  // Data mínima = hoje
  const inputData = document.querySelector('input[name="data"]');
  if (inputData) {
    inputData.min = new Date().toISOString().split('T')[0];
  }

  function showToast(msg, tipo) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${tipo || 'info'}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
});
