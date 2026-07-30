# Zucchetti SmartConsult 🚀
> **Sistema de Inteligência Comercial e Diagnóstico Consultivo para a Zucchetti**

O **Zucchetti SmartConsult** é uma plataforma inovadora projetada para apoiar o time de vendas e pré-vendas da Zucchetti no mapeamento de necessidades, diagnósticos consultivos e recomendação precisa de sistemas de ERP (Mago Cloud, Mago Web, Mago 4, Debx, Softa) baseando-se na metodologia de vendas **SPIN Selling**.

---

## 📌 Objetivo da Aplicação
Otimizar o tempo de conversão de leads e a precisão técnica das propostas comerciais. A plataforma permite analisar fichas de SDR, transcrever reuniões em tempo real via IA, destacar dores críticas dos clientes, sugerir perguntas consultivas direcionadas e indicar automaticamente a melhor solução Zucchetti de acordo com o orçamento, perfil tributário, porte e infraestrutura do cliente.

---

## 🔄 Fluxo Principal de Utilização
1. **Autenticação**: O usuário realiza login utilizando seu e-mail corporativo (`@zucchetti.com.br`) e senha segura, ou cria uma nova conta. Administradores/Gestores contam com um painel exclusivo de Gestão de Usuários.
2. **Nova Ficha de SDR / Transcrição**:
   - O consultor pode inserir notas estruturadas que recebeu de pré-venda (SDR).
   - O consultor pode realizar a gravação de reuniões em tempo real diretamente pelo navegador (áudio).
3. **Análise de Inteligência Artificial (Gemini API)**:
   - A IA transcreve os áudios e cruza com notas técnicas de ERP.
   - O sistema detecta dados chave como Nome da Empresa, CNPJ, Ramo de Atividade e preenche automaticamente o questionário de aderência.
4. **Calculadora de Aderência Técnica**:
   - Um motor matemático e de IA realiza a análise de aderência comparando os limites de cada sistema (ex: limitação de 1 CNPJ no Mago Cloud, necessidade de PCP complexo no Mago 4, recorrência no Debx, etc.).
5. **Geração do Diagnóstico**:
   - É gerado um relatório de diagnóstico consultivo estruturado em Markdown, contendo o resumo executivo, análise de dores e a recomendação final de produto, pronto para ser copiado ou exportado.

---

## 🛠️ Tecnologias e Dependências
A aplicação é desenvolvida sob uma arquitetura robusta, moderna e de alto desempenho:

*   **Frontend**: React (v19) com Vite e TypeScript (Type-safe).
*   **Estilização**: Tailwind CSS para design altamente responsivo, moderno e limpo.
*   **Inteligência Artificial**: SDK oficial do Google (`@google/genai`) utilizando o modelo super estável `gemini-flash-latest`.
*   **Banco de Dados & Persistência**: **Cloud Firestore** da Google Cloud Platform (GCP), garantindo sincronização em tempo real e persistência durável dos dados.
*   **Ícones**: Lucide React.

---

## 🗄️ Arquitetura de Banco de Dados e Segurança
*   **Banco de Dados**: Cloud Firestore.
*   **Onde está hospedado**: Hospedado nativamente nos datacenters do **Google Cloud Platform (GCP)** com replicação redundante.
*   **Regras de Acesso**: Protegido por regras rígidas de segurança em nível de banco de dados (`firestore.rules`), onde cada consultor só pode ler e modificar suas próprias fichas, enquanto administradores possuem acesso irrestrito às fichas de toda a operação.

---

## 📂 Organização do Projeto
*   `/src/App.tsx`: Componente raiz contendo o roteamento interno, gerenciamento de estado global e sincronização offline/online.
*   `/src/types.ts`: Definições globais de interfaces de dados, enums e estruturas de perguntas/recomendações.
*   `/src/firebase.ts`: Inicialização do SDK do Firebase e tratamento unificado de erros de gravação.
*   `/src/components/`:
    *   `Login.tsx`: Autenticação integrada para e-mails Zucchetti.
    *   `Layout.tsx`: Painel de navegação responsivo e barra superior.
    *   `UserManagement.tsx`: Painel de controle de administradores para criar, editar ou excluir consultores e suas respectivas senhas.
    *   `NewAnalysis.tsx`: Interface para gravação de áudio, transcrição e questionário interativo.
    *   `ListAnalysis.tsx`: Lista de diagnósticos salvos com filtros rápidos.
*   `/src/services/geminiService.ts`: Serviço que consome a IA do Gemini para gerar transcrições, relatórios e scores de aderência.

---

## 🔑 Segurança e Variáveis de Ambiente
Nenhuma credencial privada ou chave de API está gravada diretamente (*hardcoded*) no código.

*   Todas as informações confidenciais de chaves de IA dependem exclusivamente da variável de ambiente `GEMINI_API_KEY`.
*   O arquivo `firebase-applet-config.json` contém apenas as credenciais de identificação pública do cliente do Firebase (ID do Projeto, ID do App), as quais são projetadas para estarem no client-side e cuja segurança é blindada pelas regras de acesso no Firestore.

Para configurar o ambiente local de desenvolvimento, copie o arquivo de exemplo:
```bash
cp .env.example .env
```
Abra o arquivo `.env` e preencha o valor da chave disponibilizada pelo provedor da Zucchetti:
```env
GEMINI_API_KEY=sua_chave_de_api_aqui
```

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
*   Node.js (versão 18 ou superior)
*   npm (ou yarn)

### 1. Instalação das Dependências
Instale todos os pacotes requeridos listados no `package.json`:
```bash
npm install
```

### 2. Executando em Modo de Desenvolvimento
Inicie o servidor local do Vite:
```bash
npm run dev
```
O console exibirá o endereço local (geralmente `http://localhost:3000` ou `http://localhost:5173`) para acessar a aplicação pelo navegador.

### 3. Compilando para Produção
Gere o pacote estático otimizado e minificado na pasta `/dist`:
```bash
npm run build
```
O conteúdo gerado estará pronto para ser hospedado em servidores de arquivos estáticos como AWS S3, Cloud Run, Firebase Hosting ou Vercel.
