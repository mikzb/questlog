import { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { getTitleGradient } from '../utils/statusMeta';

interface GameCoverProps {
  title: string;
  coverUrl?: string;
  bannerUrl?: string;
  className?: string;
  preferBanner?: boolean;
}

export function GameCover({
  title,
  coverUrl,
  bannerUrl,
  className = '',
  preferBanner = false,
}: GameCoverProps) {
  const candidates = preferBanner
    ? [bannerUrl, coverUrl].filter((u): u is string => Boolean(u && u.trim()))
    : [coverUrl, bannerUrl].filter((u): u is string => Boolean(u && u.trim()));

  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [coverUrl, bannerUrl, preferBanner]);

  const activeSrc = candidates[index];

  if (!activeSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${getTitleGradient(title)} p-3 text-center ${className}`}
      >
        <Gamepad2 className="mb-1.5 h-6 w-6 text-white/30" />
        <span className="line-clamp-2 text-xs font-semibold text-white/80">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={title}
      loading="lazy"
      onError={() => setIndex((prev) => prev + 1)}
      className={`object-cover ${className}`}
    />
  );
}
