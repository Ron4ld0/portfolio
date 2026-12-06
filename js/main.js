/* ==========================================================================
   CONFIGURAÇÕES GERAIS DO PORTFÓLIO
   ========================================================================== */
// Domínio canônico para SEO e compartilhamento. Substitua quando registrar o domínio oficial:
const SITE_DOMAIN = "https://ronaldo.dev"; // [COLOQUE AQUI O DOMÍNIO]

// Visibilidade do botão "Baixar Currículo" na seção de Contato.
// Mantenha false até adicionar o PDF oficial em: assets/curriculo-ronaldo-melo.pdf
const SHOW_CV_BUTTON = false;

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initMobileMenu();
  initScrollSpy();
  initProjectFilters();
  initProjectActionButtons();
  initCvButton();
  initProjectModals();
  initCopyEmail();
  initScrollReveal();
  initFooterYear();
  initStarField();
  initLazyVideos();
  initDataRotator();
});

/* ==========================================================================
   SEÇÃO INTEGRAÇÕES & DADOS
   O badge central alterna entre as tecnologias usadas nas integrações.
   ========================================================================== */
const DATA_FLOWS = [
  'APIs REST',
  'SOAP',
  'SQL',
  'Webhooks',
  'FastAPI',
  'Spring Boot',
  'OAuth2 / OIDC',
  'GraphQL',
  'n8n',
  'SCPI / TCP'
];

function initDataRotator() {
  const el = document.querySelector('[data-rotator]');
  if (!el || prefersReducedMotion()) return;

  let index = 0;
  setInterval(() => {
    if (document.hidden) return;
    el.classList.add('is-swapping');
    setTimeout(() => {
      index = (index + 1) % DATA_FLOWS.length;
      el.textContent = DATA_FLOWS[index];
      el.classList.remove('is-swapping');
    }, 350);
  }, 2800);
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==========================================================================
   FUNDO ESPACIAL — CAMPO DE ESTRELAS
   Versão em canvas 2D (sem Three.js) do fundo do tema space-portfolio:
   pontos distribuídos numa esfera de raio 1.2, girando lentamente e
   projetados em perspectiva a partir de uma câmera em z = 1 (FOV 75°).
   ========================================================================== */
function initStarField() {
  const canvas = document.getElementById('star-canvas');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const RADIUS = 1.2;
  const CAMERA_Z = 1;
  const FOCAL = 1 / Math.tan((75 * Math.PI / 180) / 2);
  const STAR_SIZE = 0.002; // tamanho do ponto em unidades do mundo
  const count = window.innerWidth < 768 ? 900 : 1700;

  // Distribuição uniforme dentro da esfera
  const stars = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = RADIUS * Math.cbrt(Math.random());
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    stars[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    stars[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    stars[i * 3 + 2] = r * Math.cos(phi);
  }

  let width = 0;
  let height = 0;
  let rotX = 0;
  let rotY = 0;
  let lastTime = 0;
  const tilt = Math.PI / 4; // rotação do grupo no eixo Z

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Área visível real (sem a barra de rolagem), igual ao tamanho CSS do canvas
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    // Escala pelo tamanho efetivo do buffer, evitando sobra de pixel pelo arredondamento
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  };

  const draw = () => {
    // Limpa o buffer inteiro em pixels do dispositivo; limpar em pixels CSS deixava
    // a última linha/coluna sem limpar em escalas como 125%, e as estrelas que
    // passavam pela borda deixavam um rastro pontilhado à direita e embaixo.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    const half = height / 2;
    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const cz = Math.cos(tilt), sz = Math.sin(tilt);

    for (let i = 0; i < count; i++) {
      let x = stars[i * 3];
      let y = stars[i * 3 + 1];
      let z = stars[i * 3 + 2];

      // Rotação X
      let y1 = y * cx - z * sx;
      let z1 = y * sx + z * cx;
      // Rotação Y
      let x2 = x * cy + z1 * sy;
      let z2 = -x * sy + z1 * cy;
      // Inclinação do grupo (Z)
      const x3 = x2 * cz - y1 * sz;
      const y3 = x2 * sz + y1 * cz;

      const depth = CAMERA_Z - z2;
      if (depth < 0.1) continue;

      const scale = (FOCAL * half) / depth;
      const px = width / 2 + x3 * scale;
      const py = half - y3 * scale;
      if (px < 0 || px > width || py < 0 || py > height) continue;

      const size = Math.min(Math.max(STAR_SIZE * scale, 0.6), 2.6);
      ctx.globalAlpha = Math.min(1, 0.35 + 0.4 / depth);
      ctx.fillRect(px, py, size, size);
    }
    ctx.globalAlpha = 1;
  };

  const tick = (time) => {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
    lastTime = time;
    rotX -= delta / 10;
    rotY -= delta / 15;
    draw();
    requestAnimationFrame(tick);
  };

  resize();
  window.addEventListener('resize', () => {
    resize();
    draw();
  }, { passive: true });

  if (prefersReducedMotion()) {
    draw(); // fundo estático para quem prefere menos movimento
  } else {
    requestAnimationFrame(tick);
  }
}

/* ==========================================================================
   VÍDEOS DE FUNDO (buraco negro, stack, segurança)
   Só carregam quando estão perto da área visível, e nunca para quem
   prefere movimento reduzido — mantém o carregamento inicial leve.
   ========================================================================== */
function initLazyVideos() {
  const videos = document.querySelectorAll('video[data-lazy-video]');
  if (!videos.length || prefersReducedMotion()) return;

  const load = (video) => {
    video.querySelectorAll('source[data-src]').forEach(source => {
      source.src = source.dataset.src;
      source.removeAttribute('data-src');
    });
    video.load();
  };

  if (!('IntersectionObserver' in window)) {
    videos.forEach(video => {
      load(video);
      video.play().catch(() => {});
    });
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const video = entry.target;
      if (entry.isIntersecting) {
        if (video.querySelector('source[data-src]')) load(video);
        video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    });
  }, { rootMargin: '200px 0px' });

  videos.forEach(video => observer.observe(video));
}

/* ==========================================================================
   LINKS DOS PROJETOS (GITHUB & DEMO)
   Quando o link for vazio ('') o botão correspondente NÃO é renderizado
   nem no card nem no modal.
   ========================================================================== */
const PROJECT_LINKS = {
  'telecom-tests': { github: '', demo: '' },
  ats: { github: '', demo: '' },
  voicematch: { github: '', demo: '' },
  economiza: { github: '', demo: '' },
  clinica: { github: '', demo: '' },
  zuq: { github: '', demo: '' },
  n8n: { github: '', demo: '' },
  'mermaid-explorer': { github: 'https://github.com/Ron4ld0/mermaidexplorer', demo: '' },
  sites: { github: '', demo: 'https://www.rlconsultoriaempresarial.com.br/', demoLabel: 'Ver Site' }
};

/* ==========================================================================
   CONTEÚDO DOS MODAIS
   Cada seção aceita: text (HTML), items (lista) ou flow (diagrama em texto).
   ========================================================================== */
const PROJECTS_DATA = {
  'telecom-tests': {
    title: 'Sistema de Automação de Testes de Componentes Ópticos',
    subtitle: 'Aplicação web industrial para uma multinacional de telecomunicações — Instituto Vertex',
    label: 'PROFISSIONAL · SISTEMA INDUSTRIAL',
    techs: ['Python', 'FastAPI', 'Uvicorn', 'SQLModel', 'SQLAlchemy', 'Alembic', 'PostgreSQL', 'PyVISA', 'SCPI/TCP', 'pandas', 'Vue 3', 'TypeScript', 'Vuetify', 'TanStack Query', 'Docker', 'Rancher Desktop', 'Nginx', 'PowerShell', 'Playwright', 'Azure AD (OIDC)'],
    sections: [
      {
        title: 'O contexto',
        text: 'Aplicação full stack que controla analisadores de espectro óptico (OSA), executa testes em componentes Mux/Demux DWDM, valida as medições conforme especificações técnicas e mantém a rastreabilidade dos resultados por número de série.'
      },
      {
        title: 'Arquitetura',
        flow: 'Vue 3 + Vuetify + TanStack Query<br>↓<br>FastAPI + SQLModel / Alembic<br>↓<br>PostgreSQL &nbsp;&nbsp; ↘ PyVISA → SCPI/TCP → OSA'
      },
      {
        title: 'Minha contribuição',
        items: [
          'Assumi a manutenção de um <strong>sistema legado</strong>, consolidando frontend e backend em um monorepo, recuperando o ambiente de desenvolvimento e documentando arquitetura, dados, produção e performance;',
          'Evoluí a <strong>configuração dos testes</strong>: tolerâncias mínimas e máximas de perda de inserção e desvio de frequência em diferentes níveis, campos personalizados por produto e faixas de canais repetidas;',
          'Implementei o gerenciamento de <strong>analisadores homologados</strong>, com identificação automática via SCPI, diagnóstico de conexão em etapas e rastreabilidade do equipamento usado em cada teste;',
          'Aprimorei a <strong>auditoria e integridade dos dados</strong>: responsáveis por alterações, justificativas para aprovações com ressalvas e correção de códigos de produto com migração de registros;',
          'Planejei e executei o <strong>deploy em produção da versão 1.1.0</strong> num servidor Windows, com a API em containers Docker (Rancher Desktop) e o frontend servido pelo Nginx: <strong>8 migrations numa única transação</strong>, vinculando mais de <strong>2.600 registros históricos</strong> de testes aos montadores, sem perda de dados e com cerca de 1 minuto de API fora do ar. Antes, documentei o roteiro com ensaio sobre uma cópia do banco de produção, conferência por hash do pacote e procedimentos de rollback, um deles escrito para a TI do cliente executar sem a nossa equipe;',
          'Corrigi uma <strong>falha de login</strong> que só aparecia com vários processos da API: o endereço de retorno ficava na memória de cada worker e passou a ficar na sessão do usuário. Com 4 workers, o erro foi de <strong>33 em 80 logins para nenhum</strong>;',
          'Desenvolvi um <strong>simulador de OSA baseado em SCPI</strong> para testes sem equipamento físico e validei os fluxos com testes automatizados em Playwright;',
          'Participei do planejamento técnico, avaliando viabilidade de histórias, estimando Story Points e apoiando a priorização do backlog no Notion.'
        ]
      }
    ]
  },

  ats: {
    title: 'Plataforma de Recrutamento e Seleção (ATS)',
    subtitle: 'Desenvolvimento full stack com Java/Spring Boot e Angular, multi-tenant — Instituto Vertex',
    label: 'PROFISSIONAL · PLATAFORMA WEB',
    techs: ['Java 21', 'Spring Boot 3.4', 'Spring Security', 'Spring Data JPA', 'Hibernate', 'PostgreSQL 16', 'Flyway', 'Docker', 'JUnit', 'Springdoc OpenAPI', 'Angular', 'TypeScript'],
    sections: [
      {
        title: 'O contexto',
        text: 'Plataforma de recrutamento e seleção para gerenciar vagas, candidatos, candidaturas, formulários e processos seletivos, desenvolvida em equipe multidisciplinar.'
      },
      {
        title: 'Minha contribuição',
        items: [
          'Modelei o <strong>domínio da aplicação</strong> com diagramas de classes e implementei entidades JPA e migrações para empresas, vagas, candidatos, habilidades, formulários e candidaturas;',
          'Estruturei o backend com <strong>Java 21 e Spring Boot</strong>, integrado ao frontend Angular e ao PostgreSQL, com <strong>Flyway</strong> para versionar o esquema do banco;',
          'Desenvolvi os módulos de <strong>vagas e habilidades</strong>: CRUDs, filtros, regras de publicação, transições de status, desativação lógica e API pública de oportunidades;',
          'Implementei <strong>isolamento multi-tenant</strong> e controle de acesso baseado em perfis, separando os dados entre empresas;',
          'Construí candidatura pública, acompanhamento de processos, desistência, gestão de etapas pelo recrutador e registro de decisões, com histórico de eventos e notificações;',
          'Criei uma <strong>trilha de auditoria imutável</strong> com PostgreSQL, AOP e a anotação customizada <code>@Audited</code>, registrando operações administrativas, acessos a dados pessoais e tentativas não autorizadas (LGPD);',
          'Garanti integridade com restrições no banco e carga <strong>idempotente</strong> de dados sintéticos para dev e QA, protegida contra execução em produção;',
          'Escrevi testes unitários e de integração, documentei as APIs com OpenAPI/Swagger e participei do fluxo de Pull Requests revisados e Jira.'
        ]
      }
    ]
  },

  voicematch: {
    title: 'VoiceMatch.Ai',
    subtitle: 'Plataforma de recrutamento por voz com Inteligência Artificial',
    award: '1º LUGAR — HACKATHON MATCH TECH',
    image: 'imgs/voicematch.jpg',
    imageAlt: 'Equipe do VoiceMatch.Ai recebendo a premiação de 1º lugar no Hackathon Match Tech',
    newsUrl: 'https://www.jornaldealagoas.com.br/ciencia/2026/07/27/1047-hackathon-em-alagoas-desenvolve-solucoes-com-ia-para-conectar-talentos-ao-mercado',
    newsTitle: 'Matéria no Jornal de Alagoas',
    techs: ['Python 3.12', 'FastAPI', 'SQLAlchemy 2.0', 'Alembic', 'PostgreSQL', 'Docker', 'Groq API', 'llama-3.3-70b', 'pdfplumber', 'JWT', 'Pytest', 'Ruff', 'React', 'TypeScript'],
    sections: [
      {
        title: 'O problema',
        text: 'Processos seletivos demorados, triagem de currículos ineficiente e possíveis vieses humanos nas entrevistas técnicas e comportamentais.'
      },
      {
        title: 'A solução',
        text: 'A <strong>Íris</strong>, agente de IA que conduz entrevistas por áudio no chat da aplicação. Recrutadores criam vagas com hard skills, soft skills, pesos e experiência desejada; candidatos recebem nota, pontos fortes e oportunidades de melhoria; recrutadores recebem um scorecard comparativo.'
      },
      {
        title: 'Minha contribuição',
        items: [
          '<strong>API RESTful do zero</strong> em FastAPI (Python 3.12+), com documentação automática via Swagger;',
          'Modelagem do PostgreSQL com a sintaxe moderna do <strong>SQLAlchemy 2.0</strong> (<code>Mapped</code> / <code>mapped_column</code>) e migrações com Alembic, incluindo Enums customizados;',
          '<strong>Triagem automatizada de currículos</strong> com a Groq API (llama-3.3-70b-versatile e gpt-oss-120b), respeitando o score mínimo de cada vaga;',
          'Parser de currículos em <code>.pdf</code> (pdfplumber) e <code>.docx</code>;',
          'Fluxo de <strong>entrevistas dinâmicas por voz</strong> de ponta a ponta e engenharia de prompts para gerar perguntas e avaliar respostas;',
          'Implementação da arquitetura <strong>multi-tenant</strong> (modelo Empresa + tenant scoping) e módulo de grupos de habilidades;',
          'Autenticação JWT, hashing de senhas e middlewares de autorização;',
          'Dockerização, Ruff + pre-commit e suítes de testes com Pytest.'
        ]
      },
      {
        title: 'Resultado',
        text: '1º lugar no Hackathon Match Tech (OxeTech Academy — Instituto Vertex, SECTI, Softex e MCTI, com apoio do Liinc/UFAL), destacando-se pela inovação, complexidade técnica e potencial de mercado.'
      }
    ]
  },

  economiza: {
    title: 'Economiza.Ai Alagoas',
    subtitle: 'Comparador de preços de supermercados com IA e geolocalização',
    label: 'FULL STACK · MOBILE · IA',
    image: 'imgs/economiza-ai.jpg',
    imageAlt: 'Interface mobile do Economiza.Ai comparando preços de supermercados em Alagoas',
    imageMobile: true,
    techs: ['React Native', 'Expo', 'TypeScript', 'NativeWind', 'React Query', 'Python', 'FastAPI', 'SQLAlchemy', 'PostgreSQL', 'PostGIS', 'Gemini API', 'JWT', 'Google SSO'],
    sections: [
      {
        title: 'O problema',
        text: 'Consumidores têm dificuldade de comparar preços de supermercado na sua região de forma rápida e atualizada.'
      },
      {
        title: 'A solução',
        text: 'App mobile concebido e desenvolvido de ponta a ponta que usa a API pública de notas fiscais da SEFAZ-AL, a geolocalização do usuário e um assistente de IA para encontrar os melhores preços.'
      },
      {
        title: 'Arquitetura',
        flow: 'React Native + Expo<br>↓<br>FastAPI<br>↓<br>PostgreSQL + PostGIS<br>↓<br>SEFAZ-AL &nbsp;&nbsp; ↘ Gemini AI'
      },
      {
        title: 'Destaques',
        items: [
          'Interface cross-platform (iOS e Android) com React Native, Expo e Tailwind (NativeWind);',
          'API em FastAPI com consultas geoespaciais em <strong>raio de 10 km</strong> usando PostGIS;',
          'Chatbot com a SDK do <strong>Google Gemini</strong>, Structured Outputs e <em>Tool Calling</em> ao banco para montar orçamentos;',
          'Autenticação JWT e Google SSO, leitor de código de barras com a câmera e cache offline com React Query.'
        ]
      }
    ]
  },

  clinica: {
    title: 'Sistema de Gestão de Clínica Médica',
    subtitle: 'Projeto final — Engenharia de Software Moderna (nota 10)',
    label: 'ENGENHARIA DE SOFTWARE',
    techs: ['Python', 'FastAPI', 'SQLAlchemy', 'PostgreSQL', 'JWT (HS256)', 'Bcrypt', 'Pytest', 'Ruff', 'Docker'],
    sections: [
      {
        title: 'A solução',
        text: 'Backend de agendamento médico com arquitetura em camadas e foco em engenharia de software, segurança e regras de negócio complexas (agendamento, cancelamento, prontuários) — muito além de um CRUD.'
      },
      {
        title: 'Destaques de arquitetura',
        items: [
          'Camadas Controller / Service / Repository com <code>RepositorioBase[T]</code> genérico e Injeção de Dependências;',
          '<strong>Strategy + Factory</strong> para resolver regras de cancelamento por perfil de usuário;',
          '<strong>Pessimistic Locking</strong> (<code>with_for_update()</code>) contra condições de corrida em agendamentos simultâneos;',
          'JWT (HS256), Bcrypt e RBAC — paciente só acessa o próprio prontuário via ID extraído do token;',
          '<strong>100% de cobertura de testes</strong> com Pytest, Ruff, Git Flow, Conventional Commits e pipeline de CI em Docker.'
        ]
      }
    ]
  },

  zuq: {
    title: 'Automação & Engenharia de Dados',
    subtitle: 'Ferramentas desenvolvidas para a ZUQ Performance',
    label: 'AUTOMAÇÃO DE PROCESSOS',
    techs: ['Python', 'pandas', 'requests', 'openpyxl', 'Tkinter', 'Google Geocoding API', 'Nominatim', 'GraphQL', 'Streamlit', 'Zapier', 'Looker Studio'],
    sections: [
      {
        title: 'Geocodificador de endereços',
        text: 'App desktop em Python com interface Tkinter que converte planilhas de endereços em latitude/longitude usando a Google Geocoding API com fallback para Nominatim. Substituiu um processo manual e demorado por um fluxo 100% automatizado, reduzindo de <strong>horas para minutos</strong> o tempo gasto pelos usuários.'
      },
      {
        title: 'Unificador de colunas de planilhas',
        text: 'Ferramenta que consolida colunas com nomes diferentes que representam a mesma informação (ex.: “Endereço” e “Endereço Entrega”) em um formato padronizado — criada para um cliente sem integração com ERP que precisava importar dados de roteirização.'
      },
      {
        title: 'Dashboards de onboarding',
        text: 'Monitoramento de implantações com dados do Pipefy: primeiro com Zapier + Google Sheets + Looker Studio, depois evoluído para um script Python com API GraphQL e Streamlit, com métricas de status de clientes, controle de licenças e proteção de dados sensíveis via variáveis de ambiente.'
      }
    ]
  },

  n8n: {
    title: 'Automações n8n',
    subtitle: 'Curso de Automações e Integrações — OxeTech Academy',
    label: 'AUTOMAÇÃO & INTEGRAÇÃO',
    techs: ['n8n', 'REST APIs', 'OAuth2', 'HMAC-SHA256', 'PGP', 'Webhooks', 'UUID v7', 'OpenRouter', 'NewsAPI', 'Telegram'],
    sections: [
      {
        title: 'A proposta',
        text: 'Fluxos avançados de automação para integração de sistemas, sincronização de dados e consumo seguro de APIs de terceiros.'
      },
      {
        title: 'Destaques de engenharia',
        items: [
          'Webhooks autenticados com verificação de assinatura <strong>HMAC-SHA256</strong>, handshake de challenge-response e descriptografia de payloads via <strong>PGP</strong>;',
          'Pipelines híbridos (tempo real + batch) via APIs REST com <strong>OAuth2</strong>, tabelas de controle para checkpoint incremental e upsert idempotente;',
          'Rastreamento de entregas em tempo real (motoristas, veículos, clientes, entregas) combinando webhooks com IDs <strong>UUID v7</strong>, cargas agendadas e logging de execução;',
          'ETL multi-entidade com normalização de dados (parsing, tipagem) e persistência em data tables;',
          'Workflows publicados de automação de conteúdo (OpenRouter + NewsAPI + Telegram) e integrações de dados.'
        ]
      }
    ]
  },

  'mermaid-explorer': {
    title: 'Mermaid Class Graph Explorer',
    subtitle: 'Ferramenta open-source para explorar diagramas de classes Mermaid como grafos interativos',
    label: 'OPEN SOURCE · DEV TOOL',
    image: 'imgs/mermaid-explorer.jpg',
    imageAlt: 'Interface do Mermaid Class Graph Explorer exibindo um grafo interativo de classes',
    techs: ['React 19', 'TypeScript', 'Vite', 'Cytoscape.js', 'Mermaid', 'Lucide React', 'Vitest', 'Vercel'],
    sections: [
      {
        title: 'A proposta',
        text: 'Transformar diagramas de classes Mermaid estáticos em uma experiência interativa para explorar arquiteturas, analisar relacionamentos entre classes e entender a estrutura de sistemas.'
      },
      {
        title: 'Principais funcionalidades',
        items: [
          '<strong>5 layouts:</strong> Force-Directed (fCoSE), Hierárquico, Radial, Circular e Grade;',
          '<strong>Análise de centralidade</strong> (Degree Centrality) com nós dimensionados pelo número de conexões;',
          '<strong>Semântica visual</strong> para Classes, Interfaces, Classes Abstratas, Enums, Services e Entities;',
          'Inspeção de atributos, métodos e modificadores, além do isolamento das conexões de uma classe;',
          'Editor em tempo real com importação de <code>.mmd</code> e <code>.txt</code>, validação de sintaxe e modo escuro.'
        ]
      },
      {
        title: 'Impacto',
        text: 'Publicado na Vercel com o diagrama de classes de uma plataforma de recrutamento (ATS), virou a <strong>principal fonte de consulta da equipe</strong> sobre a arquitetura e a modelagem do sistema.'
      }
    ]
  },

  sites: {
    title: 'Sites e Landing Pages (Freelance)',
    subtitle: 'Páginas de alta conversão para consultoria e setor imobiliário',
    label: 'FREELANCE · WEB & SERVERLESS',
    image: 'imgs/rl-consultoria.jpg',
    imageAlt: 'Página institucional da R&L Consultoria Empresarial',
    techs: ['HTML5', 'CSS3', 'JavaScript', 'React', 'TypeScript', 'Google Apps Script', 'Google Sheets', 'Vercel'],
    sections: [
      {
        title: 'A solução',
        text: 'Páginas institucionais e landing pages para clientes reais como a <a href="https://www.rlconsultoriaempresarial.com.br/" target="_blank" rel="noopener noreferrer" class="inline-link">R&amp;L Consultoria Empresarial</a> e o setor imobiliário, combinando design moderno, performance e captação automatizada de leads.'
      },
      {
        title: 'Destaques de implementação',
        items: [
          'Site da R&amp;L em HTML, CSS e JavaScript; landing pages imobiliárias em React e TypeScript;',
          'Backend <em>serverless</em> com Google Apps Script para processar formulários;',
          'Leads armazenados automaticamente no Google Sheets, sem custo fixo de infraestrutura;',
          'Deploy na Vercel, SEO e layout totalmente responsivo.'
        ]
      }
    ]
  }
};

/* --- Botão de currículo --- */
function initCvButton() {
  const cvBtn = document.getElementById('cv-download-btn');
  if (cvBtn) cvBtn.hidden = !SHOW_CV_BUTTON;
}

/* --- Header com fundo ao rolar --- */
function initHeaderScroll() {
  const header = document.querySelector('.header');
  if (!header) return;
  const update = () => header.classList.toggle('scrolled', window.scrollY > 40);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

/* --- Menu mobile --- */
function initMobileMenu() {
  const toggleBtn = document.querySelector('.mobile-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const header = document.querySelector('.header');
  if (!toggleBtn || !navMenu) return;

  const setOpen = (open) => {
    navMenu.classList.toggle('active', open);
    header.classList.toggle('menu-open', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
    const icon = toggleBtn.querySelector('i');
    if (icon) icon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
  };

  toggleBtn.addEventListener('click', () => setOpen(!navMenu.classList.contains('active')));
  navMenu.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navMenu.classList.contains('active')) setOpen(false);
  });
}

/* --- Destaque do link ativo conforme a seção visível --- */
function initScrollSpy() {
  const links = [...document.querySelectorAll('.nav-link')];
  const sections = links
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const setActive = (id) => {
    links.forEach(link => {
      const active = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) setActive(entry.target.id);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach(section => observer.observe(section));
}

/* --- Filtro de projetos --- */
function initProjectFilters() {
  const filterBtns = document.querySelectorAll('.projects-filter .filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });

      const filter = btn.dataset.filter;
      projectCards.forEach(card => {
        const categories = (card.dataset.category || '').split(' ');
        const show = filter === 'all' || categories.includes(filter);
        card.hidden = !show;
        if (show) card.classList.add('is-visible');
      });
    });
  });
}

/* --- Botões de GitHub / Demo nos cards (somente quando há link) --- */
function buildLinkButtons(projectId, { cardStyle }) {
  const links = PROJECT_LINKS[projectId];
  if (!links) return [];
  const buttons = [];

  if (links.github) {
    const a = document.createElement('a');
    a.href = links.github;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.className = cardStyle ? 'project-action-btn' : 'btn btn-outline btn-sm';
    a.innerHTML = `<i class="fa-brands fa-github" aria-hidden="true"></i> ${cardStyle ? 'GitHub' : 'Código no GitHub'}`;
    buttons.push(a);
  }

  if (links.demo) {
    const a = document.createElement('a');
    a.href = links.demo;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.className = cardStyle ? 'project-action-btn project-demo-btn' : 'btn btn-primary btn-sm';
    a.innerHTML = `<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> ${links.demoLabel || 'Demo'}`;
    buttons.push(a);
  }

  return buttons;
}

function initProjectActionButtons() {
  document.querySelectorAll('.project-card').forEach(card => {
    const container = card.querySelector('.project-actions');
    if (!container) return;
    container.replaceChildren(...buildLinkButtons(card.dataset.project, { cardStyle: true }));
  });
}

/* --- Modal de detalhes --- */
function renderSection(section) {
  let body = '';
  if (section.text) body = `<p>${section.text}</p>`;
  if (section.flow) body = `<div class="modal-flow">${section.flow}</div>`;
  if (section.items) body = `<ul>${section.items.map(item => `<li>${item}</li>`).join('')}</ul>`;
  return `<div class="modal-block"><h4>${section.title}</h4>${body}</div>`;
}

function initProjectModals() {
  const backdrop = document.getElementById('project-modal');
  const closeBtn = backdrop && backdrop.querySelector('.modal-close');
  const modalBody = document.getElementById('modal-body-content');
  const container = backdrop && backdrop.querySelector('.modal-container');
  if (!backdrop || !modalBody) return;

  let lastFocused = null;

  const openModal = (projectId) => {
    const data = PROJECTS_DATA[projectId];
    if (!data) return;

    const tag = data.award
      ? `<span class="award-tag"><i class="fa-solid fa-trophy" aria-hidden="true"></i> ${data.award}</span>`
      : `<span class="label-tag">${data.label || ''}</span>`;

    const news = data.newsUrl
      ? `<a href="${data.newsUrl}" target="_blank" rel="noopener noreferrer" class="news-tag"><i class="fa-solid fa-newspaper" aria-hidden="true"></i> ${data.newsTitle} <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" style="font-size:0.7em"></i></a>`
      : '';

    const image = data.image
      ? `<div class="modal-image${data.imageMobile ? ' modal-image--mobile' : ''}"><img src="${data.image}" alt="${data.imageAlt || data.title}" loading="lazy"></div>`
      : '';

    modalBody.innerHTML = `
      <div class="modal-head">
        <div>${tag}</div>
        <h2 class="modal-title" id="modal-title">${data.title}</h2>
        <p class="modal-subtitle">${data.subtitle}</p>
        ${news}
        <div class="modal-actions"></div>
      </div>
      ${image}
      <hr class="modal-divider">
      <div class="modal-description">${data.sections.map(renderSection).join('')}</div>
      <div class="modal-techs">
        <span class="modal-techs-label">Tecnologias utilizadas</span>
        <ul class="chip-list">${data.techs.map(t => `<li class="chip chip--accent">${t}</li>`).join('')}</ul>
      </div>
    `;

    modalBody.querySelector('.modal-actions').replaceChildren(...buildLinkButtons(projectId, { cardStyle: false }));

    lastFocused = document.activeElement;
    backdrop.classList.add('active');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (container) container.scrollTop = 0;
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    backdrop.classList.remove('active');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  };

  // Botões "Ver Detalhes" dos cards e atalhos de projeto do rodapé
  document.querySelectorAll('.view-details-btn, [data-open-project]').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.project || btn.dataset.openProject));
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (!backdrop.classList.contains('active')) return;
    if (e.key === 'Escape') closeModal();

    // Mantém o foco dentro do modal
    if (e.key === 'Tab') {
      const focusables = backdrop.querySelectorAll('a[href], button:not([disabled])');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

/* --- Copiar e-mail --- */
function initCopyEmail() {
  const copyBtn = document.getElementById('copy-email-btn');
  if (!copyBtn) return;
  const label = copyBtn.querySelector('span');
  const icon = copyBtn.querySelector('i');
  const email = copyBtn.dataset.email;

  copyBtn.addEventListener('click', () => {
    if (!navigator.clipboard) {
      window.location.href = `mailto:${email}`;
      return;
    }
    navigator.clipboard.writeText(email).then(() => {
      copyBtn.classList.add('copied');
      label.textContent = 'E-mail copiado!';
      icon.className = 'fa-solid fa-check';
      setTimeout(() => {
        copyBtn.classList.remove('copied');
        label.textContent = email;
        icon.className = 'fa-solid fa-copy';
      }, 2500);
    }).catch(() => {
      window.location.href = `mailto:${email}`;
    });
  });
}

/* --- Animações de entrada ao rolar --- */
function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    elements.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  elements.forEach(el => observer.observe(el));
}

/* --- Ano atual no rodapé --- */
function initFooterYear() {
  const el = document.getElementById('current-year');
  if (el) el.textContent = new Date().getFullYear();
}
