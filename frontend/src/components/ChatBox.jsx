// frontend/src/components/ChatBox.jsx
import { useState, useEffect } from "react";
import axios from "axios";
import { Light as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomOneLight } from "react-syntax-highlighter/dist/esm/styles/hljs";

export default function ChatBox({ sessionId }) {
  const [code, setCode] = useState("");
  const [action, setAction] = useState("explain");
  const [language, setLanguage] = useState("python");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("chat");
  const [sessionHistory, setSessionHistory] = useState([]);
  const [sessionName, setSessionName] = useState("Loading...");

  useEffect(() => {
    if (sessionId) {
      fetchSessionDetails(sessionId);
    } else {
      setSessionHistory([]);
      setSessionName("No Session Selected");
    }
  }, [sessionId]);

  const fetchSessionDetails = async (id) => {
    try {
      const response = await axios.get(`http://localhost:8000/api/session/${id}`);
      setSessionHistory(response.data.history || []);
      setSessionName(response.data.name); // Set the name for the header
      setError("");
    } catch (e) {
      console.error("Error fetching session details:", e);
      setSessionName("Error Loading Session");
      setError("Failed to load session history.");
    }
  };

  const runCode = async () => {
    if (!code.trim()) {
      setError("Please enter some code.");
      return;
    }
    setLoading(true);
    setError("");
    
    // --- Optimistic UI Update ---
    const userRecord = {
      timestamp: new Date().toISOString(),
      action: action,
      code: code,
      language: language,
      user_input: true
    };
    setSessionHistory((prev) => [...prev, userRecord]);
    const originalCode = code; // Save code before clearing input
    setCode(""); // Clear input

    try {
      const response = await axios.post("http://localhost:8000/api/code/run", {
        session_id: sessionId,
        code: originalCode,
        action,
        language
      });

      const aiResultRecord = {
        timestamp: new Date().toISOString(),
        result: response.data.result || response.data.error,
        ai_output: true,
        error: response.data.error ? response.data.error : null
      };

      setSessionHistory((prev) => [...prev, aiResultRecord]);
      setResult(response.data.result || "");

    } catch (e) {
      const errorText = `Server error: ${e.message}`;
      setError(errorText);
      setSessionHistory((prev) => {
        // Find the last user record and add an error flag to it
        const lastUserIndex = prev.length - 1;
        if (prev[lastUserIndex]?.user_input) {
          return [
            ...prev.slice(0, lastUserIndex),
            { ...prev[lastUserIndex], error: errorText },
          ];
        }
        return prev;
      });
    }
    setLoading(false);
  };

  return (
    <div className="main-content">
      <div className="main-header">
        <h1 className="main-session-title">{sessionName}</h1>
        <div className="ai-powered-tag">
          {/* AI Icon */}
          <svg className="icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-2-9h4c.55 0 1-.45 1-1s-.45-1-1-1h-4c-.55 0-1 .45-1 1s.45 1 1 1zm0 4h4c.55 0 1-.45 1-1s-.45-1-1-1h-4c-.55 0-1 .45-1 1s.45 1 1 1z"/>
          </svg>
          AI Powered
        </div>
      </div>

      <div className="tabs-container">
        <button className={`tab-button ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
          Chat
        </button>
        <button className={`tab-button ${activeTab === 'code-analysis' ? 'active' : ''}`} onClick={() => setActiveTab('code-analysis')}>
          Code Analysis
        </button>
      </div>

      <div className="content-boxes-container">
        {activeTab === 'chat' && (
          sessionHistory.map((record, index) => (
            <div key={index} className={`content-box ${record.user_input ? 'user-message' : ''}`}>
              {record.error ? (
                <p style={{color: 'red'}}><strong>Error Processing:</strong> {record.error}</p>
              ) : (
                <>
                  <p><strong>{record.user_input ? "You:" : "AI Mentor:"}</strong> {record.action && `(${record.action}, ${record.language})`}</p>
                  
                  {record.code && (
                    <div style={{marginTop: '10px'}}>
                        <small>Input Code:</small>
                        <SyntaxHighlighter language={record.language || 'text'} style={atomOneLight} customStyle={{borderRadius: '8px', padding: '10px'}}>
                            {record.code}
                        </SyntaxHighlighter>
                    </div>
                  )}

                  {record.ai_output && record.result && (
                    <div style={{marginTop: '15px'}}>
                      <small>AI Result:</small>
                      <SyntaxHighlighter language='text' style={atomOneLight} customStyle={{borderRadius: '8px', padding: '10px'}}>
                        {record.result}
                      </SyntaxHighlighter>
                    </div>
                  )}
                </>
              )}
            </div>
          ))
        )}
        {activeTab === 'code-analysis' && (
          <div className="content-box">
            <p>Code analysis view is active. Current result:</p>
            <SyntaxHighlighter language={language} style={atomOneLight} customStyle={{marginTop: '10px', borderRadius: '8px'}}>
              {result || "Run code in the chat to see detailed analysis here."}
            </SyntaxHighlighter>
          </div>
        )}
      </div>

      <div className="input-area">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter your code or ask a question..."
          className="input-textarea"
          disabled={loading}
        />
        
        <div className="input-controls">
            <select value={action} onChange={(e) => setAction(e.target.value)} className="input-select" disabled={loading}>
              <option value="explain">Explain</option>
              <option value="debug">Debug</option>
              <option value="generate">Generate</option>
              <option value="improve">Improve</option>
            </select>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-select" disabled={loading}>
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
            </select>
            <button onClick={runCode} className="send-button" disabled={loading}>
              {loading ? (
                // Simple Loading Spinner
                <div style={{border: '4px solid rgba(255, 255, 255, .3)', borderTop: '4px solid #fff', borderRadius: '50%', width: '16px', height: '16px', animation: 'spin 1s linear infinite'}}></div>
              ) : (
                // Send Icon
                <svg className="icon-send" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 2L11 13"/>
                    <path d="M22 2L15 22L11 13L2 9L22 2"/>
                </svg>
              )}
            </button>
        </div>
      </div>
      {/* Global CSS for spinner animation */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}