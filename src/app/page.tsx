"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase, Question } from "@/lib/supabase";

// ─── Branch definitions ───
const BRANCHES: Record<string, { name: string; icon: string; color: string }> = {
  "01_identity":      { name: "זהות",       icon: "🪪", color: "#8B5CF6" },
  "02_clients":       { name: "לקוחות",     icon: "👥", color: "#3B82F6" },
  "03_suppliers":     { name: "ספקים",      icon: "🏢", color: "#F97316" },
  "04_products":      { name: "מוצרים",     icon: "📦", color: "#10B981" },
  "05_processes":     { name: "תהליכים",    icon: "⚙️", color: "#06B6D4" },
  "06_regulation":    { name: "רגולציה",    icon: "📜", color: "#EF4444" },
  "07_finances":      { name: "כספים",      icon: "💰", color: "#EAB308" },
  "08_marketing":     { name: "שיווק",      icon: "📣", color: "#EC4899" },
  "09_infrastructure":{ name: "תשתיות",     icon: "🔧", color: "#6B7280" },
  "10_architecture":  { name: "ארכיטקטורה", icon: "🏗️", color: "#94A3B8" },
  "field_docs":       { name: "מסמכי שטח",  icon: "📄", color: "#A78BFA" },
};

const PRIORITY_MAP: Record<string, { color: string; label: string }> = {
  critical: { color: "#EF4444", label: "קריטי" },
  high:     { color: "#F97316", label: "גבוה" },
  medium:   { color: "#EAB308", label: "בינוני" },
  low:      { color: "#6B7280", label: "נמוך" },
};

export default function Dashboard() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "empty" | "filled" | "critical">("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [saveMsg, setSaveMsg] = useState<{ id: number; msg: string; ok: boolean } | null>(null);
  const [mobileNav, setMobileNav] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("questionnaire")
      .select("*")
      .order("question_number", { ascending: true });
    if (err) {
      setError(err.message);
    } else {
      setQuestions(data as Question[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSave = async (q: Question) => {
    const newStatus = editText.trim() ? "filled" : "empty";
    const { error: err } = await supabase
      .from("questionnaire")
      .update({ answer: editText, status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", q.id);
    if (err) {
      setSaveMsg({ id: q.id, msg: `שגיאה: ${err.message}`, ok: false });
    } else {
      setQuestions((prev) =>
        prev.map((x) => x.id === q.id ? { ...x, answer: editText, status: newStatus as Question["status"], updated_at: new Date().toISOString() } : x)
      );
      setSaveMsg({ id: q.id, msg: `נשמר ✅ ${new Date().toLocaleTimeString("he-IL")}`, ok: true });
      setEditingId(null);
    }
    setTimeout(() => setSaveMsg(null), 3000);
  };

  const filled = useMemo(() => questions.filter((q) => q.status === "filled" || q.status === "verified").length, [questions]);
  const total = questions.length;
  const pct = total ? Math.round((filled / total) * 100) : 0;

  const branchQuestions = useMemo(() => {
    if (!selectedBranch) return [];
    let list = questions.filter((q) => q.branch === selectedBranch);
    if (filter === "empty") list = list.filter((q) => q.status === "empty");
    else if (filter === "filled") list = list.filter((q) => q.status === "filled" || q.status === "verified");
    else if (filter === "critical") list = list.filter((q) => q.priority === "critical");
    return list;
  }, [questions, selectedBranch, filter]);

  const branchStats = useMemo(() => {
    const stats: Record<string, { total: number; filled: number }> = {};
    for (const q of questions) {
      if (!stats[q.branch]) stats[q.branch] = { total: 0, filled: 0 };
      stats[q.branch].total++;
      if (q.status === "filled" || q.status === "verified") stats[q.branch].filled++;
    }
    return stats;
  }, [questions]);

  const priorityStats = useMemo(() => {
    const s: Record<string, { total: number; filled: number }> = {
      critical: { total: 0, filled: 0 }, high: { total: 0, filled: 0 },
      medium: { total: 0, filled: 0 }, low: { total: 0, filled: 0 }
    };
    for (const q of questions) {
      if (s[q.priority]) {
        s[q.priority].total++;
        if (q.status !== "empty") s[q.priority].filled++;
      }
    }
    return s;
  }, [questions]);

  const criticalEmpty = useMemo(() => questions.filter((q) => q.priority === "critical" && q.status === "empty"), [questions]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button className="md:hidden text-2xl" onClick={() => setMobileNav(!mobileNav)}>☰</button>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white">🧠 LENNY — דשבורד ידע</h1>
              <p className="text-xs text-slate-400">seelD פיננסים וביטוח</p>
            </div>
          </div>
          <button onClick={fetchAll} className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-sm transition-colors">
            🔄 רענן
          </button>
        </div>
        <div className="mt-2 bg-slate-800 rounded-full h-5 overflow-hidden relative">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{ width: `${pct}%`, background: "linear-gradient(90deg, #10B981, #06B6D4)" }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
            {filled}/{total} ({pct}%)
          </span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR */}
        <aside className={`${mobileNav ? "block" : "hidden"} md:block w-56 shrink-0 bg-slate-900 border-l border-slate-800 overflow-y-auto`}>
          <nav className="p-2 space-y-1">
            <button
              onClick={() => { setSelectedBranch(null); setMobileNav(false); }}
              className={`w-full text-right px-3 py-2 rounded text-sm transition-colors ${!selectedBranch ? "bg-slate-700 text-white" : "hover:bg-slate-800 text-slate-300"}`}
            >
              📊 סקירה כללית
            </button>
            {Object.entries(BRANCHES).map(([key, b]) => {
              const s = branchStats[key];
              const bPct = s ? Math.round((s.filled / s.total) * 100) : 0;
              return (
                <button
                  key={key}
                  onClick={() => { setSelectedBranch(key); setFilter("all"); setMobileNav(false); }}
                  className={`w-full text-right px-3 py-2 rounded text-sm transition-colors flex items-center gap-2 ${selectedBranch === key ? "bg-slate-700 text-white" : "hover:bg-slate-800 text-slate-300"}`}
                >
                  <span>{b.icon}</span>
                  <span className="flex-1">{b.name}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: b.color + "22", color: b.color }}>
                    {s ? `${bPct}%` : "0%"}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* MAIN */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin w-8 h-8 border-4 border-cyan-400 border-t-transparent rounded-full" />
            </div>
          ) : error ? (
            <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-300">{error}</div>
          ) : !selectedBranch ? (
            <div className="space-y-6">
              {/* Priority cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(["critical", "high", "medium", "low"] as const).map((p) => {
                  const ps = priorityStats[p];
                  return (
                    <div key={p} className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: PRIORITY_MAP[p].color }} />
                        <span className="text-sm font-medium">{PRIORITY_MAP[p].label}</span>
                      </div>
                      <div className="text-2xl font-bold" style={{ color: PRIORITY_MAP[p].color }}>
                        {ps.filled}/{ps.total}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Branch grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(BRANCHES).map(([key, b]) => {
                  const s = branchStats[key];
                  const bPct = s ? Math.round((s.filled / s.total) * 100) : 0;
                  return (
                    <button
                      key={key}
                      onClick={() => { setSelectedBranch(key); setFilter("all"); }}
                      className="bg-slate-900 border border-slate-800 rounded-lg p-4 text-right hover:border-slate-600 transition-colors"
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-2xl">{b.icon}</span>
                        <span className="font-bold text-white">{b.name}</span>
                        <span className="mr-auto text-sm" style={{ color: b.color }}>{s?.total || 0} שאלות</span>
                      </div>
                      <div className="bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${bPct}%`, backgroundColor: b.color }} />
                      </div>
                      <div className="text-xs text-slate-400 mt-1">{bPct}% הושלם</div>
                    </button>
                  );
                })}
              </div>

              {/* Critical empty */}
              {criticalEmpty.length > 0 && (
                <div className="bg-red-950/30 border border-red-900 rounded-lg p-4">
                  <h3 className="font-bold text-red-400 mb-3">🚨 שאלות קריטיות ללא מענה ({criticalEmpty.length})</h3>
                  <div className="space-y-2">
                    {criticalEmpty.map((q) => (
                      <button
                        key={q.id}
                        onClick={() => { setSelectedBranch(q.branch); setFilter("all"); }}
                        className="w-full text-right bg-slate-900/50 border border-slate-800 rounded p-2 hover:border-red-700 transition-colors text-sm"
                      >
                        <span className="text-slate-400 ml-2">#{q.question_number}</span>
                        <span className="text-xs px-1.5 py-0.5 rounded ml-2" style={{ backgroundColor: BRANCHES[q.branch]?.color + "22", color: BRANCHES[q.branch]?.color }}>
                          {BRANCHES[q.branch]?.name || q.branch}
                        </span>
                        {q.question_text}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Branch detail */
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => setSelectedBranch(null)} className="text-slate-400 hover:text-white transition-colors text-xl">→</button>
                <span className="text-3xl">{BRANCHES[selectedBranch]?.icon}</span>
                <h2 className="text-xl font-bold text-white">{BRANCHES[selectedBranch]?.name}</h2>
                <span className="text-sm text-slate-400">({branchQuestions.length} שאלות)</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {([
                  ["all", "הכל"],
                  ["empty", "חסרים"],
                  ["filled", "מלאים"],
                  ["critical", "קריטיים"],
                ] as const).map(([f, label]) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded text-sm transition-colors ${filter === f ? "bg-cyan-700 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {branchQuestions.length === 0 ? (
                  <div className="text-center text-slate-500 py-12">אין שאלות מתאימות לסינון שנבחר</div>
                ) : (
                  branchQuestions.map((q) => (
                    <div key={q.id} className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                      <button
                        onClick={() => {
                          if (editingId === q.id) { setEditingId(null); }
                          else { setEditingId(q.id); setEditText(q.answer || ""); }
                        }}
                        className="w-full text-right px-4 py-3 flex items-center gap-3 hover:bg-slate-800/50 transition-colors"
                      >
                        <span className="text-xs text-slate-500 font-mono">#{q.question_number}</span>
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-medium shrink-0"
                          style={{ backgroundColor: PRIORITY_MAP[q.priority]?.color + "22", color: PRIORITY_MAP[q.priority]?.color }}
                        >
                          {PRIORITY_MAP[q.priority]?.label}
                        </span>
                        {q.status !== "empty" && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-900/40 text-emerald-400 shrink-0">✅ מלא</span>
                        )}
                        <span className="font-medium text-white flex-1">{q.question_text}</span>
                        <span className="text-slate-500 text-lg">{editingId === q.id ? "▲" : "▼"}</span>
                      </button>

                      {editingId === q.id && (
                        <div className="border-t border-slate-800 p-4 bg-slate-950/50">
                          <textarea
                            autoFocus
                            dir="rtl"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={4}
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-slate-200 resize-y focus:outline-none focus:ring-2 focus:ring-cyan-600 text-sm"
                            placeholder="הקלד תשובה כאן..."
                          />
                          <div className="flex items-center gap-3 mt-2">
                            <button
                              onClick={() => handleSave(q)}
                              className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded text-sm font-medium transition-colors"
                            >
                              💾 שמור
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded text-sm transition-colors"
                            >
                              ביטול
                            </button>
                            {saveMsg && saveMsg.id === q.id && (
                              <span className={`text-sm ${saveMsg.ok ? "text-emerald-400" : "text-red-400"}`}>{saveMsg.msg}</span>
                            )}
                          </div>
                          {q.answer && editText !== q.answer && (
                            <div className="mt-2 text-xs text-slate-500">תשובה קיימת: {q.answer.slice(0, 100)}{q.answer.length > 100 ? "..." : ""}</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
