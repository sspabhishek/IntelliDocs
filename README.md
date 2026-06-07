# 🧠 IntelliDocs

**A fully local, private, offline RAG knowledge base.**  
Upload PDFs → Ask questions → Get answers — nothing leaves your machine.

---

## Hardware Requirements

Choosing the right model depends on your hardware. The LLM is the most resource-hungry component — use this table to pick one that fits your machine.

### Minimum System Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| **RAM** | 8 GB | 16 GB+ |
| **Disk** | 10 GB free | 20 GB+ free |
| **CPU** | 4 cores | 8+ cores |
| **GPU** | Not required (CPU-only works) | Any GPU with 6+ GB VRAM |

> **GPU vs CPU:** A dedicated GPU (NVIDIA/AMD with 6+ GB VRAM) gives **5–10x faster** responses. Without a GPU, Ollama runs on CPU — it works, but expect 30–90 second response times for 7B+ models.

### LLM Model Selection Guide

The default model is `gemma3` (4B). You can swap it for any model below by changing the `model` field in `backend/server.js`.

| Model | Size | RAM Needed | VRAM Needed | Speed (CPU) | Best For |
|-------|------|------------|-------------|-------------|----------|
| `gemma3:1b` | ~1 GB | 4 GB | 2 GB | ⚡ Fast | Low-end laptops, quick testing |
| `gemma3:4b` *(default)* | ~3 GB | 8 GB | 4 GB | 🟢 Good | **Most users** — best balance of speed & quality |
| `gemma3:12b` | ~8 GB | 16 GB | 10 GB | 🟡 Moderate | Better reasoning, needs decent hardware |
| `gemma3:27b` | ~17 GB | 32 GB | 20 GB | 🔴 Slow | Best quality, requires powerful GPU |
| `llama3.2:1b` | ~1.3 GB | 4 GB | 2 GB | ⚡ Fast | Lightweight alternative |
| `llama3.2:3b` | ~2 GB | 8 GB | 4 GB | 🟢 Good | Good budget option |
| `llama3.1:8b` | ~4.7 GB | 8 GB | 6 GB | 🟡 Moderate | Strong general-purpose |
| `mistral:7b` | ~4.1 GB | 8 GB | 6 GB | 🟡 Moderate | Good at structured answers |
| `phi3:mini` | ~2.3 GB | 8 GB | 4 GB | 🟢 Good | Microsoft's compact model |
| `qwen2.5:7b` | ~4.7 GB | 8 GB | 6 GB | 🟡 Moderate | Strong multilingual support |
| `deepseek-r1:1.5b` | ~1.1 GB | 4 GB | 2 GB | ⚡ Fast | Reasoning-focused, very light |
| `deepseek-r1:7b` | ~4.7 GB | 8 GB | 6 GB | 🟡 Moderate | Strong reasoning |

> **Embedding model** (`nomic-embed-text`) is only ~270 MB and runs fine on any hardware. No need to change it.

### Quick Hardware Recommendations

| Your Hardware | Recommended Model | Pull Command |
|---------------|-------------------|--------------|
| **4 GB RAM, no GPU** | `gemma3:1b` | `ollama pull gemma3:1b` |
| **8 GB RAM, no GPU** | `gemma3:4b` *(default)* | `ollama pull gemma3` |
| **8 GB RAM + 6 GB VRAM GPU** | `llama3.1:8b` | `ollama pull llama3.1:8b` |
| **16 GB RAM + 10 GB VRAM GPU** | `gemma3:12b` | `ollama pull gemma3:12b` |
| **32 GB RAM + 24 GB VRAM GPU** | `gemma3:27b` | `ollama pull gemma3:27b` |

### How to Switch Models

1. Pull the model: `ollama pull <model-name>`
2. Open `backend/server.js`, find the `/ask` route (~line 143), change the model:
   ```js
   { model: 'gemma3:12b', prompt, stream: true }
   //        ^^^^^^^^^^^ change this
   ```
3. Restart the backend

---

## Setup

### Prerequisites

| Requirement | Download |
|-------------|----------|
| **Node.js** ≥ 18 | [nodejs.org](https://nodejs.org/) |
| **Python** ≥ 3.9 | [python.org](https://www.python.org/downloads/) |
| **Ollama** | [ollama.com](https://ollama.com/) |

### Installation

```bash
# 1. Pull Ollama models
ollama pull gemma3              # Chat model (~3 GB)
ollama pull nomic-embed-text    # Embedding model (~270 MB)

# 2. Install ChromaDB
pip install chromadb

# 3. Clone and install
git clone https://github.com/sspabhishek/IntelliDocs.git
cd intellidocs

cd backend && npm install       # Backend dependencies
cd ../frontend && npm install   # Frontend dependencies
```

---

## Running

Start these four services in separate terminals, in order:

```bash
# Terminal 1 — Ollama
ollama serve                            # → http://localhost:11434

# Terminal 2 — ChromaDB
chroma run --path ./chroma_db           # → http://localhost:8000

# Terminal 3 — Backend
cd backend && node server.js            # → http://localhost:3001

# Terminal 4 — Frontend
cd frontend && npm run dev              # → http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Usage

### Via UI

1. **Upload** — Drag-and-drop a PDF onto the sidebar (or click to browse)
2. **Ask** — Type a question and press Enter
3. **Clear** — Click "Clear all docs" to reset the knowledge base

### Via CLI (Bulk Ingestion)

```bash
cd backend

node ingest.js ./myfile.pdf       # Single PDF
node ingest.js ./docs/            # Entire folder
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/upload` | Upload & ingest a PDF (`multipart/form-data`, field: `file`) |
| `POST` | `/ask` | Ask a question (`{ "question": "..." }`) → SSE stream |
| `GET` | `/docs` | List ingested documents & chunk count |
| `DELETE` | `/docs` | Delete all documents |

---

## Project Structure

```
intellidocs/
├── backend/
│   ├── server.js       # Express API (upload, ask, docs endpoints)
│   ├── ingest.js       # CLI bulk PDF ingestion
│   └── package.json
├── frontend/
│   ├── src/App.jsx     # Main UI (chat + upload)
│   ├── index.html
│   └── package.json
├── chroma_db/          # Vector DB storage (auto-created)
└── README.md
```

---

## Configuration

All configurable values are in `backend/server.js` and `backend/ingest.js`:

| Constant | Default | Description |
|----------|---------|-------------|
| `OLLAMA` | `http://localhost:11434` | Ollama API URL |
| `COLLECTION` | `rag_docs` | ChromaDB collection name |
| `chroma.path` | `http://localhost:8000` | ChromaDB URL |
| Chunk size | 500 / 300 chars | Text splitting size (server / ingest) |
| Chunk overlap | 50 / 30 chars | Overlap between chunks |
| LLM model | `gemma3` | Model for answer generation |
| Embed model | `nomic-embed-text` | Model for text embeddings |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "Could not reach backend" | Make sure all 4 services are running. Check backend terminal for errors. |
| ChromaDB won't start | Run `pip install chromadb` again. Verify with `chroma run --path ./chroma_db`. |
| "Model not found" | Run `ollama list` to check. Re-pull: `ollama pull gemma3`. |
| Responses are very slow | You're likely running on CPU. Use a smaller model (`gemma3:1b`) or add a GPU. |
| PDF upload fails | Check backend logs. File must be a valid, non-encrypted PDF. |
| Port already in use | Ollama: set `OLLAMA_HOST` env var. ChromaDB: `--port <N>`. Backend: edit `server.js`. Frontend: `npm run dev -- --port <N>`. |

---

## Privacy

Everything runs locally. No API keys, no cloud, no telemetry. Uploaded PDFs are parsed in memory and deleted immediately after ingestion. Vector data is stored in `./chroma_db/` on your disk.

---

## License

[ISC](https://opensource.org/licenses/ISC)
