import { useEffect, useState } from "react";

export default function Popup() {
  const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;

  const [highlights, setHighlights] = useState([]);
  const [summarizingId, setSummarizingId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHighlights();

    const listener = (changes, area) => {
      if (area === "local" && changes.highlights) {
        setHighlights(changes.highlights.newValue || []);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  async function summarizeHighlight(id, text) {
    setSummarizingId(id);
    try {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
              {
                role: "user",
                content: `Summarize this in one short sentence:\n\n${text}`,
              },
            ],
            max_tokens: 60,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Groq request failed");
      }

      const summary =
        data.choices?.[0]?.message?.content?.trim() || "No summary returned.";

      const updatedHighlights = highlights.map((h) =>
        h.id === id ? { ...h, summary } : h,
      );
      setHighlights(updatedHighlights);
      chrome.storage.local.set({ highlights: updatedHighlights });
    } catch (err) {
      const updatedHighlights = highlights.map((h) =>
        h.id === id ? { ...h, summary: `Error: ${err.message}` } : h,
      );
      setHighlights(updatedHighlights);
    } finally {
      setSummarizingId(null);
    }
  }
  function loadHighlights() {
    chrome.storage.local.get(["highlights"], (result) => {
      setHighlights(result?.highlights || []);
      setLoading(false);
    });
  }

  function deleteHighlight(id) {
    const updatedHighlights = highlights?.filter((val) => val?.id !== id);

    setHighlights(updatedHighlights);

    chrome.storage.local.set({ highlights: updatedHighlights });
  }
  return (
    <div
      style={{
        width: "320px",
        maxHeight: "480px",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div style={{ padding: "12px", borderBottom: "1px solid #e5e7eb" }}>
        <h2 style={{ margin: 0, fontSize: "16px" }}>Saved Highlights</h2>
        <span style={{ fontSize: "12px", color: "#6b7280" }}>
          {highlights.length} saved
        </span>
      </div>

      <div style={{ maxHeight: "420px", overflowY: "auto" }}>
        {loading && (
          <p style={{ padding: "12px", fontSize: "13px", color: "#6b7280" }}>
            Loading...
          </p>
        )}

        {!loading && highlights.length === 0 && (
          <p style={{ padding: "12px", fontSize: "13px", color: "#6b7280" }}>
            No highlights yet. Select text on any page to save one.
          </p>
        )}

        {highlights.map((h) => (
          <div
            key={h.id}
            style={{
              padding: "10px 12px",
              borderBottom: "1px solid #f3f4f6",
            }}
          >
            <p
              style={{
                margin: "0 0 6px 0",
                fontSize: "13px",
                lineHeight: "1.4",
              }}
            >
              {h.text}
            </p>
            {h.summary && (
              <p
                style={{
                  margin: "0 0 6px 0",
                  fontSize: "12px",
                  fontStyle: "italic",
                  color: "#2563eb",
                  background: "#eff6ff",
                  padding: "6px",
                  borderRadius: "4px",
                }}
              >
                {h.summary}
              </p>
            )}
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => summarizeHighlight(h.id, h.text)}
                disabled={summarizingId === h.id}
                style={{
                  fontSize: "11px",
                  color: "#2563eb",
                  background: "none",
                  border: "none",
                  cursor: summarizingId === h.id ? "default" : "pointer",
                }}
              >
                {summarizingId === h.id ? "Summarizing..." : "Summarize"}
              </button>
              <button
                onClick={() => deleteHighlight(h.id)}
                style={{
                  fontSize: "11px",
                  color: "#dc2626",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
