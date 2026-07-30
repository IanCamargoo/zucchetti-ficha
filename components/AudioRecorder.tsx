import React, { useState, useRef } from 'react';
import { transcribeAudio } from '../services/geminiService';

interface AudioRecorderProps {
  onTranscriptionComplete: (text: string) => void;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onTranscriptionComplete }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("O seu navegador não suporta gravação de áudio.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setIsProcessing(true);
        try {
          const text = await transcribeAudio(audioBlob);
          onTranscriptionComplete(text);
        } catch (err) {
          alert("Erro ao transcrever áudio.");
        } finally {
          setIsProcessing(false);
          // Stop all tracks
          stream.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error("Error accessing microphone", err);
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        alert("Microfone não encontrado. Verifique se o dispositivo está conectado.");
      } else if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        alert("Permissão de microfone negada. Por favor, permita o acesso nas configurações do navegador.");
      } else {
        alert("Não foi possível acessar o microfone. Erro: " + (err.message || "Desconhecido"));
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {!isRecording ? (
        <button
          onClick={startRecording}
          disabled={isProcessing}
          className="flex items-center gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-full transition-colors disabled:opacity-50"
          type="button"
        >
          {isProcessing ? (
            <>
              <i className="fas fa-spinner fa-spin"></i> Processando IA...
            </>
          ) : (
            <>
              <i className="fas fa-microphone"></i> Gravar SDR (Audio)
            </>
          )}
        </button>
      ) : (
        <button
          onClick={stopRecording}
          className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-600 border border-red-200 rounded-full animate-pulse"
          type="button"
        >
          <i className="fas fa-stop"></i> Parar Gravação
        </button>
      )}
    </div>
  );
};

export default AudioRecorder;