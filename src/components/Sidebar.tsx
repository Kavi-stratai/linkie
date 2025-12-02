import React, { useState } from 'react';
import { Plus, MessageSquare, BookOpen, Layers, MoreVertical, Trash2, Edit2, BarChart2, X } from 'lucide-react';
import { UserSession } from '../types';

interface SidebarProps {
  user: any;
  sessions: UserSession[];
  currentSessionId: string | null;
  onNewSession: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
  onOpenStyleModal: () => void;
  onToggleView: (view: 'chat' | 'tracking') => void;
  currentView: 'chat' | 'tracking';
  isOpen: boolean;
  onClose: () => void; // Added onClose prop
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  user, sessions, currentSessionId, onNewSession, onSelectSession, onDeleteSession, onRenameSession, 
  onOpenStyleModal, onToggleView, currentView, isOpen, onClose 
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  // Get dynamic name from email (e.g., kavi@gmail.com -> Kavi)
  const getUserName = () => {
    if (!user || !user.email) return 'User';
    const namePart = user.email.split('@')[0];
    return namePart.charAt(0).toUpperCase() + namePart.slice(1);
  };

  const displayName = getUserName();

  const startEditing = (session: UserSession) => {
    setEditingId(session.id);
    setEditTitle(session.title);
    setMenuOpenId(null);
  };

  const saveTitle = () => {
    if (editingId && editTitle.trim()) {
      onRenameSession(editingId, editTitle);
    }
    setEditingId(null);
  };

  return (
    <>
      {/* Mobile Backdrop - Increased z-index to 40 */}
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Sidebar - Increased z-index to 50 */}
      <div className={`fixed inset-y-0 left-0 z-50 w-72 glass-dark text-gray-300 transform transition-transform duration-500 ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 flex flex-col h-full border-r border-white/5 shadow-2xl`}>
        {/* Mobile Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 md:hidden p-2 text-gray-400 hover:text-white transition-colors hover:bg-white/10 rounded-full"
        >
          <X size={20} />
        </button>

        <div className="p-6 border-b border-white/10 space-y-4">
          {/* Dynamic Header */}
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-fuchsia-600 rounded-xl flex items-center justify-center shadow-lg shrink-0">
              <Layers size={20} className="text-white" />
            </div>
            <div className="overflow-hidden">
              <h1 className="text-white font-bold text-lg leading-tight truncate">
                {displayName}'s Model
              </h1>
              <p className="text-[10px] text-gray-500 font-medium truncate">
                {displayName}'s LinkedIn Gen
              </p>
            </div>
          </div>
          
          <button onClick={() => { onNewSession(); onClose(); }} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white px-4 py-3 rounded-xl font-medium text-sm shadow-lg hover:shadow-violet-500/30 transition-all">
            <Plus size={18} /> New Session
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 scrollbar-hide space-y-1">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 px-2">Workspaces</div>
          {sessions.map((session) => (
            <div key={session.id} className="relative group">
              {editingId === session.id ? (
                <input
                  autoFocus
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={saveTitle}
                  onKeyDown={(e) => e.key === 'Enter' && saveTitle()}
                  className="w-full bg-white/10 text-white px-3 py-2 rounded-lg outline-none border border-violet-500/50"
                />
              ) : (
                <div 
                  onClick={() => { onSelectSession(session.id); onToggleView('chat'); onClose(); }}
                  className={`w-full flex items-center justify-between px-3 py-3 rounded-xl cursor-pointer transition-all ${currentSessionId === session.id && currentView === 'chat' ? 'bg-white/10 text-white border border-white/10' : 'hover:bg-white/5 text-gray-400 hover:text-gray-200'}`}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <MessageSquare size={16} />
                    <span className="truncate text-sm font-medium">{session.title}</span>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === session.id ? null : session.id); }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-opacity"
                  >
                    <MoreVertical size={14} />
                  </button>
                </div>
              )}

              {/* Context Menu */}
              {menuOpenId === session.id && (
                <div className="absolute right-0 top-10 w-32 bg-gray-900 border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
                  <button onClick={() => startEditing(session)} className="w-full flex items-center gap-2 px-4 py-2 text-xs text-gray-300 hover:bg-white/10 hover:text-white">
                    <Edit2 size={12} /> Rename
                  </button>
                  <button onClick={() => onDeleteSession(session.id)} className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-400 hover:bg-red-500/10 hover:text-red-300">
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-white/10 bg-black/20 space-y-2">
           <button 
              onClick={() => { onToggleView('tracking'); onClose(); }}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${currentView === 'tracking' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <BarChart2 size={18} />
              <span className="text-sm font-medium">Analytics</span>
           </button>
           
           <button 
              onClick={() => { onOpenStyleModal(); onClose(); }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all"
            >
              <BookOpen size={18} />
              <span className="text-sm font-medium">Train Style</span>
           </button>
        </div>
      </div>
    </>
  );
};