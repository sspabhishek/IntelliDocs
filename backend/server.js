import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { ChromaClient } from 'chromadb';
import axios from 'axios';

// FIX: pdf-parse v2.x exports a named class 'PDFParse' (not a default function).
// It's a CJS module, so we use createRequire to import it in ESM context.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { PDFParse } = require('pdf-parse');

const app = express();
app.use(cors());
app.use(express.json());

// FIX: Ensure the uploads directory exists on startup. Multer does NOT
// auto-create its destination directory — if it's missing, every upload
// silently fails with an ENOENT error (surfaced as a 500 to the client).
const UPLOAD_DIR = 'uploads/';
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({ dest: UPLOAD_DIR });
const chroma = new ChromaClient({ path: 'http://localhost:8000' });
const COLLECTION = 'rag_docs';
const OLLAMA = 'http://localhost:11434';

// ── helpers ──────────────────────────────────────────────

function chunkText(text, size = 500, overlap = 50) {
    const chunks = [];
    let i = 0;
    while (i < text.length) {
        chunks.push(text.slice(i, i + size));
        i += size - overlap;
    }
    return chunks;
}

// FIX (Bug #1): Ollama deprecated /api/embeddings in v0.2.0.
// The new endpoint is /api/embed with different request/response keys:
//   - Request:  "prompt" → "input"
//   - Response: "embedding" (1D) → "embeddings" (2D array, take [0])
async function embed(text) {
    const res = await axios.post(`${OLLAMA}/api/embed`, {
        model: 'nomic-embed-text',
        input: text,
    });
    return res.data.embeddings[0];
}

// FIX (Bug #2): ChromaDB v3.x throws if you pass embeddingFunction: null.
// Simply omit the key entirely — ChromaDB then knows we provide embeddings
// ourselves in every add() and query() call.
async function getCollection() {
    return chroma.getOrCreateCollection({
        name: COLLECTION,
    });
}

// ── routes ───────────────────────────────────────────────

// Upload & ingest a PDF
app.post('/upload', upload.single('file'), async (req, res) => {
    try {
        // FIX (Bug #7): Guard against missing file — if no file was attached
        // (e.g. a non-multipart request), req.file is undefined and accessing
        // req.file.path would throw an unhandled TypeError.
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded. Please attach a PDF.' });
        }

        // FIX: pdf-parse v2.x changed its API completely:
        //   - It's now a class, not a function → must use `new PDFParse(data)`
        //   - It requires Uint8Array, not Node Buffer → convert with `new Uint8Array()`
        //   - Must call load() before extracting text
        //   - getText() returns { text, pages, total }, not just a string
        //   - Must call destroy() to free memory
        const buffer = fs.readFileSync(req.file.path);
        const uint8 = new Uint8Array(buffer);
        const parser = new PDFParse(uint8);
        await parser.load();
        const result = await parser.getText();
        const text = result.text;
        parser.destroy();

        // Clean up the temp file after parsing
        fs.unlinkSync(req.file.path);

        const chunks = chunkText(text);
        const col = await getCollection();

        const embeddings = await Promise.all(chunks.map(embed));
        const ids = chunks.map(() => uuidv4());

        await col.add({
            ids,
            embeddings,
            documents: chunks,
            metadatas: chunks.map(() => ({ source: req.file.originalname })),
        });

        res.json({ success: true, chunks: chunks.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Ask a question
app.post('/ask', async (req, res) => {
    const { question } = req.body;
    try {
        const col = await getCollection();
        const qEmbed = await embed(question);

        // Retrieve top 4 relevant chunks from the vector DB
        const results = await col.query({
            queryEmbeddings: [qEmbed],
            nResults: 4,
        });

        const context = results.documents[0].join('\n\n---\n\n');

        const prompt = `You are a helpful assistant. Answer the question using ONLY the context below.
If the answer is not in the context, say "I could not find that in the uploaded documents."

Context:
${context}

Question: ${question}
Answer:`;

        // Set SSE headers for streaming response to the frontend
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const ollamaRes = await axios.post(
            `${OLLAMA}/api/generate`,
            { model: 'gemma3', prompt, stream: true },
            { responseType: 'stream' }
        );

        ollamaRes.data.on('data', (chunk) => {
            const lines = chunk.toString().split('\n').filter(Boolean);
            lines.forEach((line) => {
                try {
                    const json = JSON.parse(line);
                    if (json.response) res.write(`data: ${json.response}\n\n`);
                    // FIX (Bug #3): When Ollama signals completion (json.done === true),
                    // send the [DONE] marker AND call res.end() to properly close the
                    // SSE connection. Previously, we only wrote [DONE] but never ended
                    // the response here, relying solely on the 'end' event which can
                    // leave the connection hanging.
                    if (json.done) {
                        res.write('data: [DONE]\n\n');
                        res.end();
                    }
                } catch (_) {
                    // Ignore malformed JSON lines (partial chunks are normal in streaming)
                }
            });
        });

        // Fallback: end the response if the Ollama stream closes without sending done
        ollamaRes.data.on('end', () => {
            if (!res.writableEnded) res.end();
        });

        // Handle Ollama stream errors gracefully
        ollamaRes.data.on('error', (err) => {
            console.error('Ollama stream error:', err.message);
            if (!res.writableEnded) res.end();
        });
    } catch (err) {
        // FIX (Bug #4): If SSE headers were already sent (mid-stream error),
        // calling res.status(500).json() would crash with "headers already sent".
        // Check res.headersSent first — if true, just end the response.
        if (res.headersSent) {
            console.error('Error after SSE headers sent:', err.message);
            if (!res.writableEnded) res.end();
        } else {
            res.status(500).json({ error: err.message });
        }
    }
});

// List all docs
app.get('/docs', async (req, res) => {
    try {
        const col = await getCollection();
        const all = await col.get();
        const sources = [...new Set(all.metadatas.map((m) => m.source))];
        res.json({ sources, total: all.ids.length });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete all docs
app.delete('/docs', async (req, res) => {
    try {
        await chroma.deleteCollection({ name: COLLECTION });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(3001, () => console.log('🧠 IntelliDocs backend running on :3001'));