// frontend/src/components/SessionList.jsx
import { useState, useEffect } from "react";
import axios from "axios";

export default function SessionList({ onSelect, selectedSessionId }) {
  const [sessions, setSessions] = useState([]);

  const fetchSessions = async () => {
    try {
      const res = await axios.get("http://localhost:8000/api/session/list");
      setSessions(res.data);
    } catch (error) {
      console.error("Error fetching sessions:", error);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const createSession = async () => {
    const name = prompt("Enter session name:");
    if (!name) return;
    try {
      // NOTE: Axios post data is sent as JSON body, matching your backend fix
      const res = await axios.post("http://localhost:8000/api/session/create", { name });
      setSessions([...sessions, res.data]);
      onSelect(res.data.session_id);
    } catch (error) {
      console.error("Error creating session:", error);
      alert(`Error creating session: ${error.response?.data?.detail || error.message}`);
    }
  };

  const deleteSession = async (id) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return;
    try {
      await axios.delete(`http://localhost:8000/api/session/delete/${id}`);
      setSessions(sessions.filter((s) => s.session_id !== id));
      if (selectedSessionId === id) {
        onSelect(null);
      }
    } catch (error) {
      console.error("Error deleting session:", error);
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2 className="sidebar-title">Code Mentor</h2>
        <button onClick={createSession} className="new-session-button">
          {/* Plus icon */}
          <svg className="icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4.5V19.5"/>
            <path d="M4.5 12H19.5"/>
          </svg>
        </button>
      </div>
      <ul className="session-list">
        {sessions.map((s) => (
          <li
            key={s.session_id}
            className={`session-list-item ${s.session_id === selectedSessionId ? 'active' : ''}`}
            onClick={() => onSelect(s.session_id)}
          >
            <span className="session-name">{s.name}</span>
            <button onClick={(e) => { e.stopPropagation(); deleteSession(s.session_id); }} className="session-delete-button">
              {/* Trash icon */}
              <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18"/>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}