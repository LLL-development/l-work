import { Goose } from './icons/Goose';
import { cn } from '../utils';

interface GooseLogoProps {
  className?: string;
  size?: 'default' | 'small';
  hover?: boolean;
}

export default function GooseLogo({
  className = '',
  size = 'default',
}: GooseLogoProps) {
  const sizes = {
    default: {
      goose: 'w-16 h-16',
    },
    small: {
      goose: 'w-8 h-8',
    },
  } as const;

  const currentSize = sizes[size];

  return <Goose className={cn(className, currentSize.goose)} />;
}
