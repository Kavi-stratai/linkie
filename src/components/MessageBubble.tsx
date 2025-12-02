import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { User, Bot, Sparkles, Image as ImageIcon, FileText, Volume2, StopCircle, Edit2, Check, X, Copy } from 'lucide-react';
import { ChatMessage } from '../types';

interface MessageBubbleProps {
  message: ChatMessage;
  onEdit?: (id: string, newContent: string) => void; // New prop for editing
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onEdit }) => {
  const isUser = message.role === 'user';
  const isOutline = message.type === 'outline';
  const isTrends = message.type === 'trends';
  const isDraft = message.type === 'final_post';
  
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);

  // Sync state if message content updates externally
  useEffect(() => {
    setEditContent(message.content);
  }, [message.content]);

  const handleSpeak = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(message.content);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Samantha'));
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  const handleSave = () => {
    if (onEdit && editContent !== message.content) {
      onEdit(message.id, editContent);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  // Allow editing for Assistant messages that are Research, Outline, or Draft
  const canEdit = !isUser && (isOutline || isTrends || isDraft) && onEdit;

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} mb-8 group animate-fade-in-up`}>
      <div className={`flex max-w-[90%] md:max-w-[80%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-4 w-full`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg transform transition-transform duration-500 ${
          isUser 
            ? 'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white' 
            : 'bg-white text-violet-600 border border-violet-100'
        }`}>
          {isUser ? <User size={18} /> : <Bot size={18} />}
        </div>

        {/* Bubble */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} min-w-0 w-full`}>
          <div className={`relative px-6 py-5 rounded-2xl text-sm md:text-base leading-relaxed break-words w-full shadow-sm transition-all duration-300 ${
            isUser 
              ? 'bg-gradient-to-br from-violet-600 via-purple-700 to-fuchsia-700 text-white rounded-tr-none shadow-violet-500/20 border border-violet-500/50' 
              : isOutline 
                ? 'bg-white/80 backdrop-blur-md border-l-4 border-l-fuchsia-500 border border-gray-100/50 rounded-tl-none' 
                : 'bg-white/90 backdrop-blur-sm border border-white/60 text-gray-800 rounded-tl-none shadow-gray-200/50'
          }`}>
            
            {/* Header Labels */}
            {!isEditing && message.type === 'trends' && (
              <div className="flex items-center gap-2 mb-3 text-fuchsia-600 font-semibold text-xs uppercase tracking-wider border-b border-fuchsia-100/50 pb-2">
                <Sparkles size={14} className="animate-pulse" /> <span>Market Intelligence</span>
              </div>
            )}
            
            {!isEditing && message.type === 'outline' && (
              <div className="flex items-center gap-2 mb-4 text-violet-600 font-bold text-xs uppercase tracking-wider border-b border-violet-100/50 pb-2">
                <FileText size={14} /> <span>Strategic Blueprint</span>
              </div>
            )}

            {/* Content Area */}
            {isEditing ? (
              <div className="w-full">
                <textarea 
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full h-64 p-3 bg-gray-50 border border-violet-200 rounded-xl outline-none focus:ring-2 focus:ring-violet-500/20 text-gray-800 font-mono text-sm resize-y"
                  autoFocus
                />
                <div className="flex justify-end gap-2 mt-3">
                  <button onClick={handleCancel} className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
                    <X size={14} /> Cancel
                  </button>
                  <button onClick={handleSave} className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-violet-600 text-white hover:bg-violet-700 rounded-lg shadow-sm transition-all">
                    <Check size={14} /> Save Changes
                  </button>
                </div>
              </div>
            ) : (
              // Display Mode
              <>
                {message.type === 'image' && message.metadata?.imageUrl ? (
                  <div className="mb-2">
                    <div className="flex items-center gap-2 mb-2 text-violet-600 font-semibold text-xs uppercase tracking-wider">
                      <ImageIcon size={14} /> <span>Generated Asset</span>
                    </div>
                    <div className="rounded-xl overflow-hidden shadow-lg border border-gray-100 group-hover:shadow-xl transition-all duration-500">
                      <img src={message.metadata.imageUrl} alt="Generated content" className="w-full h-auto" />
                    </div>
                  </div>
                ) : (
                  <div className={`markdown-content ${isUser ? 'text-white/95' : 'text-slate-800'} ${isOutline ? 'prose prose-sm max-w-none' : ''}`}>
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                )}
              </>
            )}

            {/* Sources (Only show if not editing) */}
            {!isEditing && message.metadata?.sources && message.metadata.sources.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-100/50">
                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold mb-2">Verified Sources</p>
                <div className="flex flex-wrap gap-2">
                  {message.metadata.sources.map((src: string, i: number) => (
                    <a key={i} href={src} target="_blank" rel="noopener noreferrer" className="text-xs bg-gray-50 text-gray-600 px-2 py-1 rounded-md border border-gray-200 truncate max-w-[150px]">
                      {new URL(src).hostname}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Action Footer */}
          <div className="flex items-center justify-between w-full mt-1 px-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
             <span className="text-xs text-gray-400">
              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            
            {!isUser && !isEditing && (
              <div className="flex items-center gap-1">
                {canEdit && (
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="p-1.5 rounded-full text-gray-400 hover:bg-white hover:text-violet-600 hover:shadow-sm transition-all"
                    title="Edit Content"
                  >
                    <Edit2 size={14} />
                  </button>
                )}
                <button 
                  onClick={() => navigator.clipboard.writeText(message.content)}
                  className="p-1.5 rounded-full text-gray-400 hover:bg-white hover:text-violet-600 hover:shadow-sm transition-all"
                  title="Copy Text"
                >
                  <Copy size={14} />
                </button>
                <button 
                  onClick={handleSpeak}
                  className={`p-1.5 rounded-full transition-colors ${isSpeaking ? 'bg-violet-100 text-violet-600' : 'text-gray-400 hover:bg-white hover:text-violet-600 hover:shadow-sm'}`}
                  title="Read Aloud"
                >
                  {isSpeaking ? <StopCircle size={14} /> : <Volume2 size={14} />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};