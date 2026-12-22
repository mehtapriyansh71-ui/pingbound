import type { IncomingMessage } from '../types/game';
import { SenderBadge } from './SenderBadge';

interface Props {
  notifications: IncomingMessage[];
}

/**
 * Incoming-only notification feed.
 * Zero reply buttons, zero player response choices — strictly narrative distraction flavour.
 */
export function NotificationFeed({ notifications }: Props) {
  if (notifications.length === 0) return null;

  return (
    <aside className="notif-feed" aria-live="polite" aria-label="Incoming distraction messages">
      {notifications.map((n) => (
        <div key={n.id} className={`notif-card ${n.isBoss ? 'boss' : ''}`}>
          <SenderBadge icon={n.senderIcon} color={n.senderColor} size={32} />
          <div className="notif-body">
            <div className="notif-meta">
              <span className="notif-sender">{n.senderName}</span>
              {n.groupName && <span className="notif-group">{n.groupName}</span>}
            </div>
            <div className="notif-text">{n.text}</div>
          </div>
        </div>
      ))}
    </aside>
  );
}
