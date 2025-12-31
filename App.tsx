import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Plus, Trash2, Smartphone, Wand2, Copy, Check, Menu, X, RotateCcw, Download, Loader2, Eye, Folder, FolderPlus, ChevronDown, ChevronRight, Edit3, MoveRight, Settings, ShieldAlert, EyeOff, ExternalLink } from 'lucide-react';
import html2canvas from 'html2canvas';
import EditorComponent from './components/Editor';
import { Note, Folder as FolderType } from './types';
import { convertToWeChatHtml } from './utils/wechatStyle';
import { polishText as geminiPolishText, generateTitle as geminiGenerateTitle } from './services/geminiService';
import { polishText as deepseekPolishText, generateTitle as deepseekGenerateTitle } from './services/deepseekService';

const NOTES_KEY = 'wenote_data';
const FOLDERS_KEY = 'wenote_folders';
const PROMPT_STORAGE_KEY = 'wenote_polish_prompt';
const API_KEY_STORAGE_KEY = 'wenote_api_key';
const DEEPSEEK_API_KEY_STORAGE_KEY = 'wenote_deepseek_api_key';
const AI_PROVIDER_KEY = 'wenote_ai_provider';

const DEFAULT_INSTRUCTION = `You are a professional editor for WeChat Official Accounts (微信公众号). 
Please polish the following text to make it more engaging, fluent, and suitable for a Chinese social media audience. 
Keep the tone professional yet accessible. Do not change the core meaning. 
Return only the polished text without explanations.`;

interface ContextMenuState {
  x: number;
  y: number;
  visible: boolean;
  type: 'folder' | 'note';
  targetId: string;
}

const App: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isCopying, setIsCopying] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPolishModalOpen, setIsPolishModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [polishInstruction, setPolishInstruction] = useState(DEFAULT_INSTRUCTION);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [deepseekApiKeyInput, setDeepseekApiKeyInput] = useState("");
  const [aiProvider, setAiProvider] = useState<'gemini' | 'deepseek'>('gemini');
  const [showApiKey, setShowApiKey] = useState(false);
  const [showDeepseekApiKey, setShowDeepseekApiKey] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ x: 0, y: 0, visible: false, type: 'note', targetId: '' });
  
  // Renaming state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renamingType, setRenamingType] = useState<'folder' | 'note' | null>(null);
  const [renamingValue, setRenamingValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);

  const previewRef = useRef<HTMLDivElement>(null);

  // Load state on mount
  useEffect(() => {
    const savedNotes = localStorage.getItem(NOTES_KEY);
    const savedFolders = localStorage.getItem(FOLDERS_KEY);
    const savedApiKey = localStorage.getItem(API_KEY_STORAGE_KEY);
    const savedDeepseekKey = localStorage.getItem(DEEPSEEK_API_KEY_STORAGE_KEY);
    const savedProvider = localStorage.getItem(AI_PROVIDER_KEY) as 'gemini' | 'deepseek' | null;

    if (savedApiKey) setApiKeyInput(savedApiKey);
    if (savedDeepseekKey) setDeepseekApiKeyInput(savedDeepseekKey);
    if (savedProvider) setAiProvider(savedProvider);

    if (savedFolders) {
      try { setFolders(JSON.parse(savedFolders)); } catch (e) { console.error(e); }
    }

    if (savedNotes) {
      try {
        const parsed = JSON.parse(savedNotes);
        setNotes(parsed);
        if (parsed.length > 0) setActiveNoteId(parsed[0].id);
      } catch (e) {
        console.error("Failed to load notes", e);
      }
    } else {
      createNewNote();
    }

    const savedPrompt = localStorage.getItem(PROMPT_STORAGE_KEY);
    if (savedPrompt) setPolishInstruction(savedPrompt);

    // Global click to close context menu
    const handleClick = () => setContextMenu(prev => ({ ...prev, visible: false }));
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  // Persist notes
  useEffect(() => {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  }, [notes]);

  // Persist folders
  useEffect(() => {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
  }, [folders]);

  // Persist prompt
  useEffect(() => {
    localStorage.setItem(PROMPT_STORAGE_KEY, polishInstruction);
  }, [polishInstruction]);

  // Focus rename input
  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  const activeNote = useMemo(() => notes.find(n => n.id === activeNoteId), [notes, activeNoteId]);

  const previewHtml = useMemo(() => {
    if (!activeNote) return '';
    return convertToWeChatHtml(activeNote.content);
  }, [activeNote]);

  const createNewNote = (folderId?: string) => {
    const newNote: Note = {
      id: Date.now().toString(),
      title: 'New Note',
      content: '',
      updatedAt: Date.now(),
      folderId: folderId,
      hasCustomTitle: false
    };
    setNotes(prev => [newNote, ...prev]);
    setActiveNoteId(newNote.id);
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const createNewFolder = () => {
    const newFolder: FolderType = {
      id: Date.now().toString(),
      name: 'New Folder',
      isExpanded: true
    };
    setFolders(prev => [...prev, newFolder]);
  };

  const deleteFolder = (id: string) => {
    if (!confirm("Are you sure? Notes inside will be moved to unclassified.")) return;
    setFolders(prev => prev.filter(f => f.id !== id));
    setNotes(prev => prev.map(n => n.folderId === id ? { ...n, folderId: undefined } : n));
  };

  const startRenaming = (type: 'folder' | 'note', id: string) => {
    setRenamingType(type);
    setRenamingId(id);
    if (type === 'folder') {
      const folder = folders.find(f => f.id === id);
      setRenamingValue(folder?.name || "");
    } else {
      const note = notes.find(n => n.id === id);
      setRenamingValue(note?.title || "");
    }
  };

  const commitRename = () => {
    if (!renamingId || !renamingType) {
      setRenamingId(null);
      setRenamingType(null);
      return;
    }

    const val = renamingValue.trim();
    if (!val) {
      setRenamingId(null);
      setRenamingType(null);
      return;
    }

    if (renamingType === 'folder') {
      setFolders(prev => prev.map(f => f.id === renamingId ? { ...f, name: val } : f));
    } else {
      setNotes(prev => prev.map(n => n.id === renamingId ? { ...n, title: val, hasCustomTitle: true, updatedAt: Date.now() } : n));
    }
    
    setRenamingId(null);
    setRenamingType(null);
    showToast("Renamed successfully");
  };

  const toggleFolder = (id: string) => {
    setFolders(prev => prev.map(f => f.id === id ? { ...f, isExpanded: !f.isExpanded } : f));
  };

  const moveNoteToFolder = (noteId: string, folderId?: string) => {
    setNotes(prev => prev.map(n => n.id === noteId ? { ...n, folderId } : n));
    const folderName = folderId ? folders.find(f => f.id === folderId)?.name : 'Unclassified';
    showToast(`Moved to ${folderName}`);
  };

  const updateActiveNote = useCallback((content: string) => {
    if (!activeNoteId) return;
    setNotes(prev => prev.map(n => {
      if (n.id === activeNoteId) {
        let title = n.title;
        if (!n.hasCustomTitle) {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = content;
          const text = tempDiv.textContent || tempDiv.innerText || '';
          if (text.trim()) {
            title = text.slice(0, 30).trim() || 'New Note';
          }
        }
        return { ...n, content, title, updatedAt: Date.now() };
      }
      return n;
    }));
  }, [activeNoteId]);

  const deleteNote = (id: string) => {
    if (!confirm("Delete this note?")) return;
    setNotes(prev => {
      const newNotes = prev.filter(n => n.id !== id);
      if (activeNoteId === id) {
        setActiveNoteId(newNotes.length > 0 ? newNotes[0].id : null);
      }
      return newNotes;
    });
  };

  const handleContextMenu = (e: React.MouseEvent, type: 'folder' | 'note', id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      visible: true,
      type,
      targetId: id
    });
  };

  const handleExportWeChat = async () => {
    if (!previewHtml) return;
    try {
      const blob = new Blob([previewHtml], { type: 'text/html' });
      const item = new ClipboardItem({ 'text/html': blob });
      await navigator.clipboard.write([item]);
      setIsCopying(true);
      showToast("Copied to clipboard!");
      setTimeout(() => setIsCopying(false), 2000);
    } catch (err) {
      showToast("Copy failed.");
    }
  };

  const handleDownloadImage = async () => {
    if (!previewRef.current) return;
    setIsDownloading(true);
    try {
      await new Promise(r => setTimeout(r, 150));
      const canvas = await html2canvas(previewRef.current, {
        useCORS: true,
        scale: 3,
        backgroundColor: '#ffffff',
        logging: false,
        width: 375,
        onclone: (clonedDoc) => {
           const el = clonedDoc.querySelector('.capture-area') as HTMLElement;
           if (el) {
             el.style.height = 'auto';
             el.style.overflow = 'visible';
             el.style.width = '375px';
           }
        }
      });
      const image = canvas.toDataURL("image/png", 1.0);
      const link = document.createElement('a');
      link.download = `${activeNote?.title || 'note'}.png`;
      link.href = image;
      link.click();
      showToast("Image generated!");
    } catch (err) {
      showToast("Generation failed.");
    } finally {
      setIsDownloading(false);
    }
  };

  const saveApiKey = () => {
    // Save both keys
    const geminiKey = apiKeyInput.trim();
    const deepseekKey = deepseekApiKeyInput.trim();

    if (geminiKey) {
      localStorage.setItem(API_KEY_STORAGE_KEY, geminiKey);
    } else {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }

    if (deepseekKey) {
      localStorage.setItem(DEEPSEEK_API_KEY_STORAGE_KEY, deepseekKey);
    } else {
      localStorage.removeItem(DEEPSEEK_API_KEY_STORAGE_KEY);
    }

    // Save provider choice
    localStorage.setItem(AI_PROVIDER_KEY, aiProvider);

    showToast("Settings saved locally.");
    setIsSettingsOpen(false);
  };

  const runPolish = async () => {
    if (!activeNote || !activeNote.content) return;

    // Check API key based on selected provider
    const storageKey = aiProvider === 'gemini' ? API_KEY_STORAGE_KEY : DEEPSEEK_API_KEY_STORAGE_KEY;
    const key = localStorage.getItem(storageKey);
    if (!key) {
      setIsSettingsOpen(true);
      showToast(`Please configure ${aiProvider === 'gemini' ? 'Gemini' : 'DeepSeek'} API Key first.`);
      return;
    }

    setIsPolishModalOpen(false);
    setIsPolishing(true);
    try {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = activeNote.content;
      const text = tempDiv.innerText;
      if (text.length < 5) { showToast("Content too short."); setIsPolishing(false); return; }

      // Use the appropriate service based on provider
      const polishText = aiProvider === 'gemini' ? geminiPolishText : deepseekPolishText;
      const generateTitle = aiProvider === 'gemini' ? geminiGenerateTitle : deepseekGenerateTitle;

      const polished = await polishText(text, polishInstruction);
      const newTitle = await generateTitle(polished);

      const newContent = `${activeNote.content} <p><br></p><hr style="border: 0; border-top: 1px solid #eee; margin: 40px 0;"><p><strong>✨ AI Refined Version:</strong></p><p>${polished.replace(/\n/g, '<br>')}</p>`;

      setNotes(prev => prev.map(n =>
        n.id === activeNoteId ? { ...n, content: newContent, title: newTitle, hasCustomTitle: true } : n
      ));
      showToast("Polished!");
    } catch (e: any) {
      if (e.message?.includes("API Key")) {
        setIsSettingsOpen(true);
        showToast("API Key invalid or expired.");
      } else {
        showToast("AI Error.");
      }
    } finally {
      setIsPolishing(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const renderNoteItem = (note: Note, indent = false) => (
    <div 
      key={note.id}
      onClick={() => {
        if (renamingId === note.id) return;
        setActiveNoteId(note.id);
        if (window.innerWidth < 768) setIsSidebarOpen(false);
      }}
      onContextMenu={(e) => handleContextMenu(e, 'note', note.id)}
      className={`group flex items-center p-2.5 mb-1 rounded-lg cursor-pointer transition-all ${activeNoteId === note.id ? 'bg-slate-800 text-white shadow-lg' : 'hover:bg-slate-800/50'} ${indent ? 'ml-6' : ''}`}
    >
      <div className="flex-1 min-w-0">
        {renamingId === note.id && renamingType === 'note' ? (
          <input 
            ref={renameInputRef}
            className="w-full bg-slate-700 text-white text-sm px-1 py-0.5 rounded outline-none border border-blue-500"
            value={renamingValue}
            onChange={(e) => setRenamingValue(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') setRenamingId(null);
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <>
            <h3 className="text-sm font-medium truncate pr-2">{note.title || 'Untitled'}</h3>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">{new Date(note.updatedAt).toLocaleDateString()}</p>
          </>
        )}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            const otherFolder = folders.find(f => f.id !== note.folderId);
            moveNoteToFolder(note.id, otherFolder?.id);
          }}
          className="p-1 hover:text-blue-400"
          title="Move Folder"
        >
          <MoveRight size={12} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden font-sans select-none">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 transform -translate-x-1/2 bg-black/90 text-white px-5 py-2.5 rounded-full shadow-2xl z-[100] text-xs font-bold tracking-wider animate-in slide-in-from-top-4 duration-300">
          {toastMessage}
        </div>
      )}

      {/* Context Menu */}
      {contextMenu.visible && (
        <div 
          className="fixed z-[100] bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 rounded-xl shadow-2xl min-w-[160px] p-1.5 animate-in fade-in zoom-in duration-100"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            onClick={() => {
              const tid = contextMenu.targetId;
              const ttype = contextMenu.type;
              setContextMenu(prev => ({ ...prev, visible: false }));
              setTimeout(() => startRenaming(ttype, tid), 50);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Edit3 size={14} className="text-blue-400" /> Rename
          </button>
          {contextMenu.type === 'note' && (
             <button 
              onClick={() => {
                const currentNote = notes.find(n => n.id === contextMenu.targetId);
                const target = folders.find(f => f.id !== currentNote?.folderId);
                moveNoteToFolder(contextMenu.targetId, target?.id);
                setContextMenu(prev => ({ ...prev, visible: false }));
              }}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 rounded-lg transition-colors"
            >
              <MoveRight size={14} className="text-green-400" /> Move
            </button>
          )}
          <div className="h-px bg-slate-700/50 my-1 mx-2" />
          <button 
            onClick={() => {
              const tid = contextMenu.targetId;
              const ttype = contextMenu.type;
              setContextMenu(prev => ({ ...prev, visible: false }));
              if (ttype === 'folder') deleteFolder(tid);
              else deleteNote(tid);
            }}
            className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      )}

      {/* Style Preview Modal */}
      {isPreviewOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-8 bg-slate-950/98 backdrop-blur-xl overflow-hidden">
          <div className="flex flex-col h-full w-full max-w-6xl">
            <div className="flex justify-between items-center mb-8 text-white px-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-slate-800 rounded-2xl shadow-inner border border-slate-700/50"><Smartphone size={24} className="text-blue-400" /></div>
                <div>
                  <h2 className="text-2xl font-black tracking-tighter uppercase italic">Preview Mockup</h2>
                  <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">WeChat Article Simulator</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={handleDownloadImage} disabled={isDownloading} className="flex items-center gap-2 px-6 py-3 bg-slate-800 text-white rounded-2xl font-bold hover:bg-slate-700 transition-all disabled:opacity-50 text-xs border border-slate-700/50 shadow-lg">
                  {isDownloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Download Image
                </button>
                <button onClick={handleExportWeChat} className="flex items-center gap-3 px-8 py-3 bg-white text-slate-900 rounded-2xl font-black hover:bg-gray-100 transition-all shadow-2xl text-xs uppercase tracking-wider">
                  <Copy size={14} /> Copy HTML
                </button>
                <button onClick={() => setIsPreviewOpen(false)} className="p-3 hover:bg-white/10 rounded-full transition-all text-slate-400 hover:text-white"><X size={28} /></button>
              </div>
            </div>
            
            <div className="flex-1 flex justify-center overflow-hidden pb-12">
                {/* iPhone Frame Mockup */}
                <div className="relative w-[440px] h-full bg-slate-900 rounded-[4.5rem] border-[14px] border-slate-800 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col p-1.5 ring-1 ring-slate-700/50">
                    {/* Dynamic Notch */}
                    <div className="h-8 w-full flex justify-center items-center shrink-0 z-10 bg-slate-900">
                      <div className="w-32 h-6 bg-black rounded-b-3xl flex justify-center items-end pb-1.5 px-6 gap-2">
                        <div className="w-8 h-1 bg-white/10 rounded-full"></div>
                        <div className="w-2 h-2 bg-blue-500/20 rounded-full ring-1 ring-blue-400/10"></div>
                      </div>
                    </div>
                    
                    {/* Phone Screen Container */}
                    <div className="flex-1 overflow-hidden bg-slate-100 rounded-[3.2rem] flex flex-col items-center">
                        <div className="w-full h-full overflow-y-auto scroll-smooth flex flex-col items-center p-8 pb-24 bg-slate-200">
                            {/* The "Paper" - Capture Area */}
                            <div 
                              className="w-[375px] shrink-0 bg-white capture-area shadow-[0_15px_40px_rgba(0,0,0,0.1)] border border-black/5 min-h-[812px]" 
                              ref={previewRef}
                            >
                                <div dangerouslySetInnerHTML={{ __html: previewHtml }} className="w-full" />
                            </div>
                        </div>
                    </div>
                    
                    {/* Home Indicator */}
                    <div className="h-6 w-full shrink-0 flex justify-center items-center bg-slate-900">
                      <div className="w-32 h-1.5 bg-white/10 rounded-full"></div>
                    </div>
                </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar with Folders */}
      <div className={`fixed inset-y-0 left-0 z-30 w-72 bg-slate-900 text-slate-400 transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 flex flex-col border-r border-slate-800`}>
        <div className="p-6 border-b border-slate-800 flex justify-between items-center">
          <h1 className="text-xl font-black text-white tracking-tighter uppercase italic">WENOTE</h1>
          <div className="flex gap-2">
            <button onClick={createNewFolder} title="New Folder" className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
              <FolderPlus size={18} />
            </button>
            <button onClick={() => createNewNote()} title="New Note" className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
              <Plus size={18} />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <h2 className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-3 px-2">Folders</h2>
            {folders.map(folder => (
              <div key={folder.id} className="mb-2">
                <div 
                  className="group flex items-center p-2 rounded-lg hover:bg-slate-800 cursor-pointer transition-colors text-slate-300"
                  onClick={() => {
                    if (renamingId !== folder.id) toggleFolder(folder.id);
                  }}
                  onContextMenu={(e) => handleContextMenu(e, 'folder', folder.id)}
                >
                  {folder.isExpanded ? <ChevronDown size={14} className="mr-2" /> : <ChevronRight size={14} className="mr-2" />}
                  <Folder size={14} className="mr-2 text-blue-400" />
                  <div className="flex-1 min-w-0">
                    {renamingId === folder.id && renamingType === 'folder' ? (
                      <input 
                        ref={renameInputRef}
                        className="w-full bg-slate-700 text-white text-sm px-1 py-0.5 rounded outline-none border border-blue-500"
                        value={renamingValue}
                        onChange={(e) => setRenamingValue(e.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span className="text-sm font-medium truncate">{folder.name}</span>
                    )}
                  </div>
                </div>
                {folder.isExpanded && (
                  <div className="mt-1 space-y-0.5">
                    {notes.filter(n => n.folderId === folder.id).map(n => renderNoteItem(n, true))}
                    <button 
                      onClick={() => createNewNote(folder.id)}
                      className="ml-6 mt-1 flex items-center gap-2 p-2 text-[10px] text-slate-600 hover:text-slate-400 transition-colors"
                    >
                      <Plus size={10} /> Add Note
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div>
            <h2 className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-3 px-2">Unclassified</h2>
            <div className="space-y-0.5">
              {notes.filter(n => !n.folderId).map(n => renderNoteItem(n))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800">
           <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl relative group">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs text-white font-bold ${aiProvider === 'deepseek' ? 'bg-blue-600' : 'bg-slate-700'}`}>W</div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">Pro Writer</p>
                <p className="text-[10px] text-slate-500">{aiProvider === 'deepseek' ? 'DeepSeek' : 'Gemini 3.0'} Active</p>
              </div>
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                title="API Settings"
              >
                <Settings size={16} />
              </button>
           </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full min-w-0 bg-white select-text">
        <div className="h-16 border-b border-gray-100 flex items-center justify-between px-6 shrink-0 bg-white/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 text-gray-600" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <Menu size={20} />
            </button>
            <span 
              onClick={() => activeNoteId && startRenaming('note', activeNoteId)}
              className="font-bold text-slate-900 uppercase tracking-widest text-xs truncate max-w-[200px] cursor-pointer hover:underline"
            >
              {activeNote?.title || 'Draft'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => setIsPolishModalOpen(true)} disabled={isPolishing} className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black border border-slate-200 hover:border-slate-900 transition-all text-slate-600 hover:text-slate-900 uppercase">
              <Wand2 size={12} className={isPolishing ? "animate-spin" : ""} /> {isPolishing ? '...' : 'AI Polish'}
            </button>
            <button onClick={() => setIsPreviewOpen(true)} className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black border border-slate-200 hover:border-slate-900 transition-all text-slate-600 hover:text-slate-900 uppercase">
              <Eye size={12} /> Preview
            </button>
            <button onClick={handleExportWeChat} disabled={isCopying} className="flex items-center gap-2 px-6 py-2.5 rounded-full text-[10px] font-black bg-slate-900 text-white hover:bg-black transition-all shadow-xl active:scale-95 uppercase tracking-wider">
              {isCopying ? <Check size={12} /> : <Copy size={12} />} Export to WeChat
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden max-w-5xl mx-auto w-full py-10 px-6">
            {activeNoteId ? (
                <EditorComponent content={activeNote?.content || ''} onChange={updateActiveNote} />
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-200">
                    <Plus size={48} className="mb-4 opacity-10" />
                    <p className="font-bold tracking-widest text-xs uppercase text-slate-400">Select an article to begin</p>
                </div>
            )}
        </div>
      </div>

      {/* Polish Modal */}
      {isPolishModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Wand2 size={20} /> AI Polish Options</h2>
              <button onClick={() => setIsPolishModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-6">
              <textarea className="w-full h-48 p-4 border border-gray-200 rounded-lg bg-slate-50 text-sm focus:ring-2 focus:ring-slate-400 focus:outline-none transition-all resize-none" value={polishInstruction} onChange={(e) => setPolishInstruction(e.target.value)} />
              <div className="mt-4 flex justify-end gap-2">
                  <button onClick={() => setIsPolishModalOpen(false)} className="px-4 py-2 text-sm text-gray-600">Cancel</button>
                  <button onClick={runPolish} className="px-6 py-2 text-sm font-bold text-white bg-slate-900 rounded-lg hover:bg-black transition-all">Polish</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* API Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-3 text-slate-900">
                <div className="p-2 bg-slate-100 rounded-xl"><Settings size={24} /></div>
                <h2 className="text-xl font-black uppercase italic tracking-tighter">API Settings</h2>
              </div>
              <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"><X size={24} /></button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 flex gap-4">
                <ShieldAlert className="text-amber-500 shrink-0" size={20} />
                <div className="text-[11px] text-amber-900 leading-relaxed">
                  <p className="font-black uppercase tracking-widest mb-1">Security Notice</p>
                  Your API Keys are stored <span className="font-bold underline">locally</span> in your browser's persistent memory. They are never sent to our servers and are only used to communicate directly with the AI provider's API endpoints.
                </div>
              </div>

              {/* AI Provider Selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">AI Provider</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAiProvider('gemini')}
                    className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all ${aiProvider === 'gemini' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    Gemini
                  </button>
                  <button
                    onClick={() => setAiProvider('deepseek')}
                    className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all ${aiProvider === 'deepseek' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                  >
                    DeepSeek
                  </button>
                </div>
              </div>

              {/* Gemini API Key */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Gemini API Key</label>
                <div className="relative">
                  <input
                    type={showApiKey ? "text" : "password"}
                    placeholder="Enter your Gemini API Key..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-5 pr-12 text-sm focus:outline-none focus:ring-4 focus:ring-slate-900/5 focus:border-slate-900 transition-all font-mono"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                  />
                  <button
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold text-blue-600 hover:underline px-1"
                >
                  Get a free key from Google AI Studio <ExternalLink size={10} />
                </a>
              </div>

              {/* DeepSeek API Key */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">DeepSeek API Key</label>
                <div className="relative">
                  <input
                    type={showDeepseekApiKey ? "text" : "password"}
                    placeholder="Enter your DeepSeek API Key..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-5 pr-12 text-sm focus:outline-none focus:ring-4 focus:ring-blue-600/5 focus:border-blue-600 transition-all font-mono"
                    value={deepseekApiKeyInput}
                    onChange={(e) => setDeepseekApiKeyInput(e.target.value)}
                  />
                  <button
                    onClick={() => setShowDeepseekApiKey(!showDeepseekApiKey)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    {showDeepseekApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <a
                  href="https://platform.deepseek.com/api_keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold text-blue-600 hover:underline px-1"
                >
                  Get API key from DeepSeek Platform <ExternalLink size={10} />
                </a>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    if (aiProvider === 'gemini') {
                      setApiKeyInput("");
                      localStorage.removeItem(API_KEY_STORAGE_KEY);
                    } else {
                      setDeepseekApiKeyInput("");
                      localStorage.removeItem(DEEPSEEK_API_KEY_STORAGE_KEY);
                    }
                    showToast("Key cleared.");
                  }}
                  className="flex-1 py-4 px-6 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200"
                >
                  Clear {aiProvider === 'gemini' ? 'Gemini' : 'DeepSeek'} Key
                </button>
                <button
                  onClick={saveApiKey}
                  className="flex-[2] py-4 px-6 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-black shadow-xl shadow-slate-900/20 active:scale-95 transition-all"
                >
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;