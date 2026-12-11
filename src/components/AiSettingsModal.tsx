import React, { useState } from 'react';
import { Check, Loader2, Sparkles, Trash2, X } from 'lucide-react';
import { AI_MODELS, AiError, loadAiSettings, saveAiSettings, testAiKey } from '../engine/aiClient';

interface AiSettingsModalProps {
  onClose: () => void;
}

export const AiSettingsModal: React.FC<AiSettingsModalProps> = ({ onClose }) => {
  const initial = loadAiSettings();
  const [apiKey, setApiKey] = useState(initial.apiKey);
  const [model, setModel] = useState(initial.model);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const handleSave = async () => {
    if (!apiKey.trim()) {
      setMessage({ text: 'Cole a sua chave antes de salvar.', isError: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await testAiKey(apiKey);
      saveAiSettings({ apiKey, model });
      setMessage({ text: 'Chave funcionando e salva neste navegador.', isError: false });
    } catch (e) {
      setMessage({ text: e instanceof AiError ? e.message : 'Não foi possível testar a chave.', isError: true });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = () => {
    saveAiSettings({ apiKey: '', model });
    setApiKey('');
    setMessage({ text: 'Chave removida deste navegador.', isError: false });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Configurar IA">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Sparkles size={18} color="var(--accent)" />
            IA tutora (Groq, gratuita)
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: '0 0 0.75rem', fontSize: '0.92rem', lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
          Você explica o conteúdo falando ou escrevendo, e a IA compara com o livro: o que você acertou, o que
          faltou e o que entendeu errado.
        </p>

        <ol style={{ margin: '0 0 1rem', paddingLeft: '1.2rem', fontSize: '0.9rem', lineHeight: 1.7 }}>
          <li>
            Crie uma conta grátis em{' '}
            <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">
              console.groq.com/keys
            </a>
            .
          </li>
          <li>Clique em "Create API Key" e copie a chave.</li>
          <li>Cole abaixo e salve.</li>
        </ol>

        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }} htmlFor="ai-key">
          Chave da Groq
        </label>
        <input
          id="ai-key"
          className="input-clean"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="gsk_..."
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          style={{ width: '100%', marginBottom: '0.8rem' }}
        />

        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.3rem' }} htmlFor="ai-model">
          Modelo
        </label>
        <select
          id="ai-model"
          className="input-clean"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          style={{ width: '100%', marginBottom: '1rem' }}
        >
          {AI_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => void handleSave()} disabled={busy}>
            {busy ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
            {busy ? 'Testando…' : 'Testar e salvar'}
          </button>
          {initial.apiKey && (
            <button className="btn" onClick={handleRemove} disabled={busy}>
              <Trash2 size={15} />
              Remover chave
            </button>
          )}
        </div>

        {message && (
          <p
            role="status"
            style={{
              margin: '0.8rem 0 0',
              fontSize: '0.88rem',
              color: message.isError ? 'var(--danger)' : 'var(--success, #15803d)',
            }}
          >
            {message.text}
          </p>
        )}

        <p style={{ margin: '1rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
          A chave fica só neste navegador e é enviada apenas para a Groq. Ela não entra no backup nem no repositório.
          O áudio e o texto da sua explicação vão para a Groq para serem processados.
        </p>
      </div>
    </div>
  );
};
