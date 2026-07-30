import React, { useState, useEffect, useRef } from 'react';
import AudioRecorder from './AudioRecorder';

import { User, AnalysisData, MODULES } from '../types';
import { analyzeSDRData, generateFinalReport, calculateAdherence } from '../services/geminiService';

interface NewAnalysisProps {
    currentUser: User;
    initialData?: AnalysisData | null;
    onSaveDraft: (data: AnalysisData) => void;
    onFinalize: (data: AnalysisData) => void;
    onCancel: () => void;
}

const NewAnalysis: React.FC<NewAnalysisProps> = ({ currentUser, initialData, onSaveDraft, onFinalize, onCancel }) => {
    // --- STATE INITIALIZATION ---
    // If initialData exists (editing a draft), use it. 
    // Otherwise check localStorage for 'autosave'.
    // Otherwise use defaults.
    
    const getInitialState = (key: string, defaultVal: any) => {
        if (initialData) return initialData[key as keyof AnalysisData] || defaultVal;
        return defaultVal;
    };

    const [step, setStep] = useState<number>(() => {
        if (initialData) return 2; // Jump to form if editing
        return 1;
    });

    const [loading, setLoading] = useState(false);
    const [recalculating, setRecalculating] = useState(false);
    const analysisMode = 'SDR';

    const [clientName, setClientName] = useState(() => getInitialState('clientName', ''));
    const [cnpj, setCnpj] = useState(() => getInitialState('cnpj', ''));
    const [sdrData, setSdrData] = useState(() => getInitialState('sdrNotes', ''));
    const [industry, setIndustry] = useState(() => getInitialState('industry', ''));
    const [summary, setSummary] = useState(() => getInitialState('aiSummary', '')); // Reuse aiSummary field for summary
    const [activeModules, setActiveModules] = useState<string[]>(() => getInitialState('activeModules', []));
    const [answers, setAnswers] = useState<Record<string, any>>(() => getInitialState('answers', {}));
    
    // Auxiliary state (not necessarily persisted in AnalysisData but useful for UI)
    const [highlightedQuestionIds, setHighlightedQuestionIds] = useState<string[]>([]);
    const [hiddenQuestionIds, setHiddenQuestionIds] = useState<string[]>([]);
    const [productScores, setProductScores] = useState<Record<string, number>>({});
    
    const [showHidden, setShowHidden] = useState(false);
    const [report, setReport] = useState('');
    const [recommendedProduct, setRecommendedProduct] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<string>(() => getInitialState('recommendedProduct', ''));

    // --- AUTO-UPDATE REFS ---
    // We use refs to access the latest state inside setInterval without re-creating the interval
    const latestDataRef = useRef({ clientName, industry, answers });
    const recalculatingRef = useRef(recalculating);

    useEffect(() => {
        latestDataRef.current = { clientName, industry, answers };
    }, [clientName, industry, answers]);

    useEffect(() => {
        recalculatingRef.current = recalculating;
    }, [recalculating]);

    // --- AUTO-RECALCULATE ADHERENCE ---
    useEffect(() => {
        if (step !== 2) return;

        const intervalId = setInterval(async () => {
            // Skip if already recalculating or if critical data is missing
            if (recalculatingRef.current || !latestDataRef.current.clientName || !latestDataRef.current.industry) return;

            setRecalculating(true);
            try {
                const scores = await calculateAdherence(latestDataRef.current);
                if (Object.keys(scores).length > 0) {
                    setProductScores(scores);
                }
            } catch (error) {
                console.error("Auto-recalculate error:", error);
            } finally {
                setRecalculating(false);
            }
        }, 15000); // 15 seconds

        return () => clearInterval(intervalId);
    }, [step]);

    // --- AUTO SAVE EFFECT ---
    useEffect(() => {
        // Only autosave if the draft/form has been created/assembled (Step 2)
        if (step === 2) {
            const dataToSave = {
                step,
                clientName,
                cnpj,
                sdrNotes: sdrData,
                industry,
                aiSummary: summary,
                activeModules,
                answers,
                recommendedProduct: selectedProduct
            };
            localStorage.setItem('smartconsult_autosave', JSON.stringify(dataToSave));
        }
    }, [step, clientName, cnpj, sdrData, industry, summary, activeModules, answers, selectedProduct]);

    // --- COMPONENT UNMOUNT CLEANUP ---
    // Clears the temporary autosave when leaving the screen (unmounting)
    useEffect(() => {
        return () => {
            localStorage.removeItem('smartconsult_autosave');
        };
    }, []);

    const clearAutoSave = () => {
        localStorage.removeItem('smartconsult_autosave');
    };

    const handleAnalyzeSDR = async () => {
      if (!sdrData) return alert("Cole os dados do SDR ou grave um áudio.");
      setLoading(true);
      
      const result = await analyzeSDRData(sdrData);
      
      setClientName(result.clientName);
      if (result.cnpj) setCnpj(result.cnpj);
      setIndustry(result.industry);
      setSummary(result.summary);
      setHighlightedQuestionIds(result.highlightedQuestionIds || []);
      setHiddenQuestionIds(result.hiddenQuestionIds || []);
      setProductScores(result.productScores || {});
      
      // Merge AI answers with existing answers (if any, though usually empty at this stage)
      if (result.answers) {
          setAnswers(prev => ({ ...prev, ...result.answers }));
      }
      
      // Determine preliminary product
      if (result.productScores) {
          const bestProduct = Object.entries(result.productScores).sort(([,a], [,b]) => b - a)[0];
          if (bestProduct) setSelectedProduct(bestProduct[0]);
      }

      setLoading(false);
      setStep(2);
    };

    const handleAnswerChange = (qId: string, val: any) => {
        setAnswers(prev => ({ ...prev, [qId]: val }));
    };

    const handleLiveUpdate = (data: any) => {
        if (data.updatedFields) {
            const newAnswers = { ...answers };
            Object.entries(data.updatedFields).forEach(([key, value]) => {
                newAnswers[key] = value;
            });
            setAnswers(newAnswers);
        }
        if (data.clientName && !clientName) setClientName(data.clientName);
        if (data.detectedIndustry && !industry) setIndustry(data.detectedIndustry);
        if (data.activeModules) {
            setActiveModules(prev => Array.from(new Set([...prev, ...data.activeModules])));
        }
        if (data.productScores) {
            setProductScores(data.productScores);
            if (!selectedProduct) {
                 const bestProduct = Object.entries(data.productScores).sort(([,a], [,b]) => (b as number) - (a as number))[0];
                 if (bestProduct) setSelectedProduct(bestProduct[0]);
            }
        }
        if (data.highlightedQuestionIds) setHighlightedQuestionIds(data.highlightedQuestionIds);
    };

    const constructAnalysisObject = (status: 'Draft' | 'Completed', finalReport?: string, product?: string): AnalysisData => {
        return {
            id: initialData?.id || Date.now().toString(),
            consultantId: initialData?.consultantId || currentUser.id,
            consultantName: initialData?.consultantName || currentUser.name,
            clientName: clientName || "Cliente Sem Nome",
            cnpj: cnpj,
            industry: industry || "Geral",
            sdrNotes: sdrData,
            answers,
            activeModules,
            status: status,
            createdAt: initialData?.createdAt || new Date().toLocaleDateString(),
            aiSummary: summary,
            recommendedProduct: product || selectedProduct || recommendedProduct
        };
    };

    const handleSaveDraft = () => {
        const draft = constructAnalysisObject('Draft');
        onSaveDraft(draft);
        clearAutoSave();
        alert("Rascunho salvo com sucesso!");
        onCancel();
    };

    const validateForm = () => {
        if (!clientName) return false;
        if (!industry) return false;
        if (!cnpj) return false;
        if (!selectedProduct) return false;

        // Check if all visible questions are answered
        let allAnswered = true;
        MODULES.forEach(module => {
            const visibleQuestions = module.questions.filter(q => !hiddenQuestionIds.includes(q.id));
            visibleQuestions.forEach(q => {
                if (!answers[q.id] || answers[q.id] === '') {
                    allAnswered = false;
                }
            });
        });
        return allAnswered;
    };

    const handleRecalculateAdherence = async () => {
        setRecalculating(true);
        const scores = await calculateAdherence({
            clientName,
            industry,
            answers
        });
        
        if (Object.keys(scores).length > 0) {
            setProductScores(scores);
        }
        setRecalculating(false);
    };

    const handleGenerateReport = async () => {
      if (!validateForm()) {
          alert("Por favor, preencha todos os campos obrigatórios (Nome, CNPJ, Ramo, Sistema Indicado e todas as perguntas visíveis) antes de gerar o relatório final.");
          return;
      }

      setLoading(true);
      const dataForAI = {
        clientName,
        cnpj,
        industry,
        sdrNotes: sdrData, 
        answers,
        consultantName: currentUser.name,
        preSelectedProduct: selectedProduct
      };
      
      const result = await generateFinalReport(dataForAI);
      setReport(result.reportText);
      setRecommendedProduct(result.recommendedProduct);
      
      const finalObj = constructAnalysisObject('Completed', result.reportText, result.recommendedProduct);
      
      onFinalize(finalObj); // Save to main list
      clearAutoSave(); // Clear local storage
      
      setLoading(false);
      setStep(3);
    };

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                <head>
                    <title>Relatório - ${clientName}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
                        h1 { color: #004A99; }
                        h2 { color: #004A99; border-bottom: 2px solid #FFD100; padding-bottom: 5px; }
                        .recommendation { background: #FFD100; color: #004A99; padding: 10px; border-radius: 5px; font-weight: bold; margin-bottom: 20px; display: inline-block; }
                        .meta { margin-bottom: 30px; background: #f3f4f6; padding: 15px; border-radius: 5px; }
                        .content { line-height: 1.6; white-space: pre-wrap; }
                    </style>
                </head>
                <body>
                    <img src="https://www.zucchetti.com.br/wp-content/uploads/2021/08/Logo-Zucchetti-Horizontal-Azul.png" height="40" />
                    <h1>Diagnóstico Consultivo</h1>
                    
                    <div class="recommendation">
                        Produto Recomendado: ${recommendedProduct}
                    </div>

                    <div class="meta">
                        <p><strong>Cliente:</strong> ${clientName}</p>
                        <p><strong>Consultor:</strong> ${currentUser.name}</p>
                        <p><strong>Data:</strong> ${new Date().toLocaleDateString()}</p>
                        <p><strong>Ramo:</strong> ${industry}</p>
                    </div>
                    <div class="content">${report.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')}</div>
                </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.print();
        }
    };

    const getHighlightedQuestionTexts = () => {
        const texts: string[] = [];
        MODULES.forEach(m => {
            m.questions.forEach(q => {
                if (highlightedQuestionIds.includes(q.id)) {
                    texts.push(q.text);
                }
            });
        });
        return texts;
    };

    // --- RENDER STEPS ---

    if (step === 1) {
      return (
        <div className="max-w-3xl mx-auto bg-white dark:bg-slate-800 rounded-xl shadow-lg p-6 md:p-8 animate-fade-in border border-transparent dark:border-slate-700 transition-colors">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b dark:border-slate-700 pb-4">
                <div>
                    <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white">Nova Análise</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Identifique o cliente e gere o diagnóstico consultivo.</p>
                </div>
            </div>
            
            <p className="text-gray-500 dark:text-gray-400 mb-6">Cole a ficha completa enviada pelo SDR. A IA irá extrair o nome do cliente e os dados relevantes automaticamente.</p>
            <div className="mb-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-2 gap-2">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Ficha do SDR (Cole o texto aqui)</label>
                    <AudioRecorder onTranscriptionComplete={(text) => setSdrData(prev => prev + (prev ? '\n' : '') + text)} />
                </div>
                <textarea 
                    value={sdrData}
                    onChange={(e) => setSdrData(e.target.value)}
                    className="w-full p-3 bg-gray-50 dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded-lg h-64 focus:ring-2 focus:ring-zucchetti-blue focus:border-transparent outline-none font-mono text-sm text-gray-800 dark:text-gray-200"
                    placeholder="Ex: Empresa: Lagune Cosmetics... Origem: Inbound..."
                ></textarea>
            </div>
            <button 
                onClick={handleAnalyzeSDR}
                disabled={!sdrData || loading}
                className="w-full py-4 bg-zucchetti-blue hover:bg-blue-800 text-white font-bold rounded-lg transition-all disabled:opacity-50 flex justify-center items-center gap-2"
            >
                {loading ? (
                    <>
                    <i className="fas fa-spinner fa-spin"></i> Processando Ficha com IA...
                    </>
                ) : (
                    <>
                    <i className="fas fa-magic"></i> Extrair Dados e Gerar Ficha
                    </>
                )}
            </button>
        </div>
      );
    }

    if (step === 2) {
        const highlightedTexts = getHighlightedQuestionTexts();

        return (
            <div className="w-full max-w-[1400px] mx-auto px-4 animate-fade-in">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    
                    {/* LEFT COLUMN - Main Content */}
                    <div className="lg:col-span-3 space-y-6">
                        <div className="bg-white dark:bg-slate-800 border-l-4 border-zucchetti-blue dark:border-blue-500 p-6 rounded-xl shadow-sm transition-colors">
                            <div className="flex justify-between items-start gap-4">
                                <div className="flex-1">
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Cliente Identificado</p>
                                    <input 
                                        value={clientName} 
                                        onChange={(e) => setClientName(e.target.value)}
                                        placeholder="Nome da Empresa"
                                        className="text-2xl font-bold text-gray-800 dark:text-white border-b border-transparent hover:border-gray-300 focus:border-zucchetti-blue outline-none bg-transparent w-full transition-all"
                                    />
                                </div>
                                <div className="w-48">
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">CNPJ</p>
                                    <input 
                                        value={cnpj} 
                                        onChange={(e) => setCnpj(e.target.value)}
                                        placeholder="00.000.000/0000-00"
                                        className="text-lg font-mono font-semibold text-gray-700 dark:text-gray-300 border-b border-transparent hover:border-gray-300 focus:border-zucchetti-blue outline-none bg-transparent w-full transition-all"
                                    />
                                </div>
                                <div className="w-64">
                                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Sistema Indicado</p>
                                    <select 
                                        value={selectedProduct} 
                                        onChange={(e) => setSelectedProduct(e.target.value)}
                                        className="text-lg font-bold text-zucchetti-blue dark:text-blue-400 border-b border-transparent hover:border-gray-300 focus:border-zucchetti-blue outline-none bg-transparent w-full transition-all appearance-none"
                                    >
                                        <option value="">Selecione...</option>
                                        <option value="Mago Cloud">Mago Cloud</option>
                                        <option value="Mago Web">Mago Web</option>
                                        <option value="Mago 4">Mago 4</option>
                                        <option value="Debx">Debx</option>
                                        <option value="Softa">Softa</option>
                                    </select>
                                </div>
                                <span className="bg-zucchetti-yellow text-zucchetti-blue px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap">
                                    {industry || 'Ramo Geral'}
                                </span>
                            </div>
                            {summary && (
                                <div className="mt-4 bg-gray-50 dark:bg-slate-700 p-3 rounded text-sm text-gray-600 dark:text-gray-300">
                                    <strong>Resumo SDR (IA):</strong> {summary}
                                </div>
                            )}
                        </div>
                        
                        {highlightedTexts.length > 0 && (
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800 border border-blue-100 dark:border-slate-600 p-5 rounded-xl shadow-sm">
                                <h3 className="text-zucchetti-blue dark:text-blue-400 font-bold flex items-center gap-2 mb-3">
                                    <i className="fas fa-star text-yellow-500"></i>
                                    Perguntas Sugeridas pela IA (Prioridade)
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {highlightedTexts.map((text, idx) => (
                                        <div key={idx} className="flex items-center gap-2 text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-700 p-3 rounded-lg border border-blue-100 dark:border-slate-600 shadow-sm text-sm">
                                            <i className="fas fa-check-circle text-zucchetti-blue dark:text-blue-400 text-xs"></i>
                                            <span>{text}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        
                        {hiddenQuestionIds.length > 0 && (
                        <div className="flex justify-end">
                            <button 
                                onClick={() => setShowHidden(!showHidden)}
                                className="text-sm text-gray-500 dark:text-gray-400 hover:text-zucchetti-blue dark:hover:text-blue-400 flex items-center gap-2 transition-colors"
                            >
                                <i className={`fas ${showHidden ? 'fa-eye-slash' : 'fa-filter'}`}></i>
                                {showHidden 
                                    ? "Ocultar perguntas irrelevantes" 
                                    : `A IA ocultou ${hiddenQuestionIds.length} perguntas irrelevantes para este ramo. (Clique para ver)`}
                            </button>
                        </div>
                        )}



                        {MODULES.map(module => {
                            const visibleQuestions = module.questions.filter(q => showHidden || !hiddenQuestionIds.includes(q.id));
                            if (visibleQuestions.length === 0) return null;

                            return (
                                <div key={module.id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden border border-transparent dark:border-slate-700 transition-all hover:shadow-md">
                                    <div className="bg-gray-50 dark:bg-slate-700/50 border-b dark:border-slate-700 p-4 flex justify-between items-center">
                                        <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100">{module.name}</h3>
                                        <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-slate-700 px-2 py-1 rounded">{module.id.toUpperCase()}</span>
                                    </div>
                                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {visibleQuestions.map(q => {
                                            const isHighlighted = highlightedQuestionIds.includes(q.id);
                                            const cardClasses = `
                                                relative col-span-1 rounded-xl p-4 transition-all duration-300 group
                                                ${isHighlighted 
                                                    ? 'bg-blue-50/50 dark:bg-blue-900/20 ring-2 ring-zucchetti-blue/20 dark:ring-blue-500/30 shadow-[0_0_15px_rgba(0,74,153,0.1)] dark:shadow-[0_0_15px_rgba(0,74,153,0.3)]' 
                                                    : 'bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'}
                                            `;

                                            return (
                                                <div key={q.id} className={cardClasses}>
                                                    {isHighlighted && (
                                                        <span className="absolute -top-3 left-4 bg-gradient-to-r from-zucchetti-blue to-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md z-10 flex items-center gap-1">
                                                            <i className="fas fa-star text-yellow-300"></i> RECOMENDADA
                                                        </span>
                                                    )}
                                                    <label className={`block text-xs font-bold uppercase tracking-wide mb-2 ${isHighlighted ? 'text-zucchetti-blue dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 group-hover:text-zucchetti-blue dark:group-hover:text-blue-400 transition-colors'}`}>
                                                        {q.text}
                                                    </label>
                                                    {q.type === 'select' ? (
                                                        <div className="relative">
                                                            <select 
                                                                value={answers[q.id] || ''} 
                                                                className="w-full p-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg outline-none focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-gray-800 dark:text-white appearance-none cursor-pointer"
                                                                onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                                            >
                                                                <option value="">Selecione...</option>
                                                                {q.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                                            </select>
                                                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-400">
                                                                <i className="fas fa-chevron-down text-xs"></i>
                                                            </div>
                                                        </div>
                                                    ) : q.type === 'boolean' ? (
                                                        <div className="flex gap-2">
                                                            <button onClick={() => handleAnswerChange(q.id, "Sim")} className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${answers[q.id] === "Sim" ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 ring-2 ring-green-500/20' : 'bg-gray-50 dark:bg-slate-900 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700'}`}>Sim</button>
                                                            <button onClick={() => handleAnswerChange(q.id, "Não")} className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${answers[q.id] === "Não" ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 ring-2 ring-red-500/20' : 'bg-gray-50 dark:bg-slate-900 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700'}`}>Não</button>
                                                        </div>
                                                    ) : (
                                                        <input 
                                                            type="text" 
                                                            value={answers[q.id] || ''} 
                                                            className="w-full p-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg outline-none focus:ring-2 focus:ring-zucchetti-blue dark:focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-950 transition-all text-gray-800 dark:text-white placeholder-gray-400"
                                                            placeholder="Digite a resposta..."
                                                            onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                                        />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* RIGHT COLUMN - Sticky Sidebar */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-6 space-y-6">
                            
                            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700 p-6 transition-colors">
                                <h3 className="text-gray-800 dark:text-white font-bold mb-4 flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2">
                                        <i className="fas fa-chart-bar text-zucchetti-blue dark:text-blue-400"></i>
                                        Aderência (IA)
                                    </span>
                                    <button 
                                        onClick={handleRecalculateAdherence}
                                        disabled={recalculating}
                                        className="text-xs bg-blue-50 dark:bg-slate-700 text-zucchetti-blue dark:text-blue-400 px-2 py-1 rounded hover:bg-blue-100 dark:hover:bg-slate-600 transition-colors"
                                        title="Recalcular com base nas respostas atuais"
                                    >
                                        <i className={`fas fa-sync-alt ${recalculating ? 'fa-spin' : ''}`}></i>
                                    </button>
                                </h3>
                                
                                <div className="space-y-4">
                                    {['Mago Cloud', 'Mago Web', 'Mago 4', 'Debx', 'Softa']
                                        .map(product => {
                                            let score = productScores[product];
                                            if (product === 'Mago Web' && score === undefined) {
                                                score = productScores['Mago Cloud Multi-Empresa'] ?? 0;
                                            } else if (score === undefined) {
                                                score = 0;
                                            }
                                            return { product, score };
                                        })
                                        .sort((a, b) => b.score - a.score)
                                        .map(({ product, score }) => {
                                            const s = score as number;
                                            let barColor = 'bg-gray-300 dark:bg-slate-600';
                                            let textColor = 'text-gray-500 dark:text-gray-400';
                                            if (s >= 80) { barColor = 'bg-green-500'; textColor = 'text-green-700 dark:text-green-400'; } 
                                            else if (s >= 50) { barColor = 'bg-yellow-400'; textColor = 'text-yellow-700 dark:text-yellow-400'; }

                                            return (
                                                <div key={product}>
                                                    <div className="flex justify-between items-end mb-1">
                                                        <span className={`text-sm font-semibold ${s >= 80 ? 'text-zucchetti-blue dark:text-blue-400' : 'text-gray-600 dark:text-gray-300'}`}>{product}</span>
                                                        <span className={`text-xs font-bold ${textColor}`}>{s}%</span>
                                                    </div>
                                                    <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-2.5">
                                                        <div className={`h-2.5 rounded-full transition-all duration-1000 ease-out ${barColor} shadow-sm`} style={{ width: `${s}%` }}></div>
                                                    </div>
                                                </div>
                                            );
                                    })}
                                </div>
                            </div>

                             <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 border border-gray-100 dark:border-slate-700 space-y-3">
                                 <button 
                                    onClick={handleSaveDraft}
                                    className="w-full py-2 bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 font-bold rounded-lg transition-all flex justify-center items-center gap-2"
                                >
                                    <i className="fas fa-save"></i> Salvar Rascunho
                                </button>
                                <button 
                                    onClick={handleGenerateReport}
                                    disabled={loading}
                                    className="w-full py-3 bg-zucchetti-blue hover:bg-blue-800 text-white font-bold rounded-lg transition-all shadow-md flex justify-center items-center gap-2"
                                >
                                    {loading ? <><i className="fas fa-spinner fa-spin"></i> Gerando...</> : <>Gerar PDF Final</>}
                                </button>
                             </div>

                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Step 3 (Final Report)
    if (step === 3) {
        return (
            <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 rounded-xl shadow-lg p-6 md:p-8 animate-fade-in border border-transparent dark:border-slate-700">
                <div className="flex flex-col md:flex-row justify-between items-center mb-6 pb-6 border-b dark:border-slate-700 gap-4">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Relatório Gerado</h2>
                    <div className="flex gap-2 w-full md:w-auto">
                        <button onClick={handlePrint} className="flex-1 md:flex-none px-4 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-white rounded-lg flex items-center justify-center gap-2 transition-colors">
                            <i className="fas fa-print"></i> PDF
                        </button>
                        <button onClick={() => { 
                            setStep(1); 
                            setClientName(''); 
                            setSdrData(''); 
                            localStorage.removeItem('smartconsult_autosave');
                            onCancel(); // Go back to start
                        }} className="flex-1 md:flex-none px-4 py-2 bg-zucchetti-blue hover:bg-blue-800 text-white rounded-lg transition-colors">
                            Nova Ficha
                        </button>
                    </div>
                </div>

                {recommendedProduct && (
                    <div className="bg-zucchetti-yellow text-zucchetti-blue p-6 rounded-lg mb-6 shadow-md border-l-8 border-blue-600 flex items-center gap-4">
                        <i className="fas fa-award text-3xl"></i>
                        <div>
                            <p className="text-sm font-bold uppercase tracking-wider opacity-80">Produto Zucchetti Recomendado</p>
                            <p className="text-3xl font-extrabold">{recommendedProduct}</p>
                        </div>
                    </div>
                )}
                
                <div className="prose max-w-none bg-gray-50 dark:bg-slate-900 p-6 md:p-8 rounded-lg border dark:border-slate-700">
                    {report.split('\n').map((line, i) => (
                        <p key={i} className={`mb-2 ${line.startsWith('**') ? 'font-bold text-lg text-zucchetti-blue dark:text-blue-400 mt-4' : 'text-gray-700 dark:text-gray-300'} ${line.startsWith('#') ? 'text-2xl font-bold text-zucchetti-blue dark:text-blue-400 border-b dark:border-slate-700 pb-2 mb-4' : ''}`}>
                            {line.replace(/\*\*/g, '').replace(/#/g, '')}
                        </p>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};

export default NewAnalysis;
