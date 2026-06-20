# Manicure Simone Rocha

Sistema web profissional para gerenciamento de manicure.

## Estrutura

```
manicure-simone-rocha/
├── index.html          # Página inicial (landing page)
├── admin.html          # Painel administrativo
├── css/
│   ├── variables.css   # Variáveis CSS (cores, fontes, etc.)
│   ├── landing.css     # Estilos da página inicial
│   └── admin.css       # Estilos do painel administrativo
├── js/
│   ├── data.js         # Camada de dados (localStorage)
│   ├── landing.js      # Lógica da página inicial
│   └── admin.js        # Lógica do painel administrativo
└── assets/             # Imagens e recursos (futuro)
```

## Como Usar

1. Abra `index.html` no navegador para acessar a página inicial
2. Clique em "Agendar Horário" para criar agendamentos
3. Acesse `admin.html` para o painel administrativo

### Não requer instalação

Este é um projeto HTML/CSS/JS puro. Basta abrir os arquivos no navegador.

## Funcionalidades

### Página Inicial
- Logo e identidade visual da marca
- Seção de serviços com preços
- Depoimentos de clientes
- Informações de contato
- Modal de agendamento

### Painel Administrativo
- **Dashboard**: Cards estatísticos, próximos agendamentos, ranking de serviços
- **Cadastro de Clientes**: CRUD completo com busca
- **Agendamentos**: Calendário visual, CRUD, mudança de status
- **Serviços**: Cadastro, edição e exclusão
- **Histórico**: Lista de todos os atendimentos realizados
- **Relatórios**: Faturamento mensal/anual, serviços mais realizados
- **Backup**: Exportar e importar dados em JSON

## Paleta de Cores

| Cor | Código |
|-----|--------|
| Rosa Antigo | `#D8A0A7` |
| Rosa Claro | `#F4D9DD` |
| Branco | `#FFFFFF` |
| Nude Suave | `#F8F3F1` |
| Cinza Elegante | `#6B6B6B` |

## Tecnologias

- HTML5
- CSS3 (Custom Properties, Grid, Flexbox)
- JavaScript Vanilla
- localStorage para persistência de dados

## Responsividade

O site é totalmente responsivo e funciona em:
- Desktop
- Tablet
- Celular
