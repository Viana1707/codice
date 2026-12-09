import React, { useState } from 'react';
import { Check, Copy, Download, Upload, X } from 'lucide-react';
import { validateBook } from '../engine/bookValidator';
import { exportFullBackup, importFullBackup } from '../engine/storage';
import { Book } from '../types/book';

interface ImportBookModalProps {
  onClose: () => void;
  onBookImported: (book: Book) => void;
  onBackupRestored: () => void;
}

export const ImportBookModal: React.FC<ImportBookModalProps> = ({
  onClose,
  onBookImported,
  onBackupRestored,
}) => {
  const [tab, setTab] = useState<'import' | 'prompt' | 'backup'>('import');
  const [jsonText, setJsonText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [topicInput, setTopicInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const handleImportJson = () => {
    setErrors([]);
    try {
      const parsed = JSON.parse(jsonText);
      const result = validateBook(parsed);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      onBookImported(result.book);
      onClose();
    } catch {
      setErrors(['JSON inválido. Verifique se o texto foi colado por completo.']);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setJsonText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const generatedPrompt = `Crie um livro de estudo profundo no formato JSON do Códice (arquivo em D:\\learn_system\\src\\books\\) sobre o tema: "${topicInput || '<COLOQUE SEU TEMA AQUI>'}".

Regras pedagógicas obrigatórias:
1. Roadmap progressivo do zero até o domínio (fases: Fundamentos, Mecanismos, Aplicação, Domínio), sem enrolação.
2. Em cada seção: explicação direta (essence), ilustração SVG didática inline (Codificação Dupla), analogia simples "como para uma criança" (eli5), exemplo técnico concreto (technicalExample) e micro-checkpoint anti-skimming (microCheck).
3. Ao final de cada capítulo: practice com activeRecall, elaboration (Por quê? + Feynman) e interleavedQuiz.`;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadBackup = () => {
    const backup = exportFullBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codice-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = importFullBackup(JSON.parse(String(reader.result)));
        if (!result.ok) {
          setBackupMessage({ text: result.error, isError: true });
          return;
        }
        setBackupMessage({
          text:
            result.booksRejected > 0
              ? `Backup restaurado. ${result.booksRejected} livro(s) inválido(s) ou inseguro(s) foram ignorados.`
              : 'Backup restaurado com sucesso!',
          isError: false,
        });
        onBackupRestored();
      } catch {
        setBackupMessage({ text: 'Falha ao ler o arquivo de backup.', isError: true });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h2 className="font-serif-book" style={{ margin: 0, fontSize: '1.45rem' }}>
            Adicionar Livro ou Gerenciar Dados
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${tab === 'import' ? 'btn-primary' : ''}`}
            onClick={() => setTab('import')}
          >
            Importar JSON
          </button>
          <button
            className={`btn btn-sm ${tab === 'prompt' ? 'btn-primary' : ''}`}
            onClick={() => setTab('prompt')}
          >
            Pedir Novo Tema (Antigravity)
          </button>
          <button
            className={`btn btn-sm ${tab === 'backup' ? 'btn-primary' : ''}`}
            onClick={() => setTab('backup')}
          >
            Backup & Progresso
          </button>
        </div>

        {tab === 'import' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
              Suba um arquivo <code>.json</code> ou cole abaixo o conteúdo estruturado de um livro para adicioná-lo à sua estante.
            </p>

            <label className="btn btn-sm" style={{ alignSelf: 'flex-start' }}>
              <Upload size={14} />
              Escolher arquivo .json
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>

            <textarea
              className="textarea-clean font-mono-code"
              rows={8}
              placeholder='{ "id": "...", "title": "...", "chapters": [...] }'
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
            />

            {errors.length > 0 && (
              <div
                style={{
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  padding: '0.75rem 0.9rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                }}
              >
                <strong>Erros encontrados:</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                  {errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="btn" onClick={onClose}>
                Cancelar
              </button>
              <button
                className="btn btn-primary"
                disabled={!jsonText.trim()}
                onClick={handleImportJson}
              >
                Validar e Adicionar à Estante
              </button>
            </div>
          </div>
        )}

        {tab === 'prompt' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
              No Claude Code, digite <code>/learn-system &lt;tema&gt;</code> neste projeto e o livro é gerado e
              colocado na estante. No Antigravity, a skill <code>gerar-livro</code> faz o mesmo (ou copie o prompt abaixo).
            </p>

            <input
              className="input-clean"
              type="text"
              placeholder="Ex: Banco de Dados PostgreSQL e Índices B-Tree"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
            />

            <pre className="code-block" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
              {generatedPrompt}
            </pre>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={handleCopyPrompt}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? 'Prompt copiado!' : 'Copiar pedido'}
              </button>
            </div>
          </div>
        )}

        {tab === 'backup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
              Seu progresso, anotações Feynman e fila de revisão espaçada ficam salvos localmente no navegador. Exporte um backup quando quiser migrar de máquina.
            </p>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={handleDownloadBackup}>
                <Download size={15} />
                Baixar backup (.json)
              </button>

              <label className="btn">
                <Upload size={15} />
                Restaurar backup
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleRestoreBackup}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {backupMessage && (
              <p
                role="status"
                style={{
                  margin: 0,
                  fontSize: '0.88rem',
                  color: backupMessage.isError ? 'var(--danger)' : 'var(--success)',
                }}
              >
                {backupMessage.text}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
