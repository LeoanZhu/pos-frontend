import { getQueuedActions, removeQueuedAction, saveConflict } from './db.js';
import api from '../api/client.js';

export async function syncQueuedActions() {
  const actions = await getQueuedActions();

  if (actions.length === 0) return;

  for (const action of actions) {
    try {
      await api.request({
        method: action.method,
        url: action.url,
        data: action.data,
        headers: action.baselineUpdatedAt
          ? { 'X-Baseline-Updated-At': action.baselineUpdatedAt }
          : {},
      });
      await removeQueuedAction(action.id);
      console.log(`Synced queued action: ${action.method} ${action.url}`);
    } catch (err) {
      if (err.response?.status === 409) {
        await saveConflict({
          action,
          serverOrder: err.response.data.currentOrder,
          message: err.response.data.error,
        });
        await removeQueuedAction(action.id);
        console.log(`Conflict detected for action ${action.id}, moved to review queue`);
      } else {
        console.error(`Failed to sync action ${action.id}, will retry later`, err);
      }
    }
  }
  window.dispatchEvent(new CustomEvent('offline-sync-complete'));

}