import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Plus, MessageSquare, Trash2, Code2, Send, Edit2, Check, X, Sun, Moon, Copy, Check as CheckIcon } from 'lucide-react';
import './App.css';

const BACKEND_URL = "http://127.0.0.1:8000";
const API = `${BACKEND_URL}/api`;

function App() {
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [codeAnalysisMessages, setCodeAnalysisMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [analysisType, setAnalysisType] = useState('explain');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('code');
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editingSessionName, setEditingSessionName] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Load sessions
  const loadSessions = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/session/list`);
      const sessionsList = res.data.sessions || [];
      setSessions(sessionsList);
      
      if (sessionsList.length && !currentSession) {
        setCurrentSession(sessionsList[0]);
      }
    } catch(e) { 
      console.error("Error loading sessions:", e); 
    }
  }, [currentSession]);

  useEffect(() => { 
    loadSessions(); 
  }, []);

  // Load session history
  useEffect(() => {
    if(currentSession?.session_id) { 
      loadSessionHistory(currentSession.session_id);
    }
  }, [currentSession]);

  const loadSessionHistory = async (sessionId) => {
    try {
      const res = await axios.get(`${API}/code/history/${sessionId}`);
      const history = res.data.history || [];
      
      const chatMsgs = [];
      const codeMsgs = [];
      
      history.forEach((msg, index) => {
        const formattedMsg = {
          id: index,
          role: msg.role,
          content: msg.content.text || msg.content.code || '',
          code: msg.content.code,
          language: msg.content.language,
          timestamp: msg.timestamp
        };
        
        if (msg.content.type === 'code' || msg.content.type === 'response') {
          codeMsgs.push(formattedMsg);
        } else if (msg.content.type === 'text') {
          chatMsgs.push(formattedMsg);
        }
      });
      
      setMessages(chatMsgs);
      setCodeAnalysisMessages(codeMsgs);
    } catch(e) {
      console.error("Error loading history:", e);
      setMessages([]);
      setCodeAnalysisMessages([]);
    }
  };

  // Create session
  const createNewSession = async () => {
    const name = `Session ${sessions.length + 1}`;
    
    try {
      const res = await axios.post(`${API}/session/create`, { name });
      const newSession = res.data;
      
      setSessions([newSession, ...sessions]);
      setCurrentSession(newSession);
      setMessages([]);
      setCodeAnalysisMessages([]);
    } catch(e){ 
      console.error("Error creating session:", e); 
      alert("Failed to create session. Check console."); 
    }
  };

  // Delete session
  const deleteSession = async (id) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return;
    
    try {
      await axios.delete(`${API}/session/${id}`);
      const newSessions = sessions.filter(s => s.session_id !== id);
      setSessions(newSessions);
      
      if(currentSession?.session_id === id) {
        setCurrentSession(newSessions[0] || null);
        setMessages([]);
        setCodeAnalysisMessages([]);
      }
    } catch(e){ 
      console.error("Error deleting session:", e); 
    }
  };

  // Rename session
  const startRenaming = (session) => {
    setEditingSessionId(session.session_id);
    setEditingSessionName(session.name);
  };

  const cancelRenaming = () => {
    setEditingSessionId(null);
    setEditingSessionName('');
  };

  const saveRename = async (sessionId) => {
    if (!editingSessionName.trim()) {
      cancelRenaming();
      return;
    }

    try {
      await axios.patch(`${API}/session/${sessionId}/rename`, { name: editingSessionName });
      setSessions(sessions.map(s => 
        s.session_id === sessionId ? { ...s, name: editingSessionName } : s
      ));
      if (currentSession?.session_id === sessionId) {
        setCurrentSession({ ...currentSession, name: editingSessionName });
      }
      cancelRenaming();
    } catch(e) {
      console.error("Error renaming session:", e);
    }
  };

  // Chat
  const sendMessage = async () => {
    if(!inputMessage.trim() || !currentSession) return;
    
    const userMsg = { 
      id: Date.now(), 
      role: 'user', 
      content: inputMessage 
    };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);
    
    try {
      const res = await axios.post(`${API}/code/chat`, {
        session_id: currentSession.session_id,
        message: inputMessage
      });
      
      const assistantMsg = { 
        id: Date.now() + 1, 
        role: 'assistant', 
        content: res.data.response || "No response received."
      };
      setMessages(prev => [...prev, assistantMsg]);
      
    } catch(e){ 
      console.error("Chat error:", e); 
      const errorMsg = { 
        id: Date.now() + 1, 
        role: 'system', 
        content: `ERROR: ${e.response?.data?.detail || e.message}`
      };
      setMessages(prev => [...prev, errorMsg]);
    }
    
    setLoading(false);
  };

  // Code analysis
  const analyzeCode = async () => {
    if(!codeInput.trim() || !currentSession) return;
    setLoading(true);
    
    const userCodeMsg = { 
      id: Date.now(), 
      role: 'user', 
      content: `[${analysisType.toUpperCase()} on ${language}]`, 
      code: codeInput,
      language: language
    };
    
    setCodeAnalysisMessages(prev => [...prev, userCodeMsg]);

    try {
      const res = await axios.post(`${API}/code/analyze`, {
        session_id: currentSession.session_id,
        code: codeInput,
        language,
        action: analysisType
      });

      const assistantMsg = { 
        id: Date.now() + 1, 
        role: 'assistant', 
        content: res.data.response || "No response received."
      };
      
      setCodeAnalysisMessages(prev => [...prev, assistantMsg]);
      setCodeInput('');

    } catch(e){ 
      console.error("Code analysis error:", e); 
      const errorMsg = { 
        id: Date.now() + 1, 
        role: 'system', 
        content: `ERROR: ${e.response?.data?.detail || e.message}`
      };
      setCodeAnalysisMessages(prev => [...prev, errorMsg]);
    }
    
    setLoading(false);
  };

  // Copy code to clipboard
  const copyCode = async (code, id) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(id);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch(e) {
      console.error("Failed to copy:", e);
    }
  };

  // Render message with code highlighting
  const renderMessage = (msg) => {
    const content = msg.code ? `\`\`\`${msg.language || 'text'}\n${msg.code}\n\`\`\`\n\n${msg.content}` : msg.content;
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0, match;
    let codeBlockIndex = 0;

    while((match=codeBlockRegex.exec(content))!==null){
      if(match.index>lastIndex) {
        parts.push({ type:'text', content: content.slice(lastIndex, match.index) });
      }
      parts.push({ type:'code', language: match[1]||'text', content: match[2], id: `${msg.id}-${codeBlockIndex++}` });
      lastIndex = match.index + match[0].length;
    }
    if(lastIndex<content.length) {
      parts.push({ type:'text', content: content.slice(lastIndex) });
    }

    const bubbleClass = msg.role === 'user' ? 'user' : (msg.role === 'assistant' ? 'assistant' : 'system');
    const syntaxTheme = theme === 'dark' ? vscDarkPlus : oneLight;
    
    return (
      <div className={`message-bubble ${bubbleClass}`} key={msg.id}>
        {msg.role === 'user' && msg.code && (
          <p className="user-prompt-label"><strong>You ({msg.content}):</strong></p>
        )}
        
        {parts.map((p,i)=> 
          p.type==='code' ? (
            <div className="code-block-wrapper" key={i}>
              <button 
                className={`copy-code-btn ${copiedCode === p.id ? 'copied' : ''}`}
                onClick={() => copyCode(p.content, p.id)}
              >
                {copiedCode === p.id ? (
                  <>
                    <CheckIcon size={14} /> Copied!
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copy
                  </>
                )}
              </button>
              <SyntaxHighlighter 
                language={p.language} 
                style={syntaxTheme} 
                className="code-block"
              >
                {p.content}
              </SyntaxHighlighter>
            </div>
          ) : (
            <p key={i} className="text-content">{p.content}</p>
          )
        )}
      </div>
    );
  };

  // Handle keyboard shortcuts
  const handleChatKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleRenameKeyPress = (e, sessionId) => {
    if (e.key === 'Enter') {
      saveRename(sessionId);
    } else if (e.key === 'Escape') {
      cancelRenaming();
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>Code Mentor</h2>
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
        
        <button className="new-session-btn" onClick={createNewSession}>
          <Plus size={16} /> New Session
        </button>
        
        <ul className="session-list">
          {sessions.map(s=>(
            <li 
              key={s.session_id} 
              className={`session-item ${currentSession?.session_id===s.session_id?'active':''}`}
            >
              {editingSessionId === s.session_id ? (
                <>
                  <input 
                    className="session-name-input"
                    value={editingSessionName}
                    onChange={(e) => setEditingSessionName(e.target.value)}
                    onKeyDown={(e) => handleRenameKeyPress(e, s.session_id)}
                    autoFocus
                  />
                  <div className="session-actions">
                    <button 
                      className="save-btn" 
                      onClick={() => saveRename(s.session_id)}
                      title="Save"
                    >
                      <Check size={16} />
                    </button>
                    <button 
                      className="cancel-btn" 
                      onClick={cancelRenaming}
                      title="Cancel"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span 
                    className="session-name" 
                    onClick={()=>setCurrentSession(s)}
                  >
                    {s.name}
                  </span>
                  <div className="session-actions">
                    <button 
                      className="rename-btn" 
                      onClick={(e)=>{
                        e.stopPropagation(); 
                        startRenaming(s);
                      }}
                      title="Rename"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      className="delete-btn" 
                      onClick={(e)=>{
                        e.stopPropagation(); 
                        deleteSession(s.session_id);
                      }}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {currentSession ? (
          <>
            <div className="main-header">
              <h3>{currentSession.name}</h3>
            </div>

            {/* Tabs */}
            <div className="tabs">
              <button 
                onClick={()=>setActiveTab('chat')} 
                className={`tab-button ${activeTab==='chat'?'active':''}`}
              >
                <MessageSquare size={16} /> Chat
              </button>
              <button 
                onClick={()=>setActiveTab('code')} 
                className={`tab-button ${activeTab==='code'?'active':''}`}
              >
                <Code2 size={16} /> Code Analysis
              </button>
            </div>

            {/* Content Area */}
            {activeTab==='chat' ? (
              <>
                <div className="content-container">
                  <div className="messages-scroll-area">
                    {messages.length === 0 ? (
                      <p className="no-session-msg">Start a conversation...</p>
                    ) : (
                      messages.map(renderMessage)
                    )}
                    {loading && activeTab === 'chat' && (
                      <div className="loading-indicator">
                        <div className="loading-dots">
                          <div className="loading-dot"></div>
                          <div className="loading-dot"></div>
                          <div className="loading-dot"></div>
                        </div>
                        <span>Thinking...</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="input-area">
                  <textarea 
                    value={inputMessage} 
                    onChange={e=>setInputMessage(e.target.value)} 
                    onKeyPress={handleChatKeyPress}
                    placeholder="Ask a question..." 
                    rows={1} 
                    disabled={loading}
                  />
                  <button onClick={sendMessage} disabled={loading || !inputMessage.trim()}>
                    <Send size={18} />
                  </button>
                </div>
              </>
            ) : (
              <div className="content-container">
                <div className="code-analysis-container">
                  <textarea 
                    className="code-input-area" 
                    value={codeInput} 
                    onChange={e=>setCodeInput(e.target.value)} 
                    placeholder="Paste your code here..." 
                  />
                  
                  <div className="controls-bar">
                    <select 
                      value={language} 
                      onChange={e=>setLanguage(e.target.value)} 
                      disabled={loading}
                    >
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python</option>
                      <option value="java">Java</option>
                      <option value="cpp">C++</option>
                      <option value="typescript">TypeScript</option>
                      <option value="go">Go</option>
                      <option value="rust">Rust</option>
                    </select>
                    <select 
                      value={analysisType} 
                      onChange={e=>setAnalysisType(e.target.value)} 
                      disabled={loading}
                    >
                      <option value="explain">Explain</option>
                      <option value="debug">Debug</option>
                      <option value="improve">Improve</option>
                      <option value="generate">Generate</option>
                    </select>
                    <button 
                      className="analyze-btn" 
                      onClick={analyzeCode} 
                      disabled={loading || !codeInput.trim()}
                    >
                      {loading ? 'Analyzing...' : 'Analyze Code'}
                    </button>
                  </div>
                  
                  <div className="messages-scroll-area analysis-output">
                    {codeAnalysisMessages.length === 0 ? (
                      <p className="no-session-msg">Submit code for analysis...</p>
                    ) : (
                      codeAnalysisMessages.map(renderMessage)
                    )}
                    {loading && activeTab === 'code' && (
                      <div className="loading-indicator">
                        <div className="loading-dots">
                          <div className="loading-dot"></div>
                          <div className="loading-dot"></div>
                          <div className="loading-dot"></div>
                        </div>
                        <span>Analyzing...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="no-session-msg">Select or create a session to start!</p>
        )}
      </div>
    </div>
  );
}

export default App;