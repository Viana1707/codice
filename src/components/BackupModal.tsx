import React, { useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { exportFullBackup, importFullBackup } from '../engine/storage';

interface BackupModalProps {
  onClose: () => void;
  onBackupRestored: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ onClose, onBackupRestored }) => {
  const [backupMessage, setBackupMessage] = useState<{ text: string; isError: boolean } | null>(null);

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
            Backup & Progresso
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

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
      </div>
    </div>
  );
};
