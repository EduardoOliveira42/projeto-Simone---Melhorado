document.addEventListener('DOMContentLoaded', () => {
  // Dark mode toggle
  const themeToggle = document.getElementById('themeToggle');
  const body = document.body;

  // Check for saved theme preference or default to light mode
  const savedTheme = localStorage.getItem('theme') || 'light';
  if (savedTheme === 'dark') {
    body.classList.add('dark-mode');
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      body.classList.toggle('dark-mode');
      const isDark = body.classList.contains('dark-mode');
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });
  }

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

  // Voltar ao topo
  const voltarTopo = document.getElementById('voltarTopo');
  if (voltarTopo) {
    window.addEventListener('scroll', () => {
      voltarTopo.classList.toggle('visivel', window.scrollY > 400);
    });
    voltarTopo.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Mobile menu toggle with hamburger animation
  const headerToggle = document.getElementById('headerToggle');
  const headerLinks = document.getElementById('headerLinks');
  if (headerToggle && headerLinks) {
    headerToggle.addEventListener('click', () => {
      headerLinks.classList.toggle('aberta');
      headerToggle.classList.toggle('active');
    });
    headerLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        headerLinks.classList.remove('aberta');
        headerToggle.classList.remove('active');
      });
    });
    // Fechar menu ao clicar no botão Agendar do nav
    const btnAgendarNav = document.getElementById('btnAgendarNav');
    if (btnAgendarNav) {
      btnAgendarNav.addEventListener('click', () => {
        headerLinks.classList.remove('aberta');
        headerToggle.classList.remove('active');
      });
    }
  }

  // Modal agendamento
  const modal = document.getElementById('modalAgendar');
  const btnAgendar = document.getElementById('btnAgendar');
  const btnAgendarNav = document.getElementById('btnAgendarNav');
  const btnFechar = document.getElementById('btnFecharModal');
  const formAgendar = document.getElementById('formAgendar');
  const formSucesso = document.getElementById('formSucesso');

  [btnAgendar, btnAgendarNav].forEach(btn => {
    if (btn) {
      btn.addEventListener('click', e => {
        e.preventDefault();
        modal.classList.add('ativo');
        formAgendar.style.display = 'block';
        formSucesso.classList.remove('ativo');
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

  // Formulario de agendamento com mensagem de sucesso
  if (formAgendar) {
    formAgendar.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(formAgendar);
      const servicos = DB.listarServicos();
      const servico = servicos.find(s => s.id == fd.get('servicoId'));

      // Verificar conflito de horário
      const horariosOcupados = DB.obterHorariosOcupados(fd.get('data'));
      const horaSelecionada = fd.get('hora');
      const conflito = horariosOcupados.find(h => h.hora === horaSelecionada);
      if (conflito) {
        showToast('Este horário já está ocupado. Escolha outro horário.', 'aviso');
        return;
      }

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
      formAgendar.style.display = 'none';
      formSucesso.classList.add('ativo');
    });
  }

  // Data mínima = hoje
  const inputData = document.querySelector('input[name="data"]');
  if (inputData) {
    inputData.min = new Date().toISOString().split('T')[0];
  }

  // Lightbox - tecla ESC fecha, setas navegam
  document.addEventListener('keydown', e => {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox || !lightbox.classList.contains('ativo')) return;

    if (e.key === 'Escape') fecharLightbox();
    if (e.key === 'ArrowLeft') navegarLightbox(-1);
    if (e.key === 'ArrowRight') navegarLightbox(1);
  });

  // Lightbox - clicar fora da imagem fecha
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) fecharLightbox();
    });
  }

  // Galeria - tecla ENTER abre lightbox
  document.querySelectorAll('.galeria-item').forEach(item => {
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter') abrirLightbox(item);
    });
  });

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

// Lightbox functions
let imagensGaleria = [];
let indiceAtual = 0;

function abrirLightbox(elemento) {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxServico = document.getElementById('lightboxServico');

  // Coletar todas as imagens da galeria com seus serviços
  imagensGaleria = [];
  document.querySelectorAll('.galeria-categoria').forEach(cat => {
    const titulo = cat.querySelector('.galeria-categoria-titulo').textContent;
    cat.querySelectorAll('.galeria-item').forEach(item => {
      const img = item.querySelector('.galeria-foto');
      if (img) {
        imagensGaleria.push({ src: img.src, alt: img.alt, servico: titulo });
      }
    });
  });

  // Encontrar índice da imagem clicada
  const imgClicada = elemento.querySelector('.galeria-foto');
  indiceAtual = imagensGaleria.findIndex(i => i.src === imgClicada.src);

  atualizarLightbox();
  lightbox.classList.add('ativo');
  document.body.style.overflow = 'hidden';
}

function atualizarLightbox() {
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxServico = document.getElementById('lightboxServico');
  const dados = imagensGaleria[indiceAtual];
  lightboxImg.src = dados.src;
  lightboxImg.alt = dados.alt;
  lightboxServico.textContent = dados.servico;
}

function navegarLightbox(direcao) {
  indiceAtual += direcao;
  if (indiceAtual < 0) indiceAtual = imagensGaleria.length - 1;
  if (indiceAtual >= imagensGaleria.length) indiceAtual = 0;
  atualizarLightbox();
}

function fecharLightbox() {
  const lightbox = document.getElementById('lightbox');
  lightbox.classList.remove('ativo');
  document.body.style.overflow = '';
}

function fecharModalSucesso() {
  const modal = document.getElementById('modalAgendar');
  modal.classList.remove('ativo');
}
