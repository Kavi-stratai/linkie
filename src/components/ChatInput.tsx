import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Mic, MicOff } from 'lucide-react';

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled: boolean;
  placeholder: string;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, disabled, placeholder }) => {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Initialize Speech Recognition if supported
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Voice input is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (text.trim() && !disabled) {
      onSend(text.trim());
      setText('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [text]);

  return (
    <div className="relative group">
      <div className={`bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg rounded-2xl px-4 py-3 flex items-end gap-2 focus-within:ring-2 focus-within:ring-violet-500/20 transition-all duration-300 ${isListening ? 'ring-2 ring-fuchsia-400/50' : ''}`}>
        
        {/* Voice Button */}
        <button
          onClick={toggleListening}
          className={`p-2 rounded-xl mb-0.5 flex-shrink-0 transition-all duration-300 ${
            isListening 
              ? 'bg-fuchsia-50 text-fuchsia-500 animate-pulse-ring scale-110' 
              : 'text-gray-400 hover:text-fuchsia-600 hover:bg-fuchsia-50 hover:scale-110 hover:-rotate-6'
          }`}
          title="Voice Input"
        >
          {isListening ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? "Listening..." : placeholder}
          disabled={disabled}
          rows={1}
          className="w-full resize-none outline-none text-gray-700 bg-transparent placeholder:text-gray-400 max-h-[150px] py-2 leading-relaxed"
          style={{ overflowY: text.length > 100 ? 'auto' : 'hidden' }}
        />
        
        <button
          onClick={() => handleSubmit()}
          disabled={!text.trim() || disabled}
          className={`p-2 rounded-xl mb-0.5 transition-all duration-300 transform ${
            !text.trim() || disabled
              ? 'bg-gray-100 text-gray-300 cursor-not-allowed scale-95'
              : 'bg-gradient-to-tr from-violet-600 to-fuchsia-600 text-white hover:shadow-lg hover:shadow-violet-500/30 scale-100 active:scale-95'
          }`}
        >
          {disabled ? (
             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <ArrowUp size={20} strokeWidth={2.5} />
          )}
        </button>
      </div>
    </div>
  );
};