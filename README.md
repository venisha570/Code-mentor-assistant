Code Mentor Assistant (Agentic AI)

Code Mentor Assistant is an Agentic AI–powered web application designed to help programmers and learners analyze, debug, explain, optimize, and generate code in real time.
It functions as an intelligent coding mentor by combining agentic reasoning, a local Large Language Model (LLM), and a modular full-stack architecture.

Key Highlights:

1. Agentic AI–Driven Code Mentorship

2. Privacy-Preserving Local LLM Execution

3. Context-Aware Multi-Session Interaction

4. Low-Latency, Asynchronous Backend

5. Multi-Language Code Support


System Architecture:

The system follows a three-tier modular architecture:

ReactJS Frontend
        ↓
FastAPI RESTful Backend
        ↓
Local LLM (Ollama 3.2 – 1B)
        ↓
MongoDB Atlas (Session Persistence)


This design ensures scalability, maintainability, privacy, and efficient communication between components.

Core Features
1. Agentic AI–Based Code Analysis

Provides intelligent code explanation, debugging, optimization, and generation using task-aware reasoning.

2. Local LLM Integration (Privacy First)

All AI inference runs locally using Ollama, eliminating cloud dependency and protecting user data.

3. Context-Aware Multi-Session Management

Supports multiple coding sessions with persistent conversational context across interactions.

Technology Stack
Layer	Technology
Frontend	ReactJS, Axios, React Syntax Highlighter
Backend	FastAPI (Python), REST APIs
AI Engine	Ollama 3.2 (1B) – Local LLM
Database	MongoDB Atlas
Server	Uvicorn
How to Run the Project Locally
1️. Start the Local LLM (Ollama)

Make sure Ollama is installed and run:

ollama serve

2️. Start the Backend (FastAPI)
cd backend
uvicorn main:app --reload



3️. Start the Frontend (ReactJS)

Open a new terminal:

cd frontend
npm install
npm start



 Application Workflow

User enters code or query in the frontend

Request is sent to the FastAPI backend

Backend forwards input to the local LLM

Agentic AI processes and generates response

Result is returned and displayed in the UI

 Results & Performance

Real-time code analysis with < 2s average response latency

Accurate explanations, debugging, and optimization suggestions

Stable performance using asynchronous backend processing

Maintains session context across multiple interactions

 Future Scope

Integration with larger, code-specialized LLMs (CodeLlama, DeepSeek)

IDE plugins for VS Code and PyCharm

Collaborative coding sessions

Long-term memory for personalized learning

Voice-based interaction (Speech-to-Text / Text-to-Speech)

 Project Status

✔ Fully functional prototype
✔ Local deployment tested
✔ Modular and extensible design

 Contributors

Asna Durrani

Hitanshi Jain

Venisha Kakadiya

 License

This project is developed for academic and educational purposes.