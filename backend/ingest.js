// ingest.js — run from terminal to bulk-load PDFs into ChromaDB
// Usage: node ingest.js ./docs/mypdf.pdf
//        node ingest.js ./docs/   ← entire folder

import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { ChromaClient } from 'chromadb';
import { v4 as uuidv4 } from 'uuid';
// FIX: pdf-parse v2.x exports a named class 'PDFParse' (not a default function).
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { PDFParse } = require('pdf-parse');

const OLLAMA = 'http://localhost:11434';
const COLLECTION = 'rag_docs';
const chroma = new ChromaClient({ path: 'http://localhost:8000' });

// ── helpers ──────────────────────────────────────────────

function chunkText(text, size = 300, overlap = 30) {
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

async function ingestFile(filePath) {
    // FIX: pdf-parse v2.x requires Uint8Array, class instantiation,
    // load() call, and getText() returns { text, pages, total }.
    const buffer = fs.readFileSync(filePath);
    const uint8 = new Uint8Array(buffer);
    const parser = new PDFParse(uint8);
    await parser.load();
    const result = await parser.getText();
    const text = result.text;
    parser.destroy();

    const chunks = chunkText(text);
    console.log(`   → ${chunks.length} chunks created`);

    const col = await chroma.getOrCreateCollection({ name: COLLECTION });

    // embed in batches of 10 to avoid overloading Ollama
    const BATCH = 10;
    let done = 0;

    for (let i = 0; i < chunks.length; i += BATCH) {
        const batch = chunks.slice(i, i + BATCH);
        const embeddings = await Promise.all(batch.map(embed));
        const ids = batch.map(() => uuidv4());

        await col.add({
            ids,
            embeddings,
            documents: batch,
            metadatas: batch.map(() => ({
                source: path.basename(filePath),
            })),
        });

        done += batch.length;
        process.stdout.write(`   → embedded ${done}/${chunks.length} chunks\r`);
    }

    console.log(`   ✅ Done: ${path.basename(filePath)}`);
}

// ── main ─────────────────────────────────────────────────

async function main() {
    const input = process.argv[2];

    if (!input) {
        console.error('Usage: node ingest.js <file.pdf or folder/>');
        process.exit(1);
    }

    const stat = fs.statSync(input);

    if (stat.isDirectory()) {
        // ingest all PDFs in the folder
        const files = fs.readdirSync(input)
            .filter(f => f.endsWith('.pdf'))
            .map(f => path.join(input, f));

        if (files.length === 0) {
            console.error('No PDF files found in folder.');
            process.exit(1);
        }

        console.log(`Found ${files.length} PDF(s) in folder...`);
        for (const file of files) {
            await ingestFile(file);
        }
    } else {
        // single file
        await ingestFile(input);
    }

    console.log('\n🎉 All done! You can now ask questions via the UI.');
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});