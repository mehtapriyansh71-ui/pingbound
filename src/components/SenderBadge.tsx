import {
  Bell,
  BookOpen,
  Gamepad2,
  Heart,
  Laptop,
  PartyPopper,
  Pizza,
  Plane,
  Smartphone,
  Users,
  Zap,
} from 'lucide-react';
import type { IncomingMessage } from '../types/game';

interface Props {
  icon: IncomingMessage['senderIcon'];
  color: string;
  size?: number;
}

export function SenderBadge({ icon, color, size = 34 }: Props) {
  const iconSize = Math.round(size * 0.52);
  const renderIcon = () => {
    switch (icon) {
      case 'bell':
        return <Bell size={iconSize} />;
      case 'heart':
        return <Heart size={iconSize} />;
      case 'gamepad':
        return <Gamepad2 size={iconSize} />;
      case 'pizza':
        return <Pizza size={iconSize} />;
      case 'phone':
        return <Smartphone size={iconSize} />;
      case 'book':
        return <BookOpen size={iconSize} />;
      case 'laptop':
        return <Laptop size={iconSize} />;
      case 'plane':
        return <Plane size={iconSize} />;
      case 'party':
        return <PartyPopper size={iconSize} />;
      case 'zap':
        return <Zap size={iconSize} />;
      default:
        return <Users size={iconSize} />;
    }
  };

  return (
    <span
      className="sender-avatar"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
      }}
      aria-hidden="true"
    >
      {renderIcon()}
    </span>
  );
}
