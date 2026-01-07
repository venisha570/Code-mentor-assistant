// frontend/src/App.jsx (CLEANED VERSION)

import { useState } from "react";
import ChatBox from "./components/ChatBox";       // Relative import
import SessionList from "./components/SessionList"; // Relative import
import "./App.css";                              // Relative import for the pure CSS file

function App() {
  const [selectedSession, setSelectedSession] = useState(null);

  return (
    <div id="app-container">
      <SessionList onSelect={setSelectedSession} selectedSessionId={selectedSession} />
      {selectedSession ? (
        <ChatBox sessionId={selectedSession} />
      ) : (
        <div className="main-content" style={{ justifyContent: 'center', alignItems: 'center', fontSize: '1.2rem', color: '#666' }}>
          <p>Select or create a session to start coding</p>
        </div>
      )}
    </div>
  );
}

export default App;