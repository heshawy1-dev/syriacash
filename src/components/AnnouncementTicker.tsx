import React from 'react';
import { Megaphone } from 'lucide-react';

interface AnnouncementTickerProps {
  text: string;
}

export const AnnouncementTicker: React.FC<AnnouncementTickerProps> = ({ text }) => {
  if (!text.trim()) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex h-11 items-center overflow-hidden rounded-xl bg-[#E53935] text-white shadow-sm"
    >
      <div className="z-10 flex h-full shrink-0 items-center bg-[#C62828] px-3.5">
        <Megaphone className="h-4 w-4 text-white" aria-hidden="true" />
      </div>
      <div className="relative flex-1 overflow-hidden" dir="ltr">
        <div className="animate-syria-ticker-track items-center text-sm font-bold tracking-normal">
          <span className="inline-flex items-center gap-6 px-6 whitespace-nowrap" dir="rtl">
            <span>{text}</span>
            <span aria-hidden="true" className="opacity-60">•</span>
          </span>
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-6 px-6 whitespace-nowrap"
            dir="rtl"
          >
            <span>{text}</span>
            <span className="opacity-60">•</span>
          </span>
        </div>
      </div>
    </div>
  );
};
