import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, FolderGit2, RefreshCw, X } from 'lucide-react';
import {
  ObsidianConfig,
  ObsidianStatusResponse,
  buildObsidianOpenUri,
} from '../engine/obsidianClient';

interface ObsidianModalProps {
  config: ObsidianConfig;
  status: ObsidianStatusResponse | null;
  syncing: boolean;
  errorMessage: string | null;
  onUpdateConfig: (next: ObsidianConfig) => void;
  onSyncNow: () => void;
  onClose: () => void;
}

export const ObsidianModal: React.FC<ObsidianModalProps> = ({
  config,
  status,
  syncing,
  errorMessage,
  onUpdateConfig,
  onSyncNow,
  onClose,
}) => {
  const [draftPath, setDraftPath] = useState(config.vaultPath);

  const handleSavePath = () => {
    onUpdateConfig({ ...config, vaultPath: draftPath.trim() });
  };

  const effectiveVaultPath = config.vaultPath || status?.vaultPath || 'obsidian-vault';

  const openVaultUri = buildObsidianOpenUri(
    effectiveVaultPath,
    '00 - Índice Códice (MOC)'
  );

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FolderGit2 size={20} color="var(--accent)" />
            <h2 className="font-serif-book" style={{ margin: 0, fontSize: '1.45rem' }}>
              Ecossistema Obsidian
            </h2>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: '0 0 1rem', fontSize: '0.92rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
          Cada livro, capítulo, resposta Feynman e conceito-chave é convertido em notas interligadas
          (<code>[[wikilinks]]</code>) e quadros visuais <code>.canvas</code> dentro do seu Vault.
        </p>

        {/* Status do Vault */}
        <div
          className="card"
          style={{
            background: 'var(--bg-surface)',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
              <CheckCircle2
                size={16}
                color={errorMessage ? 'var(--danger)' : 'var(--success)'}
              />
              {syncing
                ? 'Sincronizando vault...'
                : errorMessage
                  ? 'Erro de sincronização'
                  : status?.exists
                    ? 'Vault conectado e pronto'
                    : 'Vault pronto para primeira sincronização'}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
              {status
                ? `${status.noteCount} notas Markdown · ${status.canvasCount} quadros Canvas`
                : 'Conectando ao servidor local...'}
              {status?.syncedAt &&
                ` · Última sync: ${new Date(status.syncedAt).toLocaleTimeString('pt-BR')}`}
            </div>
            {errorMessage && (
              <div style={{ fontSize: '0.82rem', color: 'var(--danger)', marginTop: '0.35rem' }}>
                {errorMessage}
              </div>
            )}
          </div>

          <button
            className="btn btn-primary btn-sm"
            disabled={syncing}
            onClick={onSyncNow}
          >
            <RefreshCw size={14} />
            Sincronizar Tudo Agora
          </button>
        </div>

        {/* Configuração do caminho e auto-sync */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.25rem' }}>
          <div>
            <label
              htmlFor="obsidian-vault-path"
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.35rem' }}
            >
              Pasta do Vault no disco
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="obsidian-vault-path"
                className="input-clean font-mono-code"
                type="text"
                placeholder={status?.vaultPath ?? 'Vazio = pasta obsidian-vault do projeto'}
                value={draftPath}
                onChange={(e) => setDraftPath(e.target.value)}
              />
              <button className="btn" onClick={handleSavePath}>
                Salvar
              </button>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.9rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={config.autoSync}
              onChange={(e) =>
                onUpdateConfig({ ...config, autoSync: e.target.checked })
              }
            />
            Sincronizar automaticamente ao validar páginas, salvar notas Feynman ou concluir práticas
          </label>
        </div>

        {/* Instrução de uso no Obsidian */}
        <div
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '0.9rem 1rem',
            fontSize: '0.85rem',
            color: 'var(--ink-secondary)',
            lineHeight: 1.55,
            marginBottom: '1.25rem',
          }}
        >
          <strong>Como abrir no Obsidian Desktop pela primeira vez:</strong>
          <ol style={{ margin: '0.4rem 0 0', paddingLeft: '1.25rem' }}>
            <li>No Obsidian, clique em <strong>Open folder as vault</strong>.</li>
            <li>Selecione a pasta <code>{effectiveVaultPath}</code>.</li>
            <li>
              Depois disso, o botão abaixo abrirá o índice ou qualquer livro direto no Obsidian, e suas notas dentro do bloco{' '}
              <em>Minhas Conexões e Notas no Obsidian</em> serão preservadas automaticamente.
            </li>
          </ol>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <a className="btn btn-primary" href={openVaultUri}>
            <ExternalLink size={15} />
            Abrir Vault no Obsidian
          </a>
          <button className="btn" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
