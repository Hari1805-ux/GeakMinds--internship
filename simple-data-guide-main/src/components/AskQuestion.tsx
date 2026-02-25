import { useState, useCallback, useRef, useEffect } from "react";
import { MessageCircle, Send, Loader2, Bot, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { streamAI } from "@/lib/aiStream";
import type { DatasetSummary, CorrelationPair } from "@/lib/csvAnalysis";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AskQuestionProps {
  summary: DatasetSummary;
  correlations: CorrelationPair[];
}

function buildSummaryText(summary: DatasetSummary, correlations: CorrelationPair[]): string {
  const lines: string[] = [];
  lines.push(`Dataset: ${summary.rows} rows × ${summary.columns} columns`);
  lines.push(`Total missing: ${summary.totalMissing} (${summary.totalMissingPct.toFixed(1)}%)`);
  lines.push(`Duplicate rows: ${summary.duplicateRows}`);
  lines.push("");
  for (const col of summary.columnStats) {
    let info = `- ${col.name} (${col.type}): ${col.count - col.missing} non-null, ${col.missingPct.toFixed(1)}% missing, ${col.unique} unique`;
    if (col.type === "numeric" && col.mean !== undefined) {
      info += ` | mean=${col.mean.toFixed(2)}, std=${col.std?.toFixed(2)}, min=${col.min}, max=${col.max}`;
    }
    if (col.type === "categorical" && col.topValues) {
      info += ` | top: ${col.topValues.slice(0, 5).map(v => `${v.value}(${v.count})`).join(", ")}`;
    }
    lines.push(info);
  }
  if (correlations.length > 0) {
    lines.push("\nCorrelations:");
    correlations.slice(0, 5).forEach(c => lines.push(`- ${c.col1} ↔ ${c.col2}: ${c.correlation.toFixed(3)}`));
  }
  return lines.join("\n");
}

const EXAMPLE_QUESTIONS = [
  "Which column has the most missing values?",
  "Are there any strong correlations?",
  "What outliers should I worry about?",
  "Give me a data quality score",
];

const AskQuestion = ({ summary, correlations }: AskQuestionProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const ask = useCallback(
    (question: string) => {
      if (!question.trim() || isLoading) return;
      const userMsg: Message = { role: "user", content: question.trim() };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsLoading(true);

      let assistantContent = "";

      streamAI({
        datasetSummary: buildSummaryText(summary, correlations),
        type: "question",
        question: question.trim(),
        onDelta: (chunk) => {
          assistantContent += chunk;
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last?.role === "assistant") {
              return prev.map((m, i) =>
                i === prev.length - 1 ? { ...m, content: assistantContent } : m
              );
            }
            return [...prev, { role: "assistant", content: assistantContent }];
          });
        },
        onDone: () => setIsLoading(false),
        onError: (err) => {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: `⚠️ Error: ${err}` },
          ]);
          setIsLoading(false);
        },
      });
    },
    [summary, correlations, isLoading]
  );

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-5 border-b border-border/50 flex items-center gap-2">
        <MessageCircle className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Ask About Your Data
        </h3>
      </div>

      <div ref={scrollRef} className="p-5 space-y-4 max-h-[400px] overflow-y-auto">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground text-center">
              Ask any question about your dataset in plain English:
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {EXAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  className="text-xs px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Bot className="w-4 h-4 text-primary" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              }`}
            >
              {msg.role === "assistant" ? (
                <div className="prose prose-invert prose-sm max-w-none prose-p:text-secondary-foreground prose-li:text-secondary-foreground prose-strong:text-foreground">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                  {isLoading && i === messages.length - 1 && (
                    <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5" />
                  )}
                </div>
              ) : (
                msg.content
              )}
            </div>
            {msg.role === "user" && (
              <div className="w-7 h-7 rounded-lg bg-accent/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                <User className="w-4 h-4 text-accent" />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-border/50">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your data…"
            disabled={isLoading}
            className="flex-1 bg-secondary text-sm rounded-lg px-4 py-2.5 text-foreground placeholder:text-muted-foreground border border-border/50 focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AskQuestion;
