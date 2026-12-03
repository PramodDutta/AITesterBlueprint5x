import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function App() {
  const [page, setPage] = useState("home");
  const [issueKey, setIssueKey] = useState("");
  const [plan, setPlan] = useState("");
  const [busy, setBusy] = useState("");
  const [settings, setSettings] = useState(null);
  const [providers, setProviders] = useState({
    groq: { apiKey: "", model: "", models: [], configured: false, dirty: false, loadingModels: false, connection: "Not configured", modelsError: "" },
    ollama: { apiKey: "", model: "", models: [], configured: false, dirty: false, loadingModels: false, connection: "Not tested", modelsError: "" }
  });
  const [notice, setNotice] = useState(null);

  async function loadSettings() {
    try {
      const response = await fetch("/api/settings");
      if (!response.ok) throw new Error("Could not load configuration status.");
      const result = await response.json();
      setSettings(result);
      setProviders((current) => ({
        groq: {
          ...current.groq,
          model: current.groq.dirty ? current.groq.model : result.groqModel,
          configured: result.groqConfigured,
          connection: current.groq.connection === "Connected" ? current.groq.connection : result.groqConfigured ? "Saved — not tested" : "Not configured"
        },
        ollama: {
          ...current.ollama,
          model: current.ollama.dirty ? current.ollama.model : result.ollamaModel,
          configured: result.ollamaConfigured,
          connection: current.ollama.connection === "Connected" ? current.ollama.connection : "Not tested"
        }
      }));
      return result;
    } catch (error) {
      setNotice({ type: "error", text: error.message });
      return null;
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function openSettings() {
    setPage("settings");
    if (!settings?.deploymentManaged) {
      if (providers.groq.configured && providers.groq.models.length === 0) refreshModels("groq");
      if (providers.ollama.models.length === 0) refreshModels("ollama");
    }
  }

  async function refreshModels(provider) {
    setProviders((current) => ({
      ...current,
      [provider]: { ...current[provider], loadingModels: true, modelsError: "" }
    }));
    try {
      const response = await fetch(`/api/settings/models?provider=${provider}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load models.");
      setProviders((current) => {
        const selected = current[provider].model;
        const models = Array.isArray(result.models) ? result.models : [];
        return {
          ...current,
          [provider]: {
            ...current[provider],
            models,
            model: selected && models.includes(selected) ? selected : "",
            modelsError: models.length ? "" : "No models are available."
          }
        };
      });
    } catch (error) {
      setProviders((current) => ({
        ...current,
        [provider]: { ...current[provider], modelsError: error.message }
      }));
    } finally {
      setProviders((current) => ({
        ...current,
        [provider]: { ...current[provider], loadingModels: false }
      }));
    }
  }

  async function generatePlan(event) {
    event.preventDefault();
    setBusy("plan");
    setNotice(null);
    setPlan("");
    try {
      const response = await fetch("/api/test-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issueKey })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not generate the test plan.");
      setPlan(result.plan);
      setIssueKey(result.issueKey);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setBusy("");
    }
  }

  async function copyPlan() {
    try {
      await navigator.clipboard.writeText(plan);
      setNotice({ type: "success", text: "Test plan copied." });
    } catch {
      setNotice({ type: "error", text: "Could not copy the plan. Select and copy the text instead." });
    }
  }

  async function testConnection(target) {
    const provider = target === "jira" ? null : target;
    if (provider && providers[provider].dirty) {
      setNotice({ type: "error", text: "Save your changes before testing this connection." });
      return;
    }
    setBusy(`test-${target}`);
    setNotice(null);
    try {
      const endpoint = target === "jira" ? "jira" : `llm?provider=${target}`;
      const response = await fetch(`/api/settings/test-${endpoint}`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Connection test failed.");
      setNotice({ type: "success", text: result.message });
      if (provider) {
        setProviders((current) => ({
          ...current,
          [provider]: { ...current[provider], connection: "Connected" }
        }));
      }
      await loadSettings();
    } catch (error) {
      setNotice({ type: "error", text: error.message });
      if (provider) {
        setProviders((current) => ({
          ...current,
          [provider]: { ...current[provider], connection: "Connection failed" }
        }));
      }
    } finally {
      setBusy("");
    }
  }

  async function saveProvider(provider) {
    setBusy(`save-${provider}`);
    setNotice(null);
    try {
      const response = await fetch(`/api/settings/provider/${provider}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: providers[provider].apiKey, model: providers[provider].model })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save provider settings.");
      setProviders((current) => ({
        ...current,
        [provider]: {
          ...current[provider],
          apiKey: "",
          dirty: false,
          configured: current[provider].configured || Boolean(current[provider].apiKey.trim()),
          connection: "Saved — not tested",
          modelsError: ""
        }
      }));
      setNotice({ type: "success", text: result.message });
      await loadSettings();
      await refreshModels(provider);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setBusy("");
    }
  }

  function updateProvider(provider, field, value) {
    setProviders((current) => ({
      ...current,
      [provider]: {
        ...current[provider],
        [field]: value,
        dirty: true,
        connection: "Unsaved changes"
      }
    }));
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => setPage("home")}>
          <span className="brand-mark">T</span>
          <span>Test Plan Creator<small>Jira to QA plan</small></span>
        </a>
        <nav aria-label="Main navigation">
          <button className={page === "home" ? "nav-link active" : "nav-link"} onClick={() => setPage("home")}>Workspace</button>
          <button className={page === "settings" ? "nav-link active" : "nav-link"} onClick={openSettings}>Settings</button>
        </nav>
      </header>

      {notice && <div className={`notice ${notice.type}`} role="status">{notice.text}</div>}

      {page === "home" ? (
        <section className="workspace">
          <div className="intro">
            <p className="eyebrow">INTELLIGENT TEST PLANNING</p>
            <h1>Turn a Jira issue into a<br /><span>clear test plan.</span></h1>
            <p className="subtext">Grounded in the issue details. Ready for a human review.</p>
          </div>
          <form className="issue-form" onSubmit={generatePlan}>
            <label htmlFor="issue-key">Jira issue</label>
            <div className="input-row">
              <input
                id="issue-key"
                value={issueKey}
                onChange={(event) => setIssueKey(event.target.value.toUpperCase())}
                placeholder="e.g. QA-123"
                autoComplete="off"
                required
                disabled={busy === "plan"}
              />
              <button className="primary-button" type="submit" disabled={busy === "plan" || !issueKey.trim()}>
                {busy === "plan" ? <><span className="spinner" /> Creating…</> : "Create test plan"}
              </button>
            </div>
            <p className="helper">Retrieves issue details from Jira. No Jira content is changed.</p>
          </form>

          {plan ? (
            <section className="result-card" aria-label="Generated test plan">
              <div className="result-heading">
                <div><p className="eyebrow">GENERATED PLAN</p><h2>{issueKey}</h2></div>
                <button className="secondary-button" onClick={copyPlan}>Copy plan</button>
              </div>
              <pre>{plan}</pre>
            </section>
          ) : (
            <div className="empty-card">
              <div className="empty-icon">✳</div>
              <h2>Your test plan will appear here</h2>
              <p>Enter a Jira issue key to get started.</p>
            </div>
          )}
        </section>
      ) : (
        <section className="settings-page">
          <div className="page-heading"><p className="eyebrow">PREFERENCES</p><h1>Settings</h1><p className="subtext">{settings?.deploymentManaged ? "Provider credentials are managed in Vercel Project Environment Variables." : "Provider API keys are saved on the backend in an ignored local settings file."}</p></div>
          <div className="settings-grid">
            <section className="settings-card">
              <div className="card-icon">↗</div>
              <h2>Jira connection</h2>
              <p>Read-only access to Jira issues.</p>
              <ConfigField label="Base URL" value={settings?.jira?.baseUrl || ""} placeholder="Not configured" />
              <ConfigField label="Email" value={settings?.jira?.email || ""} placeholder="Not configured" />
              <ConfigField label="API token" value={settings?.jira?.tokenConfigured ? "configured" : ""} placeholder="Not configured" secret />
              <button className="secondary-button full-button" onClick={() => testConnection("jira")} disabled={Boolean(busy)}>
                {busy === "jira" ? "Testing…" : "Test Jira connection"}
              </button>
            </section>
            <section className="settings-card">
              <div className="card-icon purple">✦</div>
              <h2>Groq</h2>
              <p>{settings?.deploymentManaged ? "Set GROQ_API_KEY and GROQ_MODEL in Vercel." : "Configure Groq API access and choose an available model."}</p>
              {settings?.deploymentManaged ? (
                <DeploymentProvider provider="groq" settings={settings} status={providers.groq.connection} busy={busy} test={testConnection} />
              ) : (
                <ProviderEditor provider="groq" state={providers.groq} busy={busy} update={updateProvider} save={saveProvider} test={testConnection} refresh={refreshModels} />
              )}
            </section>
            <section className="settings-card">
              <div className="card-icon blue">◉</div>
              <h2>Ollama</h2>
              <p>Configure Ollama API access and choose an installed model.</p>
              <p className="base-url">Base URL <code>{settings?.ollamaBaseUrl || "http://127.0.0.1:11434"}</code></p>
              {settings?.deploymentManaged ? (
                <>
                  <p className="deployment-hint">Set OLLAMA_MODEL and optional OLLAMA_API_KEY in Vercel. For a hosted deployment, Ollama must be reachable from Vercel; localhost is the unchanged local default.</p>
                  <DeploymentProvider provider="ollama" settings={settings} status={providers.ollama.connection} busy={busy} test={testConnection} />
                </>
              ) : (
                <ProviderEditor provider="ollama" state={providers.ollama} busy={busy} update={updateProvider} save={saveProvider} test={testConnection} refresh={refreshModels} />
              )}
            </section>
          </div>
        </section>
      )}
      <footer>Generated plans are drafts and require QA review before sign-off.</footer>
    </main>
  );
}

function ProviderEditor({ provider, state, busy, update, save, test, refresh }) {
  const saving = busy === `save-${provider}`;
  const testing = busy === `test-${provider}`;
  const hasSavedKey = state.configured;
  const canUseProvider = hasSavedKey || provider === "ollama";
  return (
    <>
      <label className="config-field">
        API key
        <input
          type="password"
          value={state.apiKey}
          onChange={(event) => update(provider, "apiKey", event.target.value)}
          placeholder={hasSavedKey ? "Saved — leave blank to keep current key" : "Enter API key"}
          autoComplete="new-password"
          spellCheck="false"
        />
      </label>
      <label className="config-field">
        Model
        <div className="model-row">
          <select
            value={state.model}
            onChange={(event) => update(provider, "model", event.target.value)}
            disabled={!canUseProvider || state.loadingModels || state.models.length === 0}
          >
            <option value="">{state.loadingModels ? "Loading models…" : state.models.length ? "Select a model" : "No models loaded"}</option>
            {state.models.map((model) => <option value={model} key={model}>{model}</option>)}
          </select>
          <button className="text-button" type="button" onClick={() => refresh(provider)} disabled={!canUseProvider || state.loadingModels || Boolean(busy)}>
            {state.loadingModels ? "Loading…" : "Refresh"}
          </button>
        </div>
      </label>
      {state.modelsError && <p className="field-message error-text">{state.modelsError}</p>}
      <div className="connection-status">
        <span>Connection</span>
        <span className={`status-badge ${state.connection === "Connected" ? "connected" : state.connection === "Connection failed" ? "failed" : ""}`}>
          {state.connection}
        </span>
      </div>
      <div className="provider-actions">
        <button className="secondary-button" type="button" onClick={() => save(provider)} disabled={saving || Boolean(busy)}>
          {saving ? "Saving…" : "Save"}
        </button>
        <button className="primary-button" type="button" onClick={() => test(provider)} disabled={!canUseProvider || state.dirty || testing || Boolean(busy)}>
          {testing ? "Testing…" : "Test connection"}
        </button>
      </div>
    </>
  );
}

function DeploymentProvider({ provider, settings, status, busy, test }) {
  const isGroq = provider === "groq";
  const apiKeyConfigured = isGroq ? settings.groqConfigured : settings.ollamaConfigured;
  const model = isGroq ? settings.groqModel : settings.ollamaModel;
  const label = isGroq ? "Groq" : "Ollama";
  const testing = busy === `test-${provider}`;
  return (
    <>
      <div className="status-row"><span>API key</span><span className={apiKeyConfigured ? "status ready" : "status"}>{apiKeyConfigured ? "Configured in Vercel" : isGroq ? "Not configured" : "Optional — not set"}</span></div>
      <div className="status-row"><span>Model</span><span className={model ? "status ready" : "status"}>{model || "Not configured"}</span></div>
      <div className="connection-status">
        <span>Connection</span>
        <span className={`status-badge ${status === "Connected" ? "connected" : status === "Connection failed" ? "failed" : ""}`}>{status}</span>
      </div>
      <button className="secondary-button full-button" type="button" onClick={() => test(provider)} disabled={Boolean(busy) || (isGroq && !apiKeyConfigured)}>
        {testing ? "Testing…" : `Test ${label} connection`}
      </button>
    </>
  );
}

function ConfigField({ label, value, placeholder, secret = false }) {
  return <label className="config-field">{label}<input type={secret ? "password" : "text"} value={value} placeholder={placeholder} readOnly /></label>;
}

const root = createRoot(document.getElementById("root"));
root.render(<App />);

if (import.meta.hot) {
  import.meta.hot.dispose(() => root.unmount());
}
