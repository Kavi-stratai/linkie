import React, { useState } from 'react';
import { X, Plus, BookOpen } from 'lucide-react';
import { ReferencePost } from '../types';

interface StyleModalProps {
  isOpen: boolean;
  onClose: () => void;
  referencePosts: ReferencePost[];
  onAddPost: (content: string) => Promise<void>;
}

export const StyleModal: React.FC<StyleModalProps> = ({ isOpen, onClose, referencePosts, onAddPost }) => {
  const [newPost, setNewPost] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!newPost.trim()) return;
    setIsSubmitting(true);
    await onAddPost(newPost);
    setNewPost('');
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl animate-scale-in relative z-10 overflow-hidden">
        
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-white/50 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="bg-violet-50 p-3 rounded-xl">
               <BookOpen size={22} className="text-violet-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 tracking-tight">Style Training</h2>
              <p className="text-xs text-gray-500 font-medium">Teach the AI your unique voice</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-gray-50/50 space-y-8">
          
          <div className="space-y-3">
             <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs">1</span>
                Add a High-Performing Post
             </label>
             <div className="bg-white p-1 rounded-2xl border border-gray-200 shadow-sm focus-within:ring-2 focus-within:ring-violet-500/20 focus-within:border-violet-300 transition-all duration-300">
                <textarea
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                  placeholder="Paste your best content here... The AI will analyze tone, structure, and formatting."
                  className="w-full p-4 border-none rounded-xl text-sm outline-none min-h-[140px] resize-none text-gray-700 placeholder:text-gray-400"
                />
                <div className="px-4 pb-3 flex justify-end border-t border-gray-50 pt-3">
                   <button
                    onClick={handleSubmit}
                    disabled={!newPost.trim() || isSubmitting}
                    className="flex items-center gap-2 bg-violet-900 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-black transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-violet-900/10"
                  >
                    {isSubmitting ? 'Analyzing...' : (
                      <>
                        <Plus size={16} /> Save Example
                      </>
                    )}
                  </button>
                </div>
             </div>
          </div>

          <div className="space-y-4">
             <div className="flex items-center justify-between px-1">
               <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-xs">2</span>
                  Your Knowledge Base
               </label>
               <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                 {referencePosts.length} examples
               </span>
             </div>
            
            {referencePosts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-2xl border border-dashed border-gray-300">
                <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                  <BookOpen size={20} className="text-gray-300" />
                </div>
                <p className="text-gray-500 text-sm font-medium">No style examples yet</p>
                <p className="text-gray-400 text-xs mt-1">Paste a post above to get started</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {referencePosts.map((post) => (
                  <div key={post.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group">
                    <p className="text-sm text-gray-600 line-clamp-3 whitespace-pre-wrap leading-relaxed">
                      {post.content}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-gray-50 pt-3">
                      <span className="text-[10px] text-gray-400 font-medium bg-gray-50 px-2 py-1 rounded-full uppercase tracking-wide">
                         Added {new Date(post.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};