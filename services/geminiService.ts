import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisModule, MODULES } from "../types";

const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper for audio conversion
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:audio/wav;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const transcribeAudio = async (audioBlob: Blob): Promise<string> => {
  if (!apiKey) throw new Error("API Key missing");
  
  try {
    const base64Audio = await blobToBase64(audioBlob);
    
    // Using gemini-flash-latest (highly stable and fast) for transcription/audio tasks
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: audioBlob.type || 'audio/webm',
              data: base64Audio
            }
          },
          {
            text: "Transcreva este áudio em português do Brasil. Se não houver fala clara, retorne vazio. Foco no contexto de negócios e termos técnicos de ERP."
          }
        ]
      }
    });

    return response.text || "";
  } catch (error) {
    console.error("Transcription error:", error);
    return ""; // Return empty string on silence/error to avoid breaking the loop
  }
};

const ZUCCHETTI_CONTEXT = `
CONTEXTO DE PRODUTOS ZUCCHETTI (Para recomendação):
1. Mago Cloud:
   - Somente para 1 CNPJ.
   - Módulos: Cadastros, Financeiro (Remessa/Retorno Nativo; API e Conciliação são módulos à parte), Compras e Vendas, Estoque, Nota Fiscal, Produção (Bloco K, C, H).
   - NÃO TEM: Sped Contribuições (só no Debx), PDV (só no Softa e Debx).
   - Público: Pequeno e médio porte.
   - Infra: 100% Web (SaaS), não instala em servidor.
   - Customização: Não cria telas/campos, apenas edita impressos.
   - Integração: Possui integração com Força de Vendas (App).

2. Mago Web:
   - Tudo do Mago Cloud, mas controla mais de 1 CNPJ.
   - Limitação: Sem relatório consolidado entre CNPJs.
   - Custo: Mais acessível que Mago 4.

3. Mago 4:
   - Tudo do Mago Cloud + Controle de múltiplos CNPJs COM relatórios consolidados.
   - Infra: Híbrida (Pode ser instalado em servidor local ou nuvem privada/parceira).
   - Diferenciais: E-commerce.
   - Limitação: Não conecta nativamente com Marketplace (só Debx).
   - Customização: Permite criar telas, campos e relatórios (SDK).
   - Custo: Investimento é aprox. o dobro do Mago Cloud.
   - Ideal para: Indústrias complexas, manufatura pesada (PCP), Lucro Real.

4. Debx:
   - Foco: Varejo, Distribuição, Marketplace.
   - Diferenciais: Sped Contribuições, PDV nativo, Gestão de Contratos de Recorrência, Contabilidade Interna e RH (Folha de Pagamento).

5. Softa:
   - Solução específica (validar nicho), possui PDV.

DIRETRIZES DE FILTRAGEM (SMART FILTER):
- Oculte perguntas irrelevantes ao ramo (Ex: Grade de Cor para Indústria).

DIRETRIZES DE DESTAQUE (HIGHLIGHTS):
- Selecione perguntas CRÍTICAS que definem a venda para este cliente específico.
- Exemplo Indústria: Destaque 'engenharia_produtos', 'bloco_k', 'custo_industrial'.
- Exemplo Varejo: Destaque 'pdv', 'grade', 'conciliacao_bancaria'.

REGRAS DE OURO PARA RECOMENDAÇÃO:
1. ORÇAMENTO (BUDGET): Se o cliente tiver budget baixo/médio (ex: R$200 a R$600), EVITE Mago 4 (cujo investimento é o dobro). Priorize Mago Cloud ou Mago Web, a menos que haja um impedimento técnico bloqueante (ex: Lucro Real obrigatório, Produção muito complexa que o Cloud não atenda).
2. VENDEDORES EXTERNOS: Se o cliente tem vendedores externos e 1 CNPJ, Mago Cloud atende perfeitamente (com integração ao App de Força de Vendas). Não force Mago 4 só por isso.
3. INDÚSTRIA / PCP BÁSICO: Se for indústria leve ou alimentícia (receitas, lotes, validade, Bloco K) com 1 CNPJ e Simples Nacional, o Mago Cloud atende perfeitamente. Mago 4 deve ser indicado apenas para manufatura pesada, Lucro Real ou múltiplos CNPJs com consolidação.
4. SERVIÇOS: O módulo de serviços é focado em serviços externos (instalação/manutenção).
5. CONTRATOS: Gestão de contratos de recorrência é exclusiva do Debx (entre os Magos).
6. CONTABILIDADE E RH INTERNO: Se o cliente EXIGE fazer a Contabilidade e o RH (Folha de Pagamento) internamente DENTRO do próprio ERP, a ÚNICA opção que atende é o Debx. Mago Cloud e Mago 4 NÃO possuem esses módulos. (Atenção: valide se ele realmente quer fazer no ERP ou se apenas tem a equipe interna que usa sistemas de terceiros como Domínio/Alterdata).
`;

// Extract all available question IDs and Texts for the prompt context
const QUESTIONS_CONTEXT = MODULES.flatMap(m => m.questions.map(q => `- ${q.id}: ${q.text}`)).join('\n');

export const analyzeLiveMeeting = async (transcript: string, currentData: any, manualNotes: string = ""): Promise<{ 
    updatedFields: Record<string, any>; 
    suggestedQuestion: string;
    detectedIndustry: string;
    clientName?: string;
    activeModules?: string[];
    preliminaryProductSuggestion?: string;
    productScores?: Record<string, number>;
    highlightedQuestionIds?: string[];
}> => {
    if (!apiKey) return { updatedFields: {}, suggestedQuestion: "", detectedIndustry: "" };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-flash-latest', 
            contents: `
                TRANSCRICAO_AUDIO: "${transcript}"
                NOTAS_MANUAIS_CONSULTOR: "${manualNotes}"
                DADOS_ATUAIS: ${JSON.stringify(currentData)}
                
                PERGUNTAS DISPONÍVEIS NA RETAGUARDA (IDs e Textos):
                ${QUESTIONS_CONTEXT}
                
                Por favor, analise a interação e devolva estritamente o JSON requisitado de forma extremamente concisa, rápida e precisa.
            `,
            config: {
                systemInstruction: `Você é um Consultor Sênior e Arquiteto de Soluções da Zucchetti. Analise a reunião e o histórico em tempo real.
                ${ZUCCHETTI_CONTEXT}
                Configure 'updatedFields' preenchendo apenas perguntas com respostas explícitas.
                Gere uma (1) pergunta de SPIN Selling curta e direta.`,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        updatedFields: { 
                            type: Type.ARRAY, 
                            description: "Lista contendo as chaves (questionId) e valores extraídos na conversa.",
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    questionId: { type: Type.STRING },
                                    value: { type: Type.STRING }
                                },
                                required: ["questionId", "value"]
                            }
                        },
                        suggestedQuestion: { type: Type.STRING },
                        detectedIndustry: { type: Type.STRING },
                        clientName: { type: Type.STRING },
                        activeModules: { type: Type.ARRAY, items: { type: Type.STRING } },
                        preliminaryProductSuggestion: { type: Type.STRING },
                        productScores: { 
                            type: Type.OBJECT, 
                            properties: {
                                "Mago Cloud": { type: Type.NUMBER },
                                "Mago Web": { type: Type.NUMBER },
                                "Mago 4": { type: Type.NUMBER },
                                "Debx": { type: Type.NUMBER },
                                "Softa": { type: Type.NUMBER }
                            } 
                        },
                        highlightedQuestionIds: { type: Type.ARRAY, items: { type: Type.STRING } }
                    },
                    required: ["updatedFields", "suggestedQuestion", "detectedIndustry", "productScores"]
                }
            }
        });

        const json = JSON.parse(response.text || '{}');
        const updatedFieldsObj: Record<string, any> = {};
        if (Array.isArray(json.updatedFields)) {
            json.updatedFields.forEach((item: any) => {
                if (item && item.questionId && item.value !== undefined && item.value !== null) {
                    updatedFieldsObj[item.questionId] = item.value;
                }
            });
        } else if (typeof json.updatedFields === 'object' && json.updatedFields !== null) {
            Object.entries(json.updatedFields).forEach(([k, v]) => {
                updatedFieldsObj[k] = v;
            });
        }

        return {
            updatedFields: updatedFieldsObj,
            suggestedQuestion: json.suggestedQuestion || "",
            detectedIndustry: json.detectedIndustry || "",
            clientName: json.clientName,
            activeModules: json.activeModules,
            preliminaryProductSuggestion: json.preliminaryProductSuggestion,
            productScores: json.productScores,
            highlightedQuestionIds: json.highlightedQuestionIds
        };
    } catch (error) {
        console.error("Live analysis error", error);
        return { updatedFields: {}, suggestedQuestion: "", detectedIndustry: "" };
    }
}

export const analyzeSDRData = async (sdrText: string): Promise<{ 
    clientName: string; 
    industry: string; 
    cnpj?: string;
    summary: string; 
    highlightedQuestionIds: string[]; // IDs to highlight (Priority)
    hiddenQuestionIds: string[]; // IDs to hide (Irrelevant)
    productScores: Record<string, number>; // Product suitability scores
    answers: Record<string, any>; // Extracted answers
}> => {
  if (!apiKey) return { 
      clientName: 'Cliente Desconhecido', 
      industry: 'Geral', 
      summary: sdrText, 
      highlightedQuestionIds: [],
      hiddenQuestionIds: [],
      productScores: {},
      answers: {}
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: `
        Analise a seguinte Ficha de SDR do cliente:
        Ficha: "${sdrText}"
        
        PERGUNTAS DISPONÍVEIS NA RETAGUARDA (IDs):
        ${QUESTIONS_CONTEXT}
      `,
      config: {
        systemInstruction: `Você é um Arquiteto de Soluções Zucchetti especialista em analisar fichas de SDR e mapear respostas para perguntas específicas.
        ${ZUCCHETTI_CONTEXT}
        Mapeie apenas informações que estão respondidas clara e objetivamente na Ficha do SDR.`,
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                clientName: { type: Type.STRING, description: "Nome da empresa do cliente." },
                industry: { type: Type.STRING, description: "Ramo de atividade detectado (ex: Varejo, Indústria, etc.)." },
                cnpj: { type: Type.STRING, description: "CNPJ se encontrado." },
                summary: { type: Type.STRING, description: "Um resumo executivo muito curto e objetivo (máximo 30 palavras)." },
                answers: { 
                    type: Type.ARRAY, 
                    description: "Lista de perguntas respondidas. APENAS inclua as que o texto responde de forma explícita.",
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            questionId: { type: Type.STRING },
                            value: { type: Type.STRING }
                        },
                        required: ["questionId", "value"]
                    }
                },
                highlightedQuestionIds: { type: Type.ARRAY, items: { type: Type.STRING }, description: "IDs de 3 a 5 perguntas críticas para esta venda." },
                hiddenQuestionIds: { type: Type.ARRAY, items: { type: Type.STRING }, description: "IDs de perguntas irrelevantes para este ramo." },
                productScores: { 
                    type: Type.OBJECT, 
                    properties: {
                        "Mago Cloud": { type: Type.NUMBER },
                        "Mago Web": { type: Type.NUMBER },
                        "Mago 4": { type: Type.NUMBER },
                        "Debx": { type: Type.NUMBER },
                        "Softa": { type: Type.NUMBER }
                    } 
                }
            },
            required: ["clientName", "industry", "summary", "answers", "highlightedQuestionIds", "hiddenQuestionIds", "productScores"]
        }
      }
    });

    const json = JSON.parse(response.text || '{}');
    const answersObj: Record<string, any> = {};
    if (Array.isArray(json.answers)) {
        json.answers.forEach((item: any) => {
            if (item && item.questionId && item.value !== undefined && item.value !== null) {
                answersObj[item.questionId] = item.value;
            }
        });
    } else if (typeof json.answers === 'object' && json.answers !== null) {
        Object.entries(json.answers).forEach(([k, v]) => {
            answersObj[k] = v;
        });
    }

    return {
      clientName: json.clientName || 'Cliente Identificado pela IA',
      industry: json.industry || 'Não identificado',
      cnpj: json.cnpj,
      summary: json.summary || '',
      highlightedQuestionIds: json.highlightedQuestionIds || [],
      hiddenQuestionIds: json.hiddenQuestionIds || [],
      productScores: json.productScores || {},
      answers: answersObj
    };

  } catch (error) {
    console.error("Analysis error:", error);
    return { 
        clientName: '', 
        industry: 'Erro na análise', 
        summary: '', 
        highlightedQuestionIds: [],
        hiddenQuestionIds: [],
        productScores: {},
        answers: {}
    };
  }
};

export const calculateAdherence = async (data: any): Promise<Record<string, number>> => {
    if (!apiKey) return {};

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-flash-latest',
            contents: `
                Analise os dados e recalculte a aderência dos produtos.
                
                DADOS DO CLIENTE:
                Cliente: ${data.clientName}
                Ramo: ${data.industry}
                Respostas Técnicas: ${JSON.stringify(data.answers)}
                
                Develva o JSON contendo os scores recalculados de 0 a 100 de forma concisa e rápida.
            `,
            config: {
                systemInstruction: `Você é um Especialista de Produtos Zucchetti. Recalcule as pontuações de aderência com base nos dados.
                ${ZUCCHETTI_CONTEXT}`,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        productScores: { 
                            type: Type.OBJECT, 
                            properties: {
                                "Mago Cloud": { type: Type.NUMBER },
                                "Mago Web": { type: Type.NUMBER },
                                "Mago 4": { type: Type.NUMBER },
                                "Debx": { type: Type.NUMBER },
                                "Softa": { type: Type.NUMBER }
                            } 
                        }
                    },
                    required: ["productScores"]
                }
            }
        });

        const json = JSON.parse(response.text || '{}');
        return json.productScores || {};
    } catch (error) {
        console.error("Adherence calculation error:", error);
        return {};
    }
};

export const generateFinalReport = async (data: any): Promise<{ reportText: string, recommendedProduct: string }> => {
    if (!apiKey) return { reportText: "API Key missing.", recommendedProduct: "N/A" };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-flash-latest',
            contents: `
                Gere o diagnóstico consultivo final e a recomendação do produto ideal.
                
                Dados do Cliente:
                Cliente: ${data.clientName}
                CNPJ: ${data.cnpj || "Não informado"}
                Ramo: ${data.industry}
                Produto Pré-Selecionado pelo Consultor: ${data.preSelectedProduct || "Nenhum (Defina você)"}
                Notas SDR/Reunião: ${data.sdrNotes}
                Respostas Técnicas: ${JSON.stringify(data.answers, null, 2)}
                
                Devolva o JSON nos campos requisitados de forma rápida.
            `,
            config: {
                systemInstruction: `Você é um Especialista de Produtos Zucchetti.
                ${ZUCCHETTI_CONTEXT}
                Indique o recommendedProduct e escreva em reportText um texto consultivo detalhado e qualificado em formato Markdown seguindo esta estrutura exata:
                # Diagnóstico Comercial Zucchetti
                ## Resumo Executivo
                ## Análise de Dores (SPIN)
                ## Recomendação Técnica: [Nome do Produto indicado]
                ## Próximos Passos`,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        recommendedProduct: { type: Type.STRING },
                        reportText: { type: Type.STRING }
                    },
                    required: ["recommendedProduct", "reportText"]
                }
            }
        });
        
        const json = JSON.parse(response.text || '{}');
        return {
            reportText: json.reportText || "Erro ao gerar texto.",
            recommendedProduct: json.recommendedProduct || "Em análise"
        };
    } catch (error) {
        console.error("Report generation error:", error);
        return { reportText: "Erro na IA.", recommendedProduct: "Erro" };
    }
}
