import { useEffect } from 'react';

/**
 * iOS-style alert dialog
 * Usage:
 *   <IosAlert
 *     open={open}
 *     title="Hapus Ticket"
 *     message="Tindakan ini tidak bisa dibatalkan."
 *     confirmLabel="Hapus"
 *     cancelLabel="Batal"
 *     destructive
 *     onConfirm={() => doDelete()}
 *     onCancel={() => setOpen(false)}
 *   />
 */
export default function IosAlert({ open, title, message, confirmLabel = 'OK', cancelLabel, destructive = false, onConfirm, onCancel }) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="ios-alert-backdrop" onClick={onCancel}>
      <div className="ios-alert" onClick={e => e.stopPropagation()}>
        <div className="ios-alert-body">
          <div className="ios-alert-title">{title}</div>
          {message && <div className="ios-alert-message">{message}</div>}
        </div>
        <div className="ios-alert-actions">
          {cancelLabel && (
            <button className="ios-alert-btn cancel" onClick={onCancel}>
              {cancelLabel}
            </button>
          )}
          <button
            className={`ios-alert-btn ${destructive ? 'destructive' : 'primary'}`}
            onClick={() => { onConfirm?.(); onCancel?.(); }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
