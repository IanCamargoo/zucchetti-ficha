import React, { useState, useRef, useEffect } from 'react';
import { transcribeAudio, analyzeLiveMeeting } from '../services/geminiService';

interface LiveMeetingModeProps {
  onUpdateData: (data: any) => void;
  currentData: any;
}

const LiveMeetingMode: React.FC<LiveMeetingModeProps> = ({ onUpdateData, currentData }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState(''); // New state for manual input
  const [suggestedQuestion, setSuggestedQuestion] = useState('Aguardando dados ou áudio...');
  const [lastAnalysis, setLastAnalysis] = useState('Pronto para iniciar.');
  const [productSuggestion, setProductSuggestion] = useState<string>('');
  
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  // Function to process manual input
  const handleManualSubmit = async () => {
    if (!manualInput.trim()) return;

    setIsProcessing(true);
    setLastAnalysis("Processando sua nota...");

    // Send manual input as priority context along with any existing transcript
    const analysis = await analyzeLiveMeeting(transcript, currentData, manualInput);
    
    if (analysis.suggestedQuestion) {
        setSuggestedQuestion(analysis.suggestedQuestion);
    }
    if (analysis.preliminaryProductSuggestion) {
        setProductSuggestion(analysis.preliminaryProductSuggestion);
    }
    if (analysis.updatedFields && Object.keys(analysis.updatedFields).length > 0) {
        onUpdateData(analysis);
    }

    setLastAnalysis("Atualizado com nota manual.");
    setManualInput(''); // Clear input after sending
    setIsProcessing(false);
  };

  const startMeeting = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      alert("O seu navegador não suporta compartilhamento de tela.");
      return;
    }

    try {
      alert("⚠️ IMPORTANTE PARA CAPTURAR O TEAMS:\n\n1. Na janela que vai abrir, clique na aba 'Tela Inteira' ou 'Janela'.\n2. MARQUE a opção 'Compartilhar áudio do sistema' (Share system audio).\n\nSem isso, o sistema não ouvirá a reunião!");
      
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: true, 
        audio: true 
      });

      streamRef.current = stream;
      
      if (stream.getAudioTracks().length === 0) {
        alert("Áudio do sistema não detectado. Por favor, pare e inicie novamente marcando 'Compartilhar áudio'.");
        stream.getTracks().forEach(t => t.stop());
        return;
      }

      setIsRecording(true);
      setSuggestedQuestion("Ouvindo reunião...");

      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = async (e) => {
        if (e.data.size > 0) {
          const chunkText = await transcribeAudio(e.data);
          
          if (chunkText.trim()) {
            const newTranscript = transcript + " " + chunkText;
            setTranscript(prev => prev + " " + chunkText);
            
            // Analyze regularly based on audio
            setLastAnalysis("Analisando áudio...");
            const analysis = await analyzeLiveMeeting(newTranscript, currentData, ""); // Empty manual note for auto-loops
            
            if (analysis.suggestedQuestion) setSuggestedQuestion(analysis.suggestedQuestion);
            if (analysis.preliminaryProductSuggestion) setProductSuggestion(analysis.preliminaryProductSuggestion);
            if (analysis.updatedFields) onUpdateData(analysis);
            
            setLastAnalysis("Dados atualizados via áudio.");
          }
        }
      };

      mediaRecorder.start(10000); 

      stream.getVideoTracks()[0].onended = () => {
        stopMeeting();
      };

    } catch (err: any) {
      console.error("Error sharing screen:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        alert("Compartilhamento de tela cancelado ou permissão negada.");
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        alert("Nenhum dispositivo de captura encontrado.");
      } else {
        alert("Erro ao iniciar captura: " + (err.message || "Desconhecido"));
      }
    }
  };

  const stopMeeting = () => {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    setIsRecording(false);
  };

  useEffect(() => {
    return () => stopMeeting();
  }, []);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg overflow-hidden border border-gray-200 dark:border-slate-700 transition-colors">
      {/* Header */}
      <div className={`p-6 ${isRecording ? 'bg-red-50 dark:bg-red-900/20' : 'bg-gray-50 dark:bg-slate-700/50'} border-b dark:border-slate-700 flex justify-between items-center transition-colors`}>
        <div>
            <h3 className="font-bold text-lg text-gray-800 dark:text-white flex items-center gap-2">
                {isRecording ? <i className="fas fa-circle text-red-600 animate-pulse text-xs"></i> : <i className="fas fa-headset text-zucchetti-blue dark:text-blue-400"></i>}
                Modo Copiloto (Híbrido)
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
                {isRecording ? 'Ouvindo e analisando...' : 'Use o áudio ou digite manualmente para ser mais assertivo.'}
            </p>
        </div>
        
        {!isRecording ? (
             <button 
                onClick={startMeeting}
                className="px-6 py-2 bg-zucchetti-blue hover:bg-blue-800 text-white font-bold rounded-full transition-all flex items-center gap-2 shadow-md"
             >
                <i className="fas fa-play"></i> Iniciar Escuta
             </button>
        ) : (
            <button 
                onClick={stopMeeting}
                className="px-6 py-2 bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 font-bold rounded-full hover:bg-red-50 dark:hover:bg-red-900/30 transition-all flex items-center gap-2"
            >
                <i className="fas fa-stop"></i> Parar Escuta
            </button>
        )}
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
         
         {/* Left Column: Input Methods */}
         <div className="flex flex-col gap-4">
            
            {/* Manual Input Area (Assertive) */}
            <div className="bg-white dark:bg-slate-900 border-2 border-zucchetti-blue/20 dark:border-blue-500/20 rounded-lg p-3 shadow-sm focus-within:border-zucchetti-blue dark:focus-within:border-blue-500 transition-colors">
                <label className="block text-xs font-bold text-zucchetti-blue dark:text-blue-400 mb-1 uppercase">
                    <i className="fas fa-keyboard mr-1"></i> Inserir Nota Manual (Prioridade Alta)
                </label>
                <textarea 
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="Ex: Cliente tem 500 funcionários. O problema é fiscal. Usam SAP."
                    className="w-full text-sm p-2 outline-none resize-none h-20 bg-transparent text-gray-700 dark:text-gray-300 placeholder-gray-400"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleManualSubmit();
                        }
                    }}
                />
                <div className="flex justify-between items-center mt-2 border-t dark:border-slate-700 pt-2">
                    <span className="text-xs text-gray-400">Pressione Enter para enviar</span>
                    <button 
                        onClick={handleManualSubmit}
                        disabled={!manualInput.trim() || isProcessing}
                        className="bg-zucchetti-blue text-white px-4 py-1 rounded text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                        {isProcessing ? <i className="fas fa-spinner fa-spin"></i> : <><i className="fas fa-paper-plane mr-1"></i> Atualizar IA</>}
                    </button>
                </div>
            </div>

            {/* Transcription Log */}
            <div className="bg-gray-50 dark:bg-slate-900 rounded-lg p-4 h-40 overflow-y-auto border dark:border-slate-700">
                <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Histórico Transcrito</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap leading-relaxed">
                    {transcript || "Nenhuma transcrição de áudio ainda..."}
                </p>
            </div>
         </div>

         {/* Right: AI Insights */}
         <div className="flex flex-col gap-4">
            
            {/* Suggested Question Card */}
            <div className="bg-gradient-to-r from-zucchetti-blue to-blue-600 dark:from-slate-800 dark:to-slate-900 rounded-xl p-5 text-white shadow-md transform transition-all h-full border border-transparent dark:border-slate-700">
                <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold bg-white/20 px-2 py-1 rounded text-yellow-300">
                        <i className="fas fa-lightbulb mr-1"></i> Sugestão SPIN
                    </span>
                    {productSuggestion && (
                         <span className="text-xs font-bold bg-white/20 px-2 py-1 rounded text-white animate-pulse">
                            <i className="fas fa-box-open mr-1"></i> {productSuggestion}
                        </span>
                    )}
                </div>
                <p className="text-xl font-medium leading-snug">
                    "{suggestedQuestion}"
                </p>
                <div className="mt-auto pt-4 flex items-center gap-2 opacity-70 text-xs">
                    <i className="fas fa-robot"></i>
                    <span>{lastAnalysis}</span>
                </div>
            </div>

         </div>
      </div>
    </div>
  );
};

export default LiveMeetingMode;