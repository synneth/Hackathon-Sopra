import { useLanguage } from '../../hooks/useLanguage';
import { MascotBubble } from './MascotBubble';

// The jokes are Norwegian only: for any other language nothing is rendered, subscribed or timed
export function Mascot() {
  const { language } = useLanguage();
  return language === 'no' ? <MascotBubble /> : null;
}
