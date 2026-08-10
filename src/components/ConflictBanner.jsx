import { useState, useEffect } from 'react';
import { getConflicts, removeConflict } from '../offline/db.js';

export default function ConflictBanner() {
  const [conflicts, setConflicts] = useState([]);

  useEffect(() => {
    async function loadConflicts() {
      const stored = await getConflicts();
      setConflicts(stored);
    }
    loadConflicts();

    const interval = setInterval(loadConflicts, 3000);
    return () => clearInterval(interval);
  }, []);

  async function handleDismiss(conflictId) {
    await removeConflict(conflictId);
    setConflicts((prev) => prev.filter((c) => c.id !== conflictId));
  }

  if (conflicts.length === 0) return null;

  return (
    <div style={{ background: '#fff3cd', border: '1px solid #ffc107', padding: 12, marginBottom: 16, borderRadius: 4 }}>
      <strong>⚠ {conflicts.length} sync conflict{conflicts.length > 1 ? 's' : ''} need review</strong>
      {conflicts.map((conflict) => (
        <div key={conflict.id} style={{ marginTop: 8, padding: 8, background: 'white', borderRadius: 4 }}>
          <p style={{ margin: 0, fontSize: 13 }}>
            Order #{conflict.serverOrder?.orderNumber}: your offline change
            (<code>{conflict.action.method} {conflict.action.url}</code>) couldn't be applied —
            someone else changed this order first.
          </p>
          <p style={{ margin: '4px 0', fontSize: 12, color: '#666' }}>
            Current server value: discount ${conflict.serverOrder?.discountAmount || '0'}
          </p>
          <button onClick={() => handleDismiss(conflict.id)} style={{ fontSize: 12 }}>
            Dismiss (I'll reapply manually if needed)
          </button>
        </div>
      ))}
    </div>
  );
}