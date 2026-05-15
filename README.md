<div align="center">

# 💸 FinançasPro

### Controle financeiro pessoal moderno, direto no navegador — sem servidor, sem complicação.

[![Angular](https://img.shields.io/badge/Angular-19-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Angular Material](https://img.shields.io/badge/Angular%20Material-19-6C5CE7?style=for-the-badge&logo=angular&logoColor=white)](https://material.angular.io)
[![Chart.js](https://img.shields.io/badge/Chart.js-4.5-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](https://www.chartjs.org)
[![License](https://img.shields.io/badge/license-MIT-00B894?style=for-the-badge)](LICENSE)

</div>

---

## ✨ Sobre o projeto

O **FinançasPro** é uma aplicação web completa de controle financeiro pessoal desenvolvida com **Angular 19+**. Projetado para quem quer ter clareza total sobre onde o dinheiro entra e sai, sem depender de um backend ou infraestrutura complexa — tudo roda no próprio navegador com persistência via **localStorage**.

A interface foi inspirada nos melhores apps financeiros do mercado (Nubank, Inter, C6 Bank), com foco em **usabilidade**, **design limpo** e **experiência fluida** tanto no desktop quanto no mobile.

---

## 🚀 Funcionalidades

### 📊 Dashboard
- Visão geral do mês com saldo, receitas, despesas e taxa de poupança
- **Gráfico de rosca** mostrando distribuição de gastos por categoria
- **Gráfico de barras** com evolução financeira dos últimos 6 meses
- Lista das transações mais recentes
- Progresso das metas financeiras ativas

### 💳 Transações
- Registro de **receitas e despesas** com data, categoria, descrição e observações
- **Formatação automática em R$** ao digitar — sem dígito errado
- Filtros avançados por tipo, categoria e período (data início/fim)
- Campo de busca por descrição em tempo real
- Edição e exclusão com confirmação de segurança
- Agrupamento por data para melhor organização visual

### 🏷️ Categorias
- Crie categorias **personalizadas** para receitas e despesas
- Paleta com **20 cores** e galeria com **24 ícones** para identificação visual
- **13 categorias padrão** pré-configuradas na primeira utilização
  - Receitas: Salário, Freelance, Investimentos e mais
  - Despesas: Alimentação, Transporte, Moradia, Saúde, Lazer e mais

### 🎯 Metas Financeiras
- Defina objetivos com **nome, valor alvo, prazo, ícone e cor**
- Acompanhe o **progresso visual** com barra de porcentagem
- Aporte contribuições a qualquer momento
- Status automático: **ativa → concluída** ao atingir o objetivo
- Contador de dias restantes até o prazo

### 🔐 Autenticação
- Cadastro e login com **múltiplos perfis** no mesmo dispositivo
- Dados completamente separados por usuário
- Proteção de rotas com guards (`authGuard` / `guestGuard`)

### 🎨 Tema Dark / Light
- Alternância entre **modo escuro e claro** com um clique
- Preferência salva automaticamente entre sessões
- Paleta cuidadosamente ajustada para ambos os temas

### 📤 Exportação
- Exporte seus dados em **PDF** (relatório formatado com jsPDF)
- Exporte em **Excel / XLSX** para análise em planilhas

---

## 🛠️ Tecnologias

| Camada | Tecnologia | Versão |
|--------|-----------|--------|
| Framework | Angular (standalone components, signals) | 19.2 |
| UI Components | Angular Material (MDC-based) | 19 |
| Linguagem | TypeScript | 5.7 |
| Gráficos | Chart.js + ng2-charts | 4.5 / 6 |
| Datas | date-fns | 3.6 |
| Export PDF | jsPDF + jspdf-autotable | latest |
| Export Excel | XLSX + file-saver | 0.18 |
| Persistência | localStorage (multi-user) | — |
| Estilização | SCSS + CSS Variables | — |

---

## 🏗️ Arquitetura

```
src/
├── app/
│   ├── core/
│   │   ├── models/          # Interfaces: User, Transaction, Category, Goal
│   │   ├── services/        # AuthService, TransactionService, CategoryService,
│   │   │                    # GoalService, ThemeService, NotificationService, SeedService
│   │   ├── guards/          # authGuard, guestGuard
│   │   ├── interceptors/    # Tratamento global de erros HTTP
│   │   └── utils/           # Gerador de UUID v4
│   │
│   ├── features/
│   │   ├── auth/            # Login + Registro (lazy-loaded)
│   │   ├── dashboard/       # Visão geral + gráficos
│   │   ├── transactions/    # Lista + formulário de transações
│   │   ├── categories/      # Gerenciamento de categorias
│   │   └── goals/           # Metas financeiras
│   │
│   └── shared/
│       └── components/      # MainLayout (sidebar colapsável), ConfirmDialog
│
├── styles.scss              # Tema global, variáveis CSS, overrides Material
└── index.html
```

**Padrões utilizados:**

- ✅ Standalone Components — sem NgModules, arquivos mais enxutos
- ✅ Angular Signals — `signal()` e `computed()` para estado reativo nativo
- ✅ Lazy loading por feature — bundle inicial menor, carregamento sob demanda
- ✅ Smart / Dumb components — separação clara de responsabilidades
- ✅ Route Guards — rotas protegidas por autenticação

---

## ⚡ Como rodar

### Pré-requisitos

- [Node.js](https://nodejs.org) 18+
- [Angular CLI](https://angular.dev/tools/cli) 19+

```bash
npm install -g @angular/cli
```

### Instalação

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/financeiro-pessoal.git
cd financeiro-pessoal

# 2. Instale as dependências
npm install

# 3. Inicie o servidor de desenvolvimento
npm start
```

Acesse **http://localhost:4200** no navegador.

### Scripts disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm start` | Servidor de desenvolvimento com hot-reload |
| `npm run build` | Build otimizado para produção |
| `npm run watch` | Build em modo watch (desenvolvimento) |
| `npm test` | Executa os testes unitários com Karma |

---

## 🎓 Destaques técnicos

### 💰 Currency mask em tempo real
Ao digitar no campo de valor, a formatação brasileira acontece dígito a dígito:

```
1       →  R$ 0,01
150     →  R$ 1,50
150000  →  R$ 1.500,00
```

### 🗄️ Persistência sem backend
Toda a lógica usa `localStorage` com segregação por `userId`. Múltiplos usuários podem coexistir no mesmo dispositivo sem conflito de dados.

### ⚡ Signals nativos
Estado gerenciado inteiramente com `signal()` e `computed()` do Angular 19, sem NgRx ou outras bibliotecas externas de estado.

### 🌓 Sistema de temas
Variáveis CSS customizadas (`--text-primary`, `--card-bg`, `--primary-color` etc.) aplicadas via classe no `body`, com transição suave de 300ms entre dark e light.

### 🌱 Seed de demonstração
Ao fazer login pela primeira vez, o `SeedService` popula automaticamente transações e metas de exemplo, permitindo explorar todas as funcionalidades imediatamente.

---

## 📱 Design responsivo

| Breakpoint | Comportamento |
|---|---|
| **Desktop** (> 960px) | Sidebar expandida com labels (260px) |
| **Tablet** (600–960px) | Sidebar recolhida em modo ícone (72px) |
| **Mobile** (< 600px) | Drawer deslizante lateral, formulários em coluna única |

---

## 🗺️ Roadmap

- [ ] Importação de extratos bancários (OFX / CSV)
- [ ] Recorrência automática de transações fixas (aluguel, assinaturas)
- [ ] Orçamento mensal por categoria com alertas de limite
- [ ] Relatórios comparativos mês a mês
- [ ] Sincronização via backend (Supabase / Firebase)
- [ ] PWA com suporte offline total e notificações push

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

<div align="center">

Feito com 💜 usando Angular 19

</div>
