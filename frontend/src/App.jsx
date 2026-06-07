import { useState, useRef, useEffect } from "react";

const API = "http://localhost:3001";

const fonts = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Outfit:wght@400;500;600;700&display=swap');`;

const css = `
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#08090d;color:#e4e2f0;font-family:'Inter',sans-serif;min-height:100vh}
  ::-webkit-scrollbar{width:5px}
  ::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:rgba(139,92,246,.3);border-radius:3px}
  ::-webkit-scrollbar-thumb:hover{background:rgba(139,92,246,.5)}
  @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
  @keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
  @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
  @keyframes glow{0%,100%{box-shadow:0 0 15px rgba(139,92,246,.15)}50%{box-shadow:0 0 25px rgba(139,92,246,.3)}}
  @keyframes gradientShift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
`;

function Spinner() {
  return (
    <span style={{
      display: "inline-block", width: 14, height: 14,
      border: "1.5px solid rgba(139,92,246,.2)", borderTop: "1.5px solid #a78bfa",
      borderRadius: "50%", animation: "spin .7s linear infinite", verticalAlign: "middle"
    }} />
  );
}

function Cursor() {
  return <span style={{ display: "inline-block", width: 2, height: "1em", background: "linear-gradient(180deg, #a78bfa, #06b6d4)", verticalAlign: "text-bottom", animation: "blink 1s step-end infinite", marginLeft: 2, borderRadius: 1 }} />;
}

function SourceBadge({ name }) {
  const short = name.length > 28 ? name.slice(0, 25) + "…" : name;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: "rgba(139,92,246,.08)", border: "1px solid rgba(139,92,246,.15)",
      borderRadius: 6, padding: "3px 9px", fontSize: 11,
      fontFamily: "'JetBrains Mono',monospace", color: "#a78bfa", letterSpacing: .3
    }}>
      <svg width="10" height="12" viewBox="0 0 10 12" fill="none">
        <path d="M2 0h4.5L9 2.5V12H2V0z" stroke="#a78bfa" strokeWidth="1" fill="none" />
        <path d="M6 0v3h3" stroke="#a78bfa" strokeWidth="1" fill="none" />
      </svg>
      {short}
    </span>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{
      display: "flex", justifyContent: isUser ? "flex-end" : "flex-start",
      animation: "fadeUp .3s ease", marginBottom: 20
    }}>
      {!isUser && (
        <div style={{
          width: 32, height: 32, borderRadius: "50%",
          background: "linear-gradient(135deg, rgba(139,92,246,.15), rgba(6,182,212,.15))",
          border: "1px solid rgba(139,92,246,.25)",
          display: "flex", alignItems: "center",
          justifyContent: "center", marginRight: 10, flexShrink: 0, marginTop: 2
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="6" stroke="url(#iconGrad)" strokeWidth="1" />
            <path d="M4 7h6M7 4v6" stroke="url(#iconGrad)" strokeWidth="1" strokeLinecap="round" />
            <defs>
              <linearGradient id="iconGrad" x1="0" y1="0" x2="14" y2="14">
                <stop stopColor="#a78bfa" />
                <stop offset="1" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      )}
      <div style={{
        maxWidth: "75%",
        background: isUser
          ? "linear-gradient(135deg, rgba(139,92,246,.12), rgba(99,102,241,.08))"
          : "rgba(255,255,255,.03)",
        border: `1px solid ${isUser ? "rgba(139,92,246,.2)" : "rgba(255,255,255,.06)"}`,
        borderRadius: isUser ? "18px 4px 18px 18px" : "4px 18px 18px 18px",
        padding: "12px 16px", lineHeight: 1.7, fontSize: 14,
        color: isUser ? "#ddd6fe" : "#d1d5e8",
        backdropFilter: "blur(10px)"
      }}>
        {msg.content}
        {msg.streaming && <Cursor />}
      </div>
    </div>
  );
}

function EmptyState({ onSample }) {
  const samples = [
    "What are the main topics covered?",
    "Summarize the key points",
    "What conclusions are drawn?",
    "List the important dates or figures"
  ];
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", gap: 28 }}>
      <div style={{ textAlign: "center" }}>
        {/* Glowing orb icon */}
        <div style={{
          width: 64, height: 64, borderRadius: "50%", margin: "0 auto 18px",
          background: "linear-gradient(135deg, rgba(139,92,246,.2), rgba(6,182,212,.2))",
          border: "1px solid rgba(139,92,246,.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          animation: "float 3s ease-in-out infinite",
          boxShadow: "0 0 40px rgba(139,92,246,.15), 0 0 80px rgba(6,182,212,.08)"
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="url(#emptyGrad)" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M2 17l10 5 10-5" stroke="url(#emptyGrad)" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M2 12l10 5 10-5" stroke="url(#emptyGrad)" strokeWidth="1.5" strokeLinejoin="round" />
            <defs>
              <linearGradient id="emptyGrad" x1="2" y1="2" x2="22" y2="22">
                <stop stopColor="#a78bfa" />
                <stop offset="1" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 28, fontWeight: 600,
          background: "linear-gradient(135deg, #e4e2f0, #a78bfa)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          letterSpacing: -.5, marginBottom: 8
        }}>
          Ask your documents
        </div>
        <p style={{ fontSize: 14, color: "#6b7094", lineHeight: 1.6 }}>
          Upload PDFs above, then ask anything about them.
        </p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: 400 }}>
        {samples.map((s, i) => (
          <button key={i} onClick={() => onSample(s)} style={{
            background: "rgba(255,255,255,.02)", border: "1px solid rgba(255,255,255,.06)",
            borderRadius: 12, padding: "11px 16px", textAlign: "left",
            fontSize: 13, color: "#8b8fad", cursor: "pointer",
            transition: "all .2s ease", display: "flex", alignItems: "center", gap: 10,
            backdropFilter: "blur(4px)"
          }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = "rgba(139,92,246,.3)";
              e.currentTarget.style.color = "#c4b5fd";
              e.currentTarget.style.background = "rgba(139,92,246,.06)";
              e.currentTarget.style.transform = "translateX(4px)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = "rgba(255,255,255,.06)";
              e.currentTarget.style.color = "#8b8fad";
              e.currentTarget.style.background = "rgba(255,255,255,.02)";
              e.currentTarget.style.transform = "translateX(0)";
            }}
          >
            <span style={{
              background: "linear-gradient(135deg, #a78bfa, #06b6d4)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              fontSize: 13, fontWeight: 600
            }}>↗</span> {s}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function RAGApp() {
  const [docs, setDocs] = useState([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const fileRef = useRef();
  const bottomRef = useRef();
  const inputRef = useRef();

  useEffect(() => { loadDocs(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function loadDocs() {
    try {
      const r = await fetch(`${API}/docs`);
      const d = await r.json();
      setDocs(d.sources || []);
      setTotalChunks(d.total || 0);
    } catch { }
  }

  async function uploadFile(file) {
    if (!file || file.type !== "application/pdf") {
      setUploadStatus({ type: "error", msg: "Only PDF files are supported." });
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }
    setUploading(true);
    setUploadStatus(null);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const r = await fetch(`${API}/upload`, { method: "POST", body: fd });
      const d = await r.json();
      if (d.success) {
        setUploadStatus({ type: "success", msg: `Ingested ${d.chunks} chunks from "${file.name}"` });
        await loadDocs();
        setTimeout(() => setUploadStatus(null), 4000);
      } else {
        setUploadStatus({ type: "error", msg: d.error || "Upload failed" });
      }
    } catch {
      setUploadStatus({ type: "error", msg: "Could not reach backend. Is it running?" });
    }
    setUploading(false);
  }

  async function ask(question) {
    if (!question.trim() || asking) return;
    setMessages(m => [...m, { role: "user", content: question }]);
    setInput("");
    setAsking(true);

    const placeholder = { role: "assistant", content: "", streaming: true };
    setMessages(m => [...m, placeholder]);

    try {
      const r = await fetch(`${API}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      });
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let full = "";
      // FIX (Bug #6): Added a flag to break out of BOTH the inner for-loop
      // AND the outer while-loop when [DONE] is received. Previously, the
      // `break` only exited the inner for-loop, so the outer while(true)
      // kept reading from the stream unnecessarily.
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        const lines = text.split("\n").filter(l => l.startsWith("data: "));
        for (const line of lines) {
          // FIX (Bug #6): Use slice(6) instead of replace("data: ", "").
          // replace() would mangle any token that itself contains "data: "
          // (e.g. if the LLM outputs that string). slice(6) safely removes
          // only the first 6 characters ("data: " prefix).
          const chunk = line.slice(6);
          if (chunk === "[DONE]") {
            streamDone = true;
            break;
          }
          full += chunk;
          setMessages(m => {
            const copy = [...m];
            copy[copy.length - 1] = { role: "assistant", content: full, streaming: true };
            return copy;
          });
        }
      }
      setMessages(m => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "assistant", content: full, streaming: false };
        return copy;
      });
    } catch {
      setMessages(m => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "assistant", content: "⚠ Could not reach backend.", streaming: false };
        return copy;
      });
    }
    setAsking(false);
    inputRef.current?.focus();
  }

  async function clearDocs() {
    if (!window.confirm("Delete all documents from the knowledge base?")) return;
    await fetch(`${API}/docs`, { method: "DELETE" });
    setDocs([]); setTotalChunks(0); setMessages([]);
  }

  const handleDrop = e => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  };

  return (
    <>
      <style>{fonts}{css}</style>
      <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>

        {/* Sidebar */}
        <div style={{
          width: 280, background: "rgba(12,13,20,.95)", borderRight: "1px solid rgba(139,92,246,.08)",
          display: "flex", flexDirection: "column", padding: "20px 16px", flexShrink: 0,
          backdropFilter: "blur(20px)",
          position: "relative", overflow: "hidden"
        }}>
          {/* Subtle gradient glow at top of sidebar */}
          <div style={{
            position: "absolute", top: -60, left: -30, width: 200, height: 200,
            background: "radial-gradient(circle, rgba(139,92,246,.08) 0%, transparent 70%)",
            pointerEvents: "none"
          }} />

          <div style={{ marginBottom: 28, position: "relative" }}>
            <div style={{
              fontFamily: "'Outfit', sans-serif", fontSize: 20, fontWeight: 700,
              background: "linear-gradient(135deg, #a78bfa, #06b6d4)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              letterSpacing: -.3
            }}>
              IntelliDocs
            </div>
            <div style={{
              fontSize: 11, color: "#4a4f6e", marginTop: 3,
              fontFamily: "'JetBrains Mono',monospace", letterSpacing: 1.5
            }}>
              local · private · offline
            </div>
          </div>

          {/* Upload zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileRef.current.click()}
            style={{
              border: `1.5px dashed ${dragOver ? "#a78bfa" : "rgba(139,92,246,.2)"}`,
              borderRadius: 14, padding: "18px 12px", textAlign: "center",
              cursor: "pointer", transition: "all .25s ease", marginBottom: 14,
              background: dragOver
                ? "rgba(139,92,246,.08)"
                : "linear-gradient(135deg, rgba(139,92,246,.03), rgba(6,182,212,.03))",
              boxShadow: dragOver ? "0 0 25px rgba(139,92,246,.15)" : "none",
              position: "relative", overflow: "hidden"
            }}
          >
            {/* Shimmer effect on upload zone */}
            <div style={{
              position: "absolute", inset: 0, borderRadius: 14,
              background: "linear-gradient(90deg, transparent, rgba(139,92,246,.05), transparent)",
              backgroundSize: "200% 100%",
              animation: "shimmer 3s ease-in-out infinite",
              pointerEvents: "none"
            }} />
            <input ref={fileRef} type="file" accept=".pdf" style={{ display: "none" }}
              onChange={e => e.target.files[0] && uploadFile(e.target.files[0])} />
            {uploading ? (
              <div style={{ fontSize: 12, color: "#a78bfa", position: "relative" }}>
                <Spinner /> <span style={{ marginLeft: 6 }}>Ingesting…</span>
              </div>
            ) : (
              <div style={{ position: "relative" }}>
                <div style={{
                  fontSize: 22, marginBottom: 6,
                  background: "linear-gradient(135deg, #a78bfa, #06b6d4)",
                  WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                  fontWeight: 600
                }}>+</div>
                <div style={{ fontSize: 12, color: "#6b7094" }}>Drop PDF or click</div>
              </div>
            )}
          </div>

          {uploadStatus && (
            <div style={{
              fontSize: 11, padding: "8px 12px", borderRadius: 10, marginBottom: 12,
              background: uploadStatus.type === "success"
                ? "rgba(52,211,153,.08)"
                : "rgba(248,113,113,.08)",
              border: `1px solid ${uploadStatus.type === "success"
                ? "rgba(52,211,153,.2)"
                : "rgba(248,113,113,.2)"}`,
              color: uploadStatus.type === "success" ? "#34d399" : "#f87171",
              lineHeight: 1.5, animation: "fadeUp .2s ease"
            }}>
              {uploadStatus.msg}
            </div>
          )}

          {/* Doc list */}
          <div style={{ flex: 1, overflow: "auto" }}>
            {docs.length === 0 ? (
              <div style={{ fontSize: 12, color: "#2d3154", textAlign: "center", marginTop: 20 }}>
                No documents yet
              </div>
            ) : (
              <>
                <div style={{
                  fontSize: 11, color: "#6b7094", marginBottom: 10,
                  fontFamily: "'JetBrains Mono',monospace",
                  display: "flex", alignItems: "center", gap: 6
                }}>
                  <span style={{
                    display: "inline-block", width: 6, height: 6, borderRadius: "50%",
                    background: "linear-gradient(135deg, #a78bfa, #06b6d4)",
                    boxShadow: "0 0 6px rgba(139,92,246,.4)"
                  }} />
                  {docs.length} doc{docs.length !== 1 ? "s" : ""} · {totalChunks} chunks
                </div>
                {docs.map((d, i) => (
                  <div key={i} style={{
                    fontSize: 12, color: "#8b8fad", padding: "8px 10px",
                    borderRadius: 8, background: "rgba(139,92,246,.04)", marginBottom: 4,
                    border: "1px solid rgba(139,92,246,.08)", wordBreak: "break-all",
                    fontFamily: "'JetBrains Mono',monospace", lineHeight: 1.4,
                    transition: "all .15s"
                  }}>
                    {d}
                  </div>
                ))}
              </>
            )}
          </div>

          {docs.length > 0 && (
            <button onClick={clearDocs} style={{
              marginTop: 12, padding: "8px 0", background: "transparent",
              border: "1px solid rgba(248,113,113,.15)", borderRadius: 9, color: "#6b3a3a",
              fontSize: 12, cursor: "pointer", transition: "all .2s"
            }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = "rgba(248,113,113,.35)";
                e.currentTarget.style.color = "#f87171";
                e.currentTarget.style.background = "rgba(248,113,113,.06)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "rgba(248,113,113,.15)";
                e.currentTarget.style.color = "#6b3a3a";
                e.currentTarget.style.background = "transparent";
              }}
            >
              Clear all docs
            </button>
          )}

          {/* Model info */}
          <div style={{
            marginTop: 16, paddingTop: 14,
            borderTop: "1px solid rgba(139,92,246,.08)"
          }}>
            <div style={{
              fontSize: 10, color: "#3d4168",
              fontFamily: "'JetBrains Mono',monospace", lineHeight: 2.2
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: "#a78bfa", fontSize: 8 }}>●</span> LLM: gemma3
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: "#06b6d4", fontSize: 8 }}>●</span> Embed: nomic-embed-text
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: "#34d399", fontSize: 8 }}>●</span> DB: ChromaDB
              </div>
            </div>
          </div>
        </div>

        {/* Chat */}
        <div style={{
          flex: 1, display: "flex", flexDirection: "column", overflow: "hidden",
          background: "#08090d", position: "relative"
        }}>
          {/* Ambient background glow */}
          <div style={{
            position: "absolute", top: "10%", right: "10%", width: 400, height: 400,
            background: "radial-gradient(circle, rgba(139,92,246,.04) 0%, transparent 70%)",
            pointerEvents: "none"
          }} />
          <div style={{
            position: "absolute", bottom: "20%", left: "5%", width: 300, height: 300,
            background: "radial-gradient(circle, rgba(6,182,212,.03) 0%, transparent 70%)",
            pointerEvents: "none"
          }} />

          {/* Header */}
          <div style={{
            padding: "14px 24px", borderBottom: "1px solid rgba(139,92,246,.08)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            backdropFilter: "blur(12px)", background: "rgba(8,9,13,.8)",
            position: "relative", zIndex: 1
          }}>
            <div style={{
              fontFamily: "'Outfit', sans-serif", fontSize: 17, fontWeight: 600,
              background: "linear-gradient(135deg, #c4b5fd, #a78bfa)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
            }}>
              Knowledge Chat
            </div>
            {messages.length > 0 && (
              <button onClick={() => setMessages([])} style={{
                background: "rgba(139,92,246,.06)", border: "1px solid rgba(139,92,246,.15)",
                borderRadius: 8, padding: "5px 12px", fontSize: 11,
                color: "#8b8fad", cursor: "pointer", transition: "all .2s",
                fontFamily: "'Inter',sans-serif"
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = "rgba(139,92,246,.35)";
                  e.currentTarget.style.color = "#c4b5fd";
                  e.currentTarget.style.background = "rgba(139,92,246,.1)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = "rgba(139,92,246,.15)";
                  e.currentTarget.style.color = "#8b8fad";
                  e.currentTarget.style.background = "rgba(139,92,246,.06)";
                }}
              >
                + New chat
              </button>
            )}
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: "24px", position: "relative", zIndex: 1 }}>
            {messages.length === 0
              ? <EmptyState onSample={q => { setInput(q); ask(q); }} />
              : messages.map((m, i) => <Message key={i} msg={m} />)
            }
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{
            padding: "16px 24px", borderTop: "1px solid rgba(139,92,246,.08)",
            position: "relative", zIndex: 1, backdropFilter: "blur(12px)",
            background: "rgba(8,9,13,.8)"
          }}>
            <div style={{
              display: "flex", gap: 10,
              background: "rgba(255,255,255,.03)",
              border: "1px solid rgba(139,92,246,.12)", borderRadius: 16, padding: "12px 16px",
              alignItems: "flex-end",
              transition: "all .2s",
              boxShadow: "0 0 20px rgba(139,92,246,.03)"
            }}
              onFocus={e => {
                e.currentTarget.style.borderColor = "rgba(139,92,246,.3)";
                e.currentTarget.style.boxShadow = "0 0 30px rgba(139,92,246,.08)";
              }}
              onBlur={e => {
                e.currentTarget.style.borderColor = "rgba(139,92,246,.12)";
                e.currentTarget.style.boxShadow = "0 0 20px rgba(139,92,246,.03)";
              }}
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
                placeholder={docs.length === 0 ? "Upload a PDF first…" : "Ask anything about your documents…"}
                disabled={asking || docs.length === 0}
                rows={1}
                style={{
                  flex: 1, background: "transparent", border: "none", outline: "none",
                  color: "#e4e2f0", fontSize: 14, fontFamily: "'Inter',sans-serif",
                  resize: "none", lineHeight: 1.6, maxHeight: 120, overflow: "auto"
                }}
              />
              <button
                onClick={() => ask(input)}
                disabled={asking || !input.trim() || docs.length === 0}
                style={{
                  width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                  background: (!asking && input.trim() && docs.length > 0)
                    ? "linear-gradient(135deg, #8b5cf6, #06b6d4)"
                    : "rgba(255,255,255,.04)",
                  border: "none",
                  cursor: (!asking && input.trim()) ? "pointer" : "default",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all .2s",
                  boxShadow: (!asking && input.trim() && docs.length > 0)
                    ? "0 0 20px rgba(139,92,246,.3)"
                    : "none"
                }}
              >
                {asking
                  ? <Spinner />
                  : <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2 7h10M8 3l4 4-4 4" stroke={input.trim() && docs.length > 0 ? "#ffffff" : "#3d4168"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                }
              </button>
            </div>
            <div style={{
              fontSize: 10, color: "#2d3154", textAlign: "center", marginTop: 8,
              fontFamily: "'JetBrains Mono',monospace"
            }}>
              Enter to send · Shift+Enter for new line · all processing is local
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
