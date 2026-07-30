export enum UserRole {
  ADMIN = 'ADMIN',
  CONSULTANT = 'CONSULTANT'
}

export interface User {
  id: string;
  username: string;
  password?: string;
  name: string;
  role: UserRole;
  avatar: string;
}

export interface AnalysisModule {
  id: string;
  name: string;
  description: string;
  questions: Question[];
}

export interface Question {
  id: string;
  text: string;
  type: 'text' | 'boolean' | 'select';
  options?: string[];
}

export type ZucchettiProduct = 'Mago Cloud' | 'Mago Web' | 'Mago 4' | 'Debx' | 'Softa';

export interface AnalysisData {
  id: string;
  consultantId: string;
  consultantName: string;
  clientName: string;
  cnpj?: string;
  sdrNotes: string;
  industry: string;
  createdAt: string;
  status: 'Draft' | 'Completed';
  activeModules: string[]; // IDs of modules
  answers: Record<string, any>; // questionId: answer
  aiSummary?: string;
  recommendedProduct?: string;
}

// Zucchetti Business Modules - Expanded based on PDF/OCR Analysis
export const MODULES: AnalysisModule[] = [
  {
    id: 'diagnostico_inicial',
    name: '1. Diagnóstico Inicial e Estrutura',
    description: 'Mapeamento da estrutura da empresa, maturidade e cenário atual.',
    questions: [
      { id: 'ramo_atividade', text: 'Qual ramo de atividade e atividade principal da empresa?', type: 'text' },
      { id: 'cnae', text: 'Qual o CNAE da empresa?', type: 'text' },
      { id: 'tipo_produto_servico', text: 'Qual tipo de produto vende/fabrica ou qual serviço presta?', type: 'text' },
      { id: 'faturamento', text: 'Qual o faturamento médio anual?', type: 'select', options: ['Até 5M', '5M a 20M', '20M a 50M', '50M a 100M', 'Acima de 100M'] },
      { id: 'n_colaboradores', text: 'Nº de Colaboradores?', type: 'text' },
      { id: 'n_usuarios_erp', text: 'Nº de Usuários previstos para o ERP?', type: 'text' },
      { id: 'quem_decide', text: 'Quem está envolvido na troca do ERP (Decisores)?', type: 'text' },
      { id: 'erp_atual', text: 'Qual o ERP utilizado atualmente e há quanto tempo?', type: 'text' },
      { id: 'valor_mensalidade', text: 'Qual valor pago na mensalidade do atual sistema?', type: 'text' },
      { id: 'problema_atual', text: 'Hoje, quais problemas seu ERP atual traz? (Perda, Retrabalho, Falta de Controle)', type: 'text' },
      { id: 'multi_empresa', text: 'Precisa de Multi-Empresa? Se sim, quantos CNPJs?', type: 'text' },
      { id: 'unidades_filiais', text: 'Quantas unidades/redes/franquias/CDs possui?', type: 'text' },
      { id: 'sistema_operacional', text: 'Qual sistema operacional dos PCs? (Atenção: Mago4 não roda nativo em Mac/iOS)', type: 'select', options: ['Windows', 'Mac/iOS', 'Linux', 'Misto'] },
      { id: 'budget', text: 'Qual Budget para investimento?', type: 'text' },
      { id: 'concorrentes', text: 'Quais são os concorrentes para esse Lead?', type: 'text' },
      { id: 'regime_tributario', text: 'Qual regime tributário da empresa?', type: 'select', options: ['Simples Nacional', 'Lucro Presumido', 'Lucro Real'] },
      { id: 'contabilidade_rh_interno', text: 'Deseja fazer Contabilidade e RH (Folha de Pagamento) internamente no ERP? (Atenção: Apenas Debx possui isso nativo)', type: 'boolean' }
    ]
  },
  {
    id: 'manufatura',
    name: '2. Manufatura (PCP) e Produção',
    description: 'Aprofundamento em processos fabris.',
    questions: [
      { id: 'tipo_producao', text: 'Tipo de Produção (Sob Encomenda, Seriada, Mista)?', type: 'text' },
      { id: 'engenharia_produtos', text: 'Possui Engenharia de Produtos (Ficha Técnica estruturada)?', type: 'boolean' },
      { id: 'plano_producao', text: 'Utiliza Plano de Produção?', type: 'boolean' },
      { id: 'ordem_producao', text: 'Emite Ordem de Produção (OP)?', type: 'boolean' },
      { id: 'apontamento_mobile', text: 'Necessita de Apontamento de Produção via Mobile/Tablet no chão de fábrica?', type: 'boolean' },
      { id: 'mrp', text: 'Utiliza MRP (Cálculo de necessidade de compra baseado na produção)?', type: 'boolean' },
      { id: 'controle_lotes_prod', text: 'Rastreabilidade de Lotes na produção?', type: 'boolean' },
      { id: 'producao_terceiros', text: 'Realiza industrialização em terceiros ou para terceiros?', type: 'boolean' },
      { id: 'bloco_k', text: 'Precisa entregar o Bloco K (Controle da Produção e Estoque)?', type: 'boolean' },
      { id: 'custo_industrial', text: 'Como apura o custo industrial hoje?', type: 'text' }
    ]
  },
  {
    id: 'fiscal',
    name: '3. Fiscal e Contábil',
    description: 'Obrigações e Blocos do SPED.',
    questions: [
      { id: 'nota_lote', text: 'Emite Nota Fiscal em Lote?', type: 'boolean' },
      { id: 'quais_docs', text: 'Quais documentos emite? (NFe, NFSe, NFCe, CTe, MDF-e)', type: 'text' },
      { id: 'sped_fiscal', text: 'Gera SPED Fiscal (ICMS/IPI)?', type: 'boolean' },
      { id: 'sped_contribuicoes', text: 'Gera SPED Contribuições?', type: 'boolean' },
      { id: 'bloco_g', text: 'Necessita do Bloco G (CIAP - Crédito de ICMS do Ativo)?', type: 'boolean' },
      { id: 'bloco_h', text: 'Necessita do Bloco H (Inventário Físico)?', type: 'boolean' },
      { id: 'importacao_di', text: 'Faz Importação (DI) ou possui FCI?', type: 'boolean' }
    ]
  },
  {
    id: 'vendas',
    name: '4. Vendas e CRM',
    description: 'Processos comerciais.',
    questions: [
      { id: 'canais_venda', text: 'Canais de venda (Balcão, Externo, E-commerce, Televendas)?', type: 'text' },
      { id: 'pdv', text: 'Realiza Venda Balcão (PDV/Frente de Caixa)?', type: 'boolean' },
      { id: 'orcamento_pedido', text: 'Utiliza Orçamento antes do Pedido de Venda?', type: 'boolean' },
      { id: 'politica_comissao', text: 'Como é a comissão? (Por faturamento, liquidez, escala, faixas)?', type: 'text' },
      { id: 'integracao_ecommerce', text: 'Integra com E-commerce ou Marketplace (Plugg.to)?', type: 'boolean' },
      { id: 'vendedores_externos', text: 'Possui vendedores externos? Quantos? Como enviam os pedidos?', type: 'text' },
      { id: 'visibilidade_vendedor', text: 'Vendedor só pode ver seus próprios clientes (Restrição de Visibilidade)?', type: 'boolean' }
    ]
  },
  {
    id: 'compras',
    name: '5. Compras e Suprimentos',
    description: 'Gestão de aquisições.',
    questions: [
      { id: 'cotacao', text: 'Utiliza processo de Cotação com fornecedores (Mapa de Cotação)?', type: 'boolean' },
      { id: 'aprovacao_compra', text: 'Precisa de alçada de aprovação para pedidos de compra?', type: 'boolean' },
      { id: 'entrada_xml', text: 'Faz entrada de nota via importação de XML automátizada?', type: 'boolean' },
      { id: 'pedido_compra', text: 'Emite Pedido de Compra formal para o fornecedor?', type: 'boolean' }
    ]
  },
  {
    id: 'estoque',
    name: '6. Estoque e WMS',
    description: 'Armazenagem e Logística Interna.',
    questions: [
      { id: 'multi_depositos', text: 'Possui múltiplos depósitos/almoxarifados?', type: 'boolean' },
      { id: 'rastreabilidade', text: 'Exige rastreabilidade total (Lote, Série, Validade)?', type: 'boolean' },
      { id: 'grade', text: 'Utiliza Grade (Cor/Tamanho) nos produtos?', type: 'boolean' },
      { id: 'kit', text: 'Trabalha com formação de KITs (Produtos compostos)?', type: 'boolean' },
      { id: 'etiquetas', text: 'Imprime etiquetas personalizadas?', type: 'boolean' },
      { id: 'coletor_wms', text: 'Utiliza Coletor de Dados (WMS) para separação/conferência?', type: 'boolean' }
    ]
  },
  {
    id: 'logistica',
    name: '7. Logística e Expedição',
    description: 'Transporte e entrega.',
    questions: [
      { id: 'frota_propria', text: 'Possui frota própria?', type: 'boolean' },
      { id: 'cte_mdfe', text: 'Emite CTe ou MDF-e?', type: 'boolean' },
      { id: 'romaneio', text: 'Utiliza Romaneio de Carga?', type: 'boolean' },
      { id: 'controle_expedicao', text: 'Como é feita a conferência de expedição?', type: 'text' }
    ]
  },
  {
    id: 'financeiro',
    name: '8. Financeiro e Controladoria',
    description: 'Gestão financeira.',
    questions: [
      { id: 'centro_custo', text: 'Utiliza Centro de Custo e Plano de Contas Gerencial?', type: 'boolean' },
      { id: 'conciliacao_bancaria', text: 'Utiliza API Bancária, Conciliação ou Remessa/Retorno?', type: 'text' },
      { id: 'aprovacao_pagamento', text: 'Precisa de aprovação para pagamentos (Alçada)?', type: 'boolean' },
      { id: 'dre', text: 'Analisa DRE Gerencial pelo sistema?', type: 'boolean' },
      { id: 'fluxo_caixa', text: 'Acompanha Fluxo de Caixa Diário?', type: 'boolean' },
      { id: 'cobranca', text: 'Gestão de cobrança e boletos é feita pelo sistema?', type: 'boolean' }
    ]
  },
  {
    id: 'servicos',
    name: '9. Serviços Externos / Instalação',
    description: 'Para empresas que prestam serviços externos (ex: instalação).',
    questions: [
      { id: 'contratos', text: 'Gerencia contratos de recorrência? (Disponível apenas no Debx)', type: 'boolean' },
      { id: 'ordem_servico', text: 'Controla Ordem de Serviço (OS)?', type: 'boolean' },
      { id: 'nfse', text: 'Emite Nota Fiscal de Serviço (NFS-e)?', type: 'boolean' },
      { id: 'retencao_impostos', text: 'Trata retenção de impostos (ISS, INSS, IRRF) na nota?', type: 'boolean' }
    ]
  },
  {
    id: 'infra',
    name: '10. Infraestrutura',
    description: 'Requisitos de TI.',
    questions: [
      { id: 'nuvem_local', text: 'Preferência por Nuvem (SaaS) ou Servidor Local (On-Premise)?', type: 'select', options: ['Nuvem', 'Local', 'Híbrido'] },
      { id: 'integracoes', text: 'Possui outros softwares para integrar (Força de Vendas, BI, E-commerce)?', type: 'text' }
    ]
  }
];

export const MOCK_USERS: User[] = [
  { id: 'u1', username: 'thiago.amaral', password: '123', name: 'Thiago Amaral', role: UserRole.ADMIN, avatar: 'https://ui-avatars.com/api/?name=Thiago+Amaral&background=FFD100&color=000' },
  { id: 'u2', username: 'ian.camargo', password: '123', name: 'Ian Camargo', role: UserRole.CONSULTANT, avatar: 'https://ui-avatars.com/api/?name=Ian+Camargo&background=004A99&color=fff' },
  { id: 'u3', username: 'pedro.guarnieri', password: '123', name: 'Pedro Guarnieri', role: UserRole.CONSULTANT, avatar: 'https://ui-avatars.com/api/?name=Pedro+Guarnieri&background=004A99&color=fff' },
  { id: 'u4', username: 'wesley.lima', password: '123', name: 'Wesley Lima', role: UserRole.CONSULTANT, avatar: 'https://ui-avatars.com/api/?name=Wesley+Lima&background=004A99&color=fff' },
  { id: 'u5', username: 'adriane.carvalho', password: '123', name: 'Adriane Carvalho', role: UserRole.CONSULTANT, avatar: 'https://ui-avatars.com/api/?name=Adriane+Carvalho&background=004A99&color=fff' },
  { id: 'u6', username: 'francisco.valle', password: '123', name: 'Francisco Valle', role: UserRole.CONSULTANT, avatar: 'https://ui-avatars.com/api/?name=Francisco+Valle&background=004A99&color=fff' },
  { id: 'u7', username: 'jose.roberto', password: '123', name: 'José Roberto', role: UserRole.CONSULTANT, avatar: 'https://ui-avatars.com/api/?name=Jose+Roberto&background=004A99&color=fff' },
];