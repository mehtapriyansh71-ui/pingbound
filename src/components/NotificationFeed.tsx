import type { IncomingMessage } from '../types/game';
import { SenderBadge } from './SenderBadge';

interface Props {
  notifications: IncomingMessage[];
}

/**
 * Compact incoming-only distraction toast queue (top-right edge).
 * Zero reply buttons, max 2 visible at once so the playable world stays wide open.
 */
export function NotificationFeed({ notifications }: Props) {
  if (notifications.length === 0) return null;

  return (
    <aside className="notif-feed" aria-live="polite" aria-label="Incoming distraction messages">
      {notifications.slice(0, 2).map((n) => (
        <div key={n.id} className={`notif-card ${n.isBoss ? 'boss' : ''}`}>
          <SenderBadge icon={n.senderIcon} color={n.senderColor} size={26} />
          <div className="notif-body">
            <div className="notif-meta">
              <span className="notif-sender">{n.senderName}</span>
            </div>
            <div className="notif-text">{n.text}</div>
          </div>
        </div>
      ))}
    </aside>
  );
}
