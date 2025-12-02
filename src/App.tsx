import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import JSZip from 'jszip'; 
import { Menu, Upload, Sparkles, Loader2, Search, PenTool, FileText, Rocket, Image as ImageIcon, Send, RefreshCw, Download } from 'lucide-react';
import { MessageBubble } from './components/MessageBubble';
import { ChatInput } from './components/ChatInput';
import { Sidebar } from './components/Sidebar';
import { StyleModal } from './components/StyleModal';
import { Auth } from './components/Auth';
import { PostTracking } from './components/PostTracking';
import { NotificationToast, Notification } from './components/NotificationToast';
import { ChatMessage, ConversationStage, UserSession, PostRecord } from './types';
import { 
  supabase, createSession, getUserSessions, updateSessionTitle, deleteSession,
  createPost, updatePostStep, getPostBySession, addReferencePost, getReferencePosts, saveToTracking,
  uploadImage, getUpcomingScheduledPosts
} from './services/supabaseService';
import { researchTrends, generateOutline, generateDraft, reviseDraft, generatePostImage } from './services/geminiService';
import { WEBHOOK_URL } from './constants';

// --- COMPRESSION ENGINE ---
const compressImage = async (source: string, targetSizeKB: number = 500): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous'; 
    img.src = source;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      const MAX_DIMENSION = 1920; 
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width > height) { height = (MAX_DIMENSION / width) * height; width = MAX_DIMENSION; } 
        else { width = (MAX_DIMENSION / height) * width; height = MAX_DIMENSION; }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('Canvas context failed')); return; }
      ctx.drawImage(img, 0, 0, width, height);
      let quality = 0.9;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > targetSizeKB * 1024 && quality > 0.2) {
        quality -= 0.1;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      const byteString = atob(dataUrl.split(',')[1]);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
      resolve(new Blob([ab], { type: 'image/jpeg' }));
    };
    img.onerror = (err) => reject(new Error('Image load failed'));
  });
};

type LoadingActionType = 'generic' | 'research' | 'outline' | 'drafting' | 'image' | 'publishing' | 'uploading' | 'saving';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [view, setView] = useState<'chat' | 'tracking'>('chat');
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stage, setStage] = useState<ConversationStage>(ConversationStage.IDLE);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("Thinking...");
  const [loadingAction, setLoadingAction] = useState<LoadingActionType>('generic');
  
  const [currentPostId, setCurrentPostId] = useState<string | null>(null);
  const [currentTopic, setCurrentTopic] = useState('');
  const [currentOutline, setCurrentOutline] = useState('');
  const [currentDraft, setCurrentDraft] = useState('');
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const notifiedPostsRef = useRef<Set<string>>(new Set());

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- INIT & NOTIFICATIONS ---
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      if (session?.user) await loadSessions();
      setIsAuthChecking(false);
    };
    checkSession();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) loadSessions();
      setIsAuthChecking(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Poll for scheduled posts (legacy support)
  useEffect(() => {
    if (!user) return;
    const pollInterval = setInterval(() => {
        const checkScheduledPosts = async () => {
        const posts = await getUpcomingScheduledPosts(user.id);
        posts.forEach(post => {
            if (!notifiedPostsRef.current.has(post.id) && post.scheduled_for) {
            const scheduledTime = new Date(post.scheduled_for).getTime();
            const now = new Date().getTime();
            const diffMins = Math.max(0, Math.ceil((scheduledTime - now) / (1000 * 60)));
            
            if (diffMins < 1440) { 
                const newNotif: Notification = {
                    id: uuidv4(),
                    title: 'Upcoming Post',
                    message: `"${post.topic.substring(0, 20)}..." is set for ${new Date(post.scheduled_for).toLocaleTimeString()}`,
                    timestamp: Date.now()
                };
                setNotifications(prev => [...prev, newNotif]);
                notifiedPostsRef.current.add(post.id);
                setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== newNotif.id)), 8000);
            }
            }
        });
        };
        checkScheduledPosts();
    }, 60000); // Poll every minute

    return () => clearInterval(pollInterval);
  }, [user]);

  const loadSessions = async () => {
    const data = await getUserSessions();
    setSessions(data);
    if (data.length > 0 && !currentSessionId) handleSelectSession(data[0].id);
  };

  const handleNewSession = async () => {
    const newSession = await createSession('New Post');
    if (newSession) {
      setSessions([newSession, ...sessions]);
      handleSelectSession(newSession.id);
      setView('chat');
    }
  };

  const handleDeleteSession = async (id: string) => {
    await deleteSession(id);
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    if (currentSessionId === id && updated.length > 0) handleSelectSession(updated[0].id);
    else if (updated.length === 0) { setCurrentSessionId(null); setMessages([]); }
  };

  const handleRenameSession = async (id: string, newTitle: string) => {
    await updateSessionTitle(id, newTitle);
    setSessions(sessions.map(s => s.id === id ? { ...s, title: newTitle } : s));
  };

  const handleSelectSession = async (sessionId: string) => {
    setCurrentSessionId(sessionId);
    setIsLoading(true);
    setLoadingAction('generic');
    setLoadingText("Restoring workspace...");
    setMessages([]);
    setStage(ConversationStage.IDLE);
    
    const post = await getPostBySession(sessionId);
    
    if (post) {
      setCurrentPostId(post.id);
      setCurrentTopic(post.topic);
      setCurrentDraft(post.generated_post || '');
      setCurrentOutline(post.outline?.text || '');
      setCurrentImage(post.image_url || null);
      
      const msgs: ChatMessage[] = [];
      const baseTime = new Date(post.created_at);

      msgs.push({ id: uuidv4(), role: 'assistant', content: `Welcome back! We were working on: **${post.topic}**`, timestamp: baseTime });
      
      if (post.trend_data && post.trend_data.text) {
         msgs.push({ id: uuidv4(), role: 'assistant', content: post.trend_data.text, type: 'trends', timestamp: baseTime });
         setStage(ConversationStage.OUTLINING);
      }
      if (post.outline && post.outline.text) {
         msgs.push({ id: uuidv4(), role: 'assistant', content: post.outline.text, type: 'outline', timestamp: baseTime });
         if (!post.pov) setStage(ConversationStage.WAITING_FOR_POV);
      }
      if (post.pov) {
        msgs.push({ id: uuidv4(), role: 'user', content: post.pov, timestamp: baseTime });
        setStage(ConversationStage.DRAFTING);
      }
      if(post.generated_post) {
         msgs.push({ id: uuidv4(), role: 'assistant', content: post.generated_post, type: 'final_post', timestamp: new Date(post.updated_at || new Date()) });
         setStage(ConversationStage.REVIEWING);
      }
      if (post.image_url) {
        msgs.push({ id: uuidv4(), role: 'assistant', content: "Here is the visual asset.", type: 'image', metadata: { imageUrl: post.image_url }, timestamp: new Date() });
      } 
      
      if (post.status === 'posted') {
        msgs.push({ id: uuidv4(), role: 'assistant', content: "This post has been published! 🎉", timestamp: new Date() });
      } else if (post.status === 'scheduled' && post.scheduled_for) {
        msgs.push({ id: uuidv4(), role: 'assistant', content: `🕒 Scheduled for: ${new Date(post.scheduled_for).toLocaleString()}`, timestamp: new Date() });
      } else if (post.generated_post) {
        const promptText = post.image_url 
           ? "**Ready?** Reply **OKAY** to publish, or **Save to Device**." 
           : "**Draft Ready!** Generate an image or upload one?";
        msgs.push({ id: uuidv4(), role: 'assistant', content: promptText, type: 'approval_request', timestamp: new Date() });
      }
      setMessages(msgs);
    } else {
      setMessages([{ id: uuidv4(), role: 'assistant', content: "New session started. What topic shall we write about?", timestamp: new Date() }]);
      setStage(ConversationStage.IDLE);
    }
    setIsLoading(false);
  };

  // --- EDITING & REGENERATING ---
  const handleMessageUpdate = async (id: string, newContent: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, content: newContent } : m));
    if (!currentPostId) return;
    const message = messages.find(m => m.id === id);
    if (!message) return;

    if (message.type === 'outline') {
        setCurrentOutline(newContent);
        await updatePostStep(currentPostId, { outline: { text: newContent } });
    } else if (message.type === 'final_post') {
        setCurrentDraft(newContent);
        await updatePostStep(currentPostId, { generated_post: newContent });
    }
  };

  const handleRegenerateOutline = async () => {
    if (!currentTopic || !currentPostId) return;
    setIsLoading(true);
    setLoadingAction('outline');
    setLoadingText("Creating a different angle for the outline...");
    
    const newOutline = await generateOutline(currentTopic, "Create a completely DIFFERENT structure than before.");
    
    setCurrentOutline(newOutline);
    await updatePostStep(currentPostId, { outline: { text: newOutline } });
    
    addMessage('assistant', newOutline, 'outline');
    addMessage('assistant', "Here is the new version. Better? Tell me your POV when ready.");
    setStage(ConversationStage.WAITING_FOR_POV);
    setIsLoading(false);
  };

  // --- IMAGE LOGIC ---
  const handleManualUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsLoading(true);
      setLoadingAction('uploading');
      setLoadingText("Uploading visual asset...");
      try {
        const file = e.target.files[0];
        const publicUrl = await uploadImage(file);
        if (publicUrl) {
          setCurrentImage(publicUrl);
          if (currentPostId) await updatePostStep(currentPostId, { image_url: publicUrl });
          addMessage('assistant', "Updated with your uploaded image.", 'image', { imageUrl: publicUrl });
        }
      } catch (err) { console.error(err); } 
      finally { setIsLoading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
    }
  };

  const handleAIImageGeneration = async () => {
    if (!currentTopic) return;
    setIsLoading(true);
    setLoadingAction('image');
    setLoadingText(`🎨 Designing a high-converting visual...`);
    try {
      const img = await generatePostImage(currentTopic, currentDraft);
      if (img) {
         setCurrentImage(img);
         if (currentPostId) await updatePostStep(currentPostId, { image_url: img });
         addMessage('assistant', "Here is the AI-generated illustration.", 'image', { imageUrl: img });
      } else {
         addMessage('assistant', "I couldn't generate an image. Please try uploading.");
      }
    } catch (e) { console.error(e); } 
    finally { setIsLoading(false); }
  };
  
  // --- DOWNLOAD LOGIC ---
  const handleSaveToDevice = async () => {
    if (!currentDraft) return;
    setIsLoading(true);
    setLoadingAction('saving');
    setLoadingText("Zipping files for download...");

    try {
        const zip = new JSZip();
        const safeTopic = currentTopic.substring(0, 25).replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'post_asset';

        // 1. Add Text to Zip
        zip.file("post.txt", currentDraft);
        
        // 2. Add Image to Zip (if it exists)
        if (currentImage) {
            setLoadingText("Adding image to zip...");
            let imageBlob: Blob;

            // Handle base64 data URL
            if (currentImage.startsWith('data:')) {
                const byteString = atob(currentImage.split(',')[1]);
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
                imageBlob = new Blob([ab], { type: 'image/jpeg' });
            } else { // Handle regular URL, using fetch
                const response = await fetch(currentImage);
                imageBlob = await response.blob();
            }
            
            zip.file("image.jpg", imageBlob);
        }

        // 3. Generate and Download Zip
        setLoadingText("Generating download...");
        const content = await zip.generateAsync({ type: "blob" });
        
        const zipUrl = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = zipUrl;
        link.download = `${safeTopic}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(zipUrl); // Clean up memory

        addMessage('assistant', "✅ Zipped folder downloaded successfully!");
    } catch (e) {
        console.error("Error creating zip file:", e);
        addMessage('assistant', "Sorry, there was an error creating the zip file for download.");
    } finally {
        setIsLoading(false);
    }
  };


  // --- MAIN CHAT LOOP ---
  const processUserMessage = async (text: string) => {
    addMessage('user', text);
    setIsLoading(true);

    if (!currentSessionId) return;

    try {
      if (stage === ConversationStage.IDLE) {
        setStage(ConversationStage.RESEARCHING);
        setCurrentTopic(text);
        handleRenameSession(currentSessionId, text);
        const newPost = await createPost(currentSessionId, text);
        if (newPost) setCurrentPostId(newPost.id);

        setLoadingAction('research');
        setLoadingText("🔍 Scanning 15+ sources...");
        const research = await researchTrends(text);
        if (newPost) await updatePostStep(newPost.id, { trend_data: research });
        addMessage('assistant', research.text, 'trends');

        setStage(ConversationStage.OUTLINING);
        setLoadingAction('outline');
        setLoadingText("📝 Structuring viral outline...");
        const outline = await generateOutline(text, research.text);
        setCurrentOutline(outline);
        if (newPost) await updatePostStep(newPost.id, { outline: { text: outline } });
        
        addMessage('assistant', outline, 'outline');
        addMessage('assistant', "You can edit the outline above or click **Regenerate**. When ready, give me your POV.");
        setStage(ConversationStage.WAITING_FOR_POV);

      } else if (stage === ConversationStage.WAITING_FOR_POV) {
        if (currentPostId) await updatePostStep(currentPostId, { pov: text });
        const refPosts = await getReferencePosts(user.id);
        
        if (refPosts.length === 0) {
          setStage(ConversationStage.STYLE_CHECK);
          addMessage('assistant', "I don't have your writing style yet. How should I write this? (e.g. 'Witty').");
          setIsLoading(false); return;
        }

        setStage(ConversationStage.DRAFTING);
        setLoadingAction('drafting');
        setLoadingText("✍️ Drafting content...");
        const draft = await generateDraft(currentTopic, currentOutline, text, refPosts.map(p => p.content));
        finalizeDraft(draft);

      } else if (stage === ConversationStage.STYLE_CHECK) {
        setStage(ConversationStage.DRAFTING);
        setLoadingAction('drafting');
        setLoadingText(`✍️ Drafting content (${text} style)...`);
        const draft = await generateDraft(currentTopic, currentOutline, text, [text]);
        finalizeDraft(draft);

      } else if (stage === ConversationStage.REVIEWING || stage === ConversationStage.COMPLETED) {
        const lowerText = text.toLowerCase();
        
        if (lowerText.includes('upload')) { setIsLoading(false); fileInputRef.current?.click(); return; }
        if (lowerText.includes('image') || lowerText.includes('generate')) { setIsLoading(false); handleAIImageGeneration(); return; }
        if (lowerText.includes('save') || lowerText.includes('download')) { setIsLoading(false); handleSaveToDevice(); return; }

        if (lowerText.includes('okay') || lowerText.includes('publish')) {
            await sendToWebhook();
         } else {
            setLoadingAction('drafting');
            setLoadingText("✨ Refining draft...");
            const revised = await reviseDraft(currentDraft, text, '');
            finalizeDraft(revised);
         }
      }
    } catch (e) {
      console.error(e);
      addMessage('assistant', "Error processing request.");
    } finally {
      setIsLoading(false);
    }
  };

  const sendToWebhook = async () => {
    setIsLoading(true);
    setLoadingAction('publishing');
    setLoadingText("🚀 Publishing...");
    
    let imageBlob: Blob | null = null;
    if (currentImage) {
        try {
            if (currentImage.startsWith('data:')) imageBlob = await compressImage(currentImage, 500);
            else {
                const imgResp = await fetch(currentImage);
                const imgBlob = await imgResp.blob();
                const reader = new FileReader();
                reader.readAsDataURL(imgBlob);
                await new Promise(resolve => reader.onloadend = resolve);
                imageBlob = await compressImage(reader.result as string, 500);
            }
        } catch (e) { imageBlob = null; }
    }

    try {
       const formData = new FormData();
       formData.append('post_id', currentPostId || uuidv4());
       formData.append('user_id', user.id);
       formData.append('topic', currentTopic);
       formData.append('final_post', currentDraft);
       formData.append('timestamp', new Date().toISOString());
       formData.append('platform', 'linkedin');
       if (imageBlob) formData.append('image', imageBlob, 'post_image.jpg');
       else if (currentImage) formData.append('image_url', currentImage);

       await fetch(WEBHOOK_URL, { method: 'POST', body: formData, mode: 'no-cors' });
       
       if (currentPostId && currentSessionId) {
          await updatePostStep(currentPostId, { status: 'posted' });
          const postRecord: PostRecord = {
              id: currentPostId,
              user_id: user.id,
              session_id: currentSessionId,
              topic: currentTopic,
              generated_post: currentDraft,
              status: 'posted',
              created_at: new Date().toISOString()
          };
          await saveToTracking(postRecord, 'https://linkedin.com/feed'); 
       }
       addMessage('assistant', "Published successfully! 🎉 \n\nYou can keep editing if you want.");
    } catch (err: any) {
       addMessage('assistant', `Webhook Error: ${err.message}.`);
    } finally {
       setIsLoading(false);
    }
  };

  const finalizeDraft = async (draft: string) => {
    setCurrentDraft(draft);
    if (currentPostId) await updatePostStep(currentPostId, { generated_post: draft });
    addMessage('assistant', draft, 'final_post');
    const promptText = currentImage 
       ? "**Review:** Reply **OKAY** to publish, or **Save to Device**." 
       : "**Draft Ready!** Generate an image or upload one?";
    addMessage('assistant', promptText, 'approval_request');
    setStage(ConversationStage.REVIEWING);
  };

  const addMessage = (role: 'user' | 'assistant', content: string, type?: any, metadata?: any) => {
    setMessages(prev => [...prev, { id: uuidv4(), role, content, timestamp: new Date(), type, metadata }]);
  };

  const getLoaderIcon = () => {
    switch(loadingAction) {
      case 'research': return <Search className="animate-pulse text-blue-500" size={18} />;
      case 'outline': return <FileText className="animate-pulse text-indigo-500" size={18} />;
      case 'drafting': return <PenTool className="animate-pulse text-fuchsia-500" size={18} />;
      case 'image': return <ImageIcon className="animate-pulse text-pink-500" size={18} />;
      case 'publishing': return <Rocket className="animate-pulse text-emerald-500" size={18} />;
      case 'uploading': return <Upload className="animate-bounce text-violet-500" size={18} />;
      case 'saving': return <Download className="animate-bounce text-yellow-600" size={18} />;
      default: return <Loader2 className="animate-spin text-violet-600" size={18} />;
    }
  };

  const getLoaderStyles = () => {
    switch(loadingAction) {
      case 'research': return 'border-blue-100 bg-blue-50 text-blue-700';
      case 'outline': return 'border-indigo-100 bg-indigo-50 text-indigo-700';
      case 'drafting': return 'border-fuchsia-100 bg-fuchsia-50 text-fuchsia-700';
      case 'image': return 'border-pink-100 bg-pink-50 text-pink-700';
      case 'publishing': return 'border-emerald-100 bg-emerald-50 text-emerald-700';
      case 'uploading': return 'border-violet-100 bg-violet-50 text-violet-700';
      case 'saving': return 'border-yellow-100 bg-yellow-50 text-yellow-700';
      default: return 'border-violet-100 bg-white text-violet-600';
    }
  };

  const loaderStyles = getLoaderStyles();
  const loaderTextColor = loaderStyles.split(' ').pop();

  if (isAuthChecking) return <div className="flex h-screen items-center justify-center bg-[#F8FAFC]"><Loader2 className="animate-spin text-violet-600" size={32} /></div>;
  if (!user) return <Auth />;

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden font-sans">
      <Sidebar 
        user={user} sessions={sessions} currentSessionId={currentSessionId}
        onNewSession={handleNewSession} onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession} onRenameSession={handleRenameSession}
        onOpenStyleModal={() => setIsStyleModalOpen(true)} onToggleView={setView}
        currentView={view} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)}
      />
      
      {view === 'tracking' ? (
        <PostTracking />
      ) : (
        <div className="flex-1 flex flex-col h-full relative">
           <NotificationToast 
              notifications={notifications} 
              onDismiss={(id) => setNotifications(prev => prev.filter(n => n.id !== id))} 
           />

           <header className="h-16 bg-white border-b flex items-center px-6 justify-between relative z-10">
              <button 
                onClick={() => setIsSidebarOpen(true)} 
                className="md:hidden text-gray-700 p-2 rounded-xl hover:bg-violet-50 hover:text-violet-600 transition-colors"
              >
                <Menu size={24} />
              </button>
              <span className="font-bold text-gray-900 truncate ml-2">{currentTopic || 'New Session'}</span>
              <div />
           </header>
           
           <div className="flex-1 overflow-y-auto px-4 py-8 scrollbar-hide">
              <div className="max-w-3xl mx-auto flex flex-col justify-end min-h-0">
                 {messages.map(m => (
                    <MessageBubble key={m.id} message={m} onEdit={handleMessageUpdate} />
                 ))}
                 
                 {isLoading && (
                   <div className="flex items-center gap-3 ml-2 mb-6 animate-fade-in-up">
                     <div className={`p-2 rounded-full shadow-sm border ${loaderStyles} transition-colors duration-500`}>
                        {getLoaderIcon()}
                     </div>
                     <span className={`font-medium text-sm tracking-wide animate-pulse ${loaderTextColor}`}>
                        {loadingText}
                     </span>
                   </div>
                 )}
                 <div ref={messagesEndRef} />
              </div>
           </div>

           <div className="p-6 bg-gradient-to-t from-[#F8FAFC] via-[#F8FAFC]/95 to-transparent">
              <div className="max-w-3xl mx-auto space-y-3">
                 
                 {/* REGENERATE OUTLINE */}
                 {stage === ConversationStage.WAITING_FOR_POV && !isLoading && (
                    <div className="flex justify-center animate-fade-in-up">
                       <button 
                          onClick={handleRegenerateOutline} 
                          className="flex items-center gap-2 bg-indigo-50 text-indigo-600 border border-indigo-200 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-100 transition-all shadow-sm"
                       >
                          <RefreshCw size={16} /> Regenerate Outline
                       </button>
                    </div>
                 )}

                 {/* DRAFT ACTIONS */}
                 {currentDraft && !isLoading && (
                   <div className="flex gap-3 justify-center mb-2 animate-fade-in-up flex-wrap">
                      <input 
                        type="file" 
                        accept="image/*" 
                        ref={fileInputRef} 
                        onChange={handleManualUpload} 
                        className="hidden" 
                      />
                      
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 bg-white text-gray-700 border border-gray-200 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                      >
                        <Upload size={16} /> {currentImage ? 'Replace' : 'Upload'}
                      </button>

                      <button 
                          onClick={handleAIImageGeneration}
                          className="flex items-center gap-2 bg-violet-50 text-violet-700 border border-violet-200 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-violet-100 transition-all shadow-sm"
                        >
                          <Sparkles size={16} /> {currentImage ? 'Regenerate AI' : 'Generate AI'}
                      </button>

                      <button 
                        onClick={handleSaveToDevice}
                        className="flex items-center gap-2 bg-yellow-50 text-yellow-700 border border-yellow-200 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-yellow-100 transition-all shadow-sm"
                      >
                        <Download size={16} /> Save to Device
                      </button>

                      <button 
                        onClick={() => sendToWebhook()}
                        className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white px-5 py-2 rounded-xl text-sm font-bold shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40 hover:scale-105 transition-all"
                      >
                        <Send size={16} /> Publish Now
                      </button>
                   </div>
                 )}

                 <ChatInput onSend={processUserMessage} disabled={isLoading} placeholder="Type a message..." />
              </div>
           </div>
        </div>
      )}
      
      <StyleModal 
        isOpen={isStyleModalOpen} 
        onClose={() => setIsStyleModalOpen(false)} 
        referencePosts={[]} 
        onAddPost={async (c) => { await addReferencePost(user.id, c); }} 
      />
    </div>
  );
}