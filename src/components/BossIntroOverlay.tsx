import type { GroupChatThread } from '../types/game';
import { SenderBadge } from './SenderBadge';

interface Props {
  title: string;
  subtitle: string;
  thread: GroupChatThread;
}

export function BossIntroOverlay({ title, subtitle, thread }: Props) {
  return (
    <div className="boss-intro-banner" role="alert">
      <div className="badge badge-danger" style={{ marginBottom: 4 }}>
        {thread.groupName} • {thread.participantCount} Members
      </div>
      <h2 className="boss-intro-title">{title}</h2>
      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
        {subtitle}
      </div>
      <div className="boss-chat-preview">
        {thread.messages.slice(0, 4).map((m, i) => (
          <div key={i} className="boss-chat-line">
            <SenderBadge icon={m.senderIcon} color={m.senderColor} size={24} />
            <strong>{m.senderName}:</strong>
            <span style={{ color: 'var(--text-secondary)' }}>"{m.text}"</span>
          </div>
        ))}
      </div>
    </div>
  );
}
