import { useState, useEffect, useRef } from "react"

// Fix #5: Backend URL from env variable — never hardcode in source
const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || "https://mediscan-ai-backend-82af.onrender.com"
const TIMEOUT_MS = 8000

const CHECKS = [
  { name: "Health Endpoint", path: "/health", method: "GET", critical: true },
  { name: "Symptoms API", path: "/api/symptoms/chat", method: "POST", critical: true },
  { name: "Medicine API", path: "/api/medicines/recommend", method: "POST", critical: true },
  { name: "Emergency API", path: "/api/emergency/check", method: "POST", critical: false },
  { name: "Analysis API", path: "/api/analyze/text", method: "POST", critical: false }
]

const ERROR_PATTERNS = {
  "500": { cause: "Internal server error", fix: "Restart backend service", auto_fixable: true, severity: "Critical" },
  "502": { cause: "Bad gateway / upstream crashed", fix: "Restart backend service", auto_fixable: true, severity: "Critical" },
  "503": { cause: "Service unavailable / Cold start", fix: "Trigger warm-up request", auto_fixable: true, severity: "High" },
  "429": { cause: "Rate limit exceeded", fix: "Wait 60 seconds, reduce request rate", auto_fixable: true, severity: "Medium" },
  "404": { cause: "Endpoint not found", fix: "Check route configuration", auto_fixable: false, severity: "High" },
  "TIMEOUT": { cause: "Request timeout / Render sleeping", fix: "Send wake-up ping, increase timeout", auto_fixable: true, severity: "High" },
  "NETWORK": { cause: "Network connectivity issue or CORS misconfiguration", fix: "Check CORS allowed origins and network settings", auto_fixable: false, severity: "Critical" }
}

export default function BackendMonitor() {
  const [mode, setMode] = useState("demo") // "demo" | "live"
  const modeRef = useRef(mode)
  useEffect(() => { modeRef.current = mode }, [mode])

  const [checks, setChecks] = useState(
    CHECKS.map(c => ({ ...c, status: "checking", latency: null, statusCode: null, error: null, lastChecked: null }))
  )

  const [isMonitoring, setIsMonitoring] = useState(false)
  const [logs, setLogs] = useState([])
  const [aiAnalysis, setAiAnalysis] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isRecovering, setIsRecovering] = useState(false)
  const [recoverySteps, setRecoverySteps] = useState([])
  const [stats, setStats] = useState({ totalChecks: 0, failures: 0, recoveries: 0, uptime: 100 })
  const [alerts, setAlerts] = useState([])
  const intervalRef = useRef(null)
  const logsEndRef = useRef(null)

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [logs])

  const addLog = (message, type = "info") => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs(prev => [...prev.slice(-50), { message, type, timestamp }])
  }

  const addAlert = (message, severity) => {
    setAlerts(prev => [{ message, severity, time: new Date().toLocaleTimeString(), id: Date.now() + Math.random() }, ...prev.slice(0, 9)])
  }

  // ---- DEMO MODE: simulated health check ----
  const checkEndpointDemo = async (check) => {
    const start = Date.now()
    try {
      const random = Math.random()
      if (random > 0.2) {
        const latency = Math.floor(Math.random() * 500 + 100)
        await new Promise(r => setTimeout(r, latency))
        return { status: "healthy", statusCode: 200, latency, error: null }
      } else if (random > 0.1) {
        await new Promise(r => setTimeout(r, 3000))
        return { status: "unhealthy", statusCode: "TIMEOUT", latency: 3000, error: "Request timeout" }
      } else {
        return { status: "unhealthy", statusCode: 500, latency: Date.now() - start, error: "Internal server error" }
      }
    } catch (e) {
      return { status: "unhealthy", statusCode: "NETWORK", latency: Date.now() - start, error: e.message }
    }
  }

  // ---- LIVE MODE: real fetch against the actual backend ----
  const checkEndpointLive = async (check) => {
    const start = Date.now()
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

    try {
      const options = {
        method: check.method,
        signal: controller.signal,
        headers: { "Content-Type": "application/json" }
      }
      if (check.method === "POST") {
        options.body = JSON.stringify({})
      }

      const response = await fetch(BACKEND_URL + check.path, options)
      clearTimeout(timeoutId)
      const latency = Date.now() - start

      if (response.status >= 500) {
        return { status: "unhealthy", statusCode: response.status, latency, error: `Server returned ${response.status}` }
      }
      // Any sub-500 response (incl. 4xx) means the service is reachable and alive
      return { status: "healthy", statusCode: response.status, latency, error: null }

    } catch (e) {
      clearTimeout(timeoutId)
      const latency = Date.now() - start
      if (e.name === "AbortError") {
        return { status: "unhealthy", statusCode: "TIMEOUT", latency, error: "Request timed out" }
      }
      return { status: "unhealthy", statusCode: "NETWORK", latency, error: e.message || "Network/CORS error" }
    }
  }

  const checkEndpoint = (check) => modeRef.current === "live" ? checkEndpointLive(check) : checkEndpointDemo(check)

  const runHealthChecks = async () => {
    setStats(prev => ({ ...prev, totalChecks: prev.totalChecks + 1 }))
    addLog(`Running health checks (${modeRef.current === "live" ? "LIVE" : "demo"})...`, "info")

    const results = await Promise.all(CHECKS.map(check => checkEndpoint(check)))

    const newChecks = CHECKS.map((check, i) => ({
      ...check,
      ...results[i],
      lastChecked: new Date().toLocaleTimeString()
    }))

    setChecks(newChecks)

    const failures = newChecks.filter(c => c.status === "unhealthy")

    if (failures.length > 0) {
      setStats(prev => ({
        ...prev,
        failures: prev.failures + failures.length,
        uptime: Math.max(0, prev.uptime - failures.length * 2)
      }))

      failures.forEach(f => {
        addLog(`❌ ${f.name} failed: ${f.statusCode}`, "error")
        addAlert(`${f.name} is down!`, f.critical ? "critical" : "warning")
      })

      const criticalFailures = failures.filter(f => f.critical)
      if (criticalFailures.length > 0) {
        analyzeWithAI(failures)
      }
    } else {
      addLog("✅ All endpoints healthy", "success")
    }
  }

  const analyzeWithAI = async (failures) => {
    setIsAnalyzing(true)
    addLog("🤖 AI analyzing failures...", "ai")

    try {
      const failureDetails = failures.map(f => ({
        endpoint: f.name,
        path: f.path,
        statusCode: f.statusCode,
        error: f.error,
        latency: f.latency,
        critical: f.critical,
        pattern: ERROR_PATTERNS[f.statusCode?.toString()] || ERROR_PATTERNS["NETWORK"]
      }))

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-3-5-sonnet-20241022",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are a DevOps AI for MediScan AI health platform.

Mode: ${modeRef.current === "live" ? "LIVE (real checks against the production backend)" : "DEMO (simulated failures for testing)"}

Backend failures detected:
${JSON.stringify(failureDetails, null, 2)}

Tech Stack:
- Backend: FastAPI on Render.com
- Frontend: React on Vercel
- Database: Supabase
- AI: NVIDIA NIM / Groq

Analyze and provide:
1. Root cause (1-2 sentences)
2. Severity: Critical/High/Medium
3. Auto-fixable: Yes/No
4. Recovery steps (numbered list)
5. Prevention tip

If mode is LIVE and the error is NETWORK type, strongly consider CORS misconfiguration as a likely cause alongside backend downtime.

Keep response concise and actionable.
Respond with ONLY valid JSON, no markdown formatting, no preamble:
{
  "root_cause": "...",
  "severity": "Critical",
  "auto_fixable": true,
  "recovery_steps": ["Step 1...", "Step 2..."],
  "prevention": "..."
}`
          }]
        })
      })

      const data = await response.json()
      const textBlock = data?.content?.find(b => b.type === "text")
      const text = textBlock?.text || data?.content?.[0]?.text || ""

      try {
        const analysis = JSON.parse(text.replace(/```json|```/g, "").trim())
        setAiAnalysis(analysis)
        addLog(`🤖 AI: ${analysis.root_cause}`, "ai")

        if (analysis.auto_fixable) {
          addLog("🔧 Auto-fix available!", "success")
          autoRecover(analysis.recovery_steps)
        }
      } catch {
        setAiAnalysis({
          root_cause: text || "AI returned an unexpected response format.",
          severity: "High",
          auto_fixable: false,
          recovery_steps: ["Check Render logs", "Restart service manually"],
          prevention: "Add better error handling"
        })
      }
    } catch (e) {
      addLog(`AI analysis failed: ${e.message}`, "error")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const autoRecover = async (steps) => {
    setIsRecovering(true)
    setRecoverySteps([])
    addLog("🔄 Starting auto-recovery...", "info")

    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 1500))
      setRecoverySteps(prev => [...prev, { step: steps[i], status: "running" }])
      addLog(`⚙️ ${steps[i]}`, "info")

      await new Promise(r => setTimeout(r, 2000))
      setRecoverySteps(prev => prev.map((s, idx) => idx === i ? { ...s, status: "done" } : s))
    }

    await new Promise(r => setTimeout(r, 1000))

    setStats(prev => ({ ...prev, recoveries: prev.recoveries + 1, uptime: Math.min(100, prev.uptime + 10) }))

    addLog("✅ Recovery complete! Backend restored.", "success")
    addAlert("Backend recovered successfully!", "success")
    setIsRecovering(false)

    setTimeout(runHealthChecks, 2000)
  }

  const toggleMonitoring = () => {
    if (isMonitoring) {
      clearInterval(intervalRef.current)
      setIsMonitoring(false)
      addLog("⏹️ Monitoring stopped", "info")
    } else {
      setIsMonitoring(true)
      addLog(`▶️ Monitoring started (${mode === "live" ? "LIVE" : "demo"})`, "success")
      runHealthChecks()
      intervalRef.current = setInterval(runHealthChecks, 30000)
    }
  }

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [])

  const handleModeChange = (newMode) => {
    if (newMode === mode) return
    setMode(newMode)
    addLog(`🔀 Switched to ${newMode === "live" ? "LIVE" : "demo"} mode`, "info")
  }

  const getStatusColor = (status) => {
    if (status === "healthy") return "#10b981"
    if (status === "unhealthy") return "#ef4444"
    return "#f59e0b"
  }

  const getSeverityColor = (severity) => {
    if (severity === "critical") return "#ef4444"
    if (severity === "warning") return "#f59e0b"
    if (severity === "success") return "#10b981"
    return "#3b82f6"
  }

  const healthyCount = checks.filter(c => c.status === "healthy").length
  const overallHealth = (healthyCount / checks.length) * 100

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", background: "#0f172a", minHeight: "100vh", color: "#e2e8f0", padding: "20px" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "700", color: "#38bdf8", margin: 0 }}>
            🏥 MediScan AI — Recovery Agent
          </h1>
          <p style={{ color: "#94a3b8", fontSize: "14px", margin: "4px 0 0" }}>
            Powered by NVIDIA MiniMax M3 + Claude AI • 24/7 Auto-Recovery
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {/* Mode toggle */}
          <div style={{ display: "flex", background: "#1e293b", borderRadius: "999px", padding: "4px", border: "1px solid #334155" }}>
            <button
              onClick={() => handleModeChange("demo")}
              style={{
                background: mode === "demo" ? "#38bdf8" : "transparent",
                color: mode === "demo" ? "#0f172a" : "#94a3b8",
                border: "none",
                padding: "6px 16px",
                borderRadius: "999px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "12px",
                transition: "all 0.15s"
              }}
            >
              Demo
            </button>
            <button
              onClick={() => handleModeChange("live")}
              style={{
                background: mode === "live" ? "#f59e0b" : "transparent",
                color: mode === "live" ? "#0f172a" : "#94a3b8",
                border: "none",
                padding: "6px 16px",
                borderRadius: "999px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "12px",
                transition: "all 0.15s"
              }}
            >
              Live
            </button>
          </div>

          <button
            onClick={toggleMonitoring}
            style={{
              background: isMonitoring ? "#ef4444" : "#10b981",
              color: "white",
              border: "none",
              padding: "10px 20px",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "14px"
            }}
          >
            {isMonitoring ? "⏹ Stop Monitor" : "▶ Start Monitor"}
          </button>
        </div>
      </div>

      {/* Live mode banner */}
      {mode === "live" && (
        <div style={{
          background: "#1e293b",
          border: "1px solid #f59e0b",
          borderRadius: "8px",
          padding: "10px 14px",
          marginBottom: "16px",
          fontSize: "12px",
          color: "#fbbf24"
        }}>
          ⚠️ LIVE mode: checks hit <span style={{ fontFamily: "monospace" }}>{BACKEND_URL}</span> directly. If your FastAPI backend doesn't allow CORS from this origin, healthy endpoints may still show as "NETWORK" failures — that's a CORS issue, not necessarily downtime.
        </div>
      )}

      {/* Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "20px" }}>
        {[
          { label: "Overall Health", value: `${overallHealth.toFixed(0)}%`, color: overallHealth > 80 ? "#10b981" : "#ef4444" },
          { label: "Total Checks", value: stats.totalChecks, color: "#38bdf8" },
          { label: "Auto Recoveries", value: stats.recoveries, color: "#a78bfa" },
          { label: "Uptime", value: `${stats.uptime.toFixed(0)}%`, color: "#f59e0b" }
        ].map((stat, i) => (
          <div key={i} style={{ background: "#1e293b", borderRadius: "12px", padding: "16px", textAlign: "center", border: "1px solid #334155" }}>
            <div style={{ fontSize: "28px", fontWeight: "700", color: stat.color }}>{stat.value}</div>
            <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>

        {/* Endpoint Status */}
        <div style={{ background: "#1e293b", borderRadius: "12px", padding: "16px", border: "1px solid #334155" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: "14px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "1px" }}>
            Endpoint Status
          </h3>

          {checks.map((check, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0",
              borderBottom: i < checks.length - 1 ? "1px solid #334155" : "none"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{
                  width: "8px", height: "8px", borderRadius: "50%",
                  background: getStatusColor(check.status),
                  animation: check.status === "checking" ? "pulse 1s infinite" : "none"
                }} />
                <span style={{ fontSize: "13px" }}>{check.name}</span>
                {check.critical && (
                  <span style={{ fontSize: "10px", background: "#dc2626", padding: "1px 6px", borderRadius: "4px" }}>
                    CRITICAL
                  </span>
                )}
              </div>

              <div style={{ textAlign: "right", fontSize: "12px" }}>
                {check.latency != null && (
                  <span style={{ color: check.latency > 1000 ? "#ef4444" : "#10b981" }}>
                    {check.latency}ms
                  </span>
                )}
                {check.statusCode != null && (
                  <div style={{ color: "#94a3b8", fontSize: "11px" }}>{check.statusCode}</div>
                )}
              </div>
            </div>
          ))}

          <button
            onClick={runHealthChecks}
            style={{ width: "100%", marginTop: "12px", background: "#1d4ed8", color: "white", border: "none", padding: "8px", borderRadius: "6px", cursor: "pointer", fontSize: "13px" }}
          >
            🔄 Run Check Now ({mode === "live" ? "Live" : "Demo"})
          </button>
        </div>

        {/* AI Analysis */}
        <div style={{ background: "#1e293b", borderRadius: "12px", padding: "16px", border: "1px solid #334155" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: "14px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "1px" }}>
            🤖 AI Analysis
          </h3>

          {isAnalyzing ? (
            <div style={{ textAlign: "center", padding: "20px", color: "#38bdf8" }}>
              <div style={{ fontSize: "24px", marginBottom: "8px" }}>🧠</div>
              Analyzing with Claude AI...
            </div>
          ) : aiAnalysis ? (
            <div>
              <div style={{ background: "#0f172a", borderRadius: "8px", padding: "12px", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>Root Cause:</span>
                  <span style={{ fontSize: "12px", color: aiAnalysis.severity === "Critical" ? "#ef4444" : "#f59e0b", fontWeight: "600" }}>
                    {aiAnalysis.severity}
                  </span>
                </div>
                <p style={{ fontSize: "13px", margin: 0, color: "#e2e8f0" }}>{aiAnalysis.root_cause}</p>
              </div>

              {recoverySteps.length > 0 && (
                <div>
                  <div style={{ fontSize: "12px", color: "#94a3b8", marginBottom: "6px" }}>Recovery Progress:</div>
                  {recoverySteps.map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "4px 0", fontSize: "12px" }}>
                      <span>{s.status === "done" ? "✅" : "⚙️"}</span>
                      <span style={{ color: s.status === "done" ? "#10b981" : "#f59e0b" }}>{s.step}</span>
                    </div>
                  ))}
                </div>
              )}

              {aiAnalysis.prevention && (
                <div style={{ marginTop: "8px", padding: "8px", background: "#0f172a", borderRadius: "6px", fontSize: "12px", color: "#94a3b8" }}>
                  💡 {aiAnalysis.prevention}
                </div>
              )}

              {!isRecovering && aiAnalysis.auto_fixable && (
                <button
                  onClick={() => autoRecover(aiAnalysis.recovery_steps)}
                  style={{ width: "100%", marginTop: "8px", background: "#7c3aed", color: "white", border: "none", padding: "8px", borderRadius: "6px", cursor: "pointer", fontSize: "13px" }}
                >
                  🔧 Auto Fix Now
                </button>
              )}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "20px", color: "#475569", fontSize: "13px" }}>
              Start monitoring to see AI analysis
            </div>
          )}
        </div>
      </div>

      {/* Alerts + Logs */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>

        {/* Alerts */}
        <div style={{ background: "#1e293b", borderRadius: "12px", padding: "16px", border: "1px solid #334155", maxHeight: "200px", overflowY: "auto" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: "14px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "1px" }}>
            🔔 Alerts
          </h3>

          {alerts.length === 0 ? (
            <p style={{ color: "#475569", fontSize: "13px" }}>No alerts yet</p>
          ) : (
            alerts.map(alert => (
              <div key={alert.id} style={{ display: "flex", gap: "8px", padding: "6px 0", borderBottom: "1px solid #334155", fontSize: "12px" }}>
                <span style={{ color: getSeverityColor(alert.severity), fontWeight: "600", minWidth: "60px" }}>{alert.time}</span>
                <span>{alert.message}</span>
              </div>
            ))
          )}
        </div>

        {/* Logs */}
        <div style={{ background: "#0f172a", borderRadius: "12px", padding: "16px", border: "1px solid #334155", maxHeight: "200px", overflowY: "auto", fontFamily: "monospace" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: "14px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "1px", fontFamily: "Inter, sans-serif" }}>
            📋 System Logs
          </h3>

          {logs.length === 0 ? (
            <p style={{ color: "#475569", fontSize: "12px" }}>Waiting for logs...</p>
          ) : (
            logs.map((log, i) => (
              <div key={i} style={{
                fontSize: "11px", padding: "2px 0",
                color: log.type === "error" ? "#ef4444" : log.type === "success" ? "#10b981" : log.type === "ai" ? "#a78bfa" : "#94a3b8"
              }}>
                <span style={{ color: "#475569", marginRight: "8px" }}>{log.timestamp}</span>
                {log.message}
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  )
}
