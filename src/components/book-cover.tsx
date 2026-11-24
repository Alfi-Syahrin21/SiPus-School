import { BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BookCoverProps {
  coverUrl?: string | null;
  title: string;
  className?: string;
}

export function BookCover({ coverUrl, title, className }: BookCoverProps) {
  if (coverUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={coverUrl}
        alt={`Sampul buku ${title}`}
        className={cn('h-full w-full object-cover', className)}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={cn(
        'flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-200 p-3 text-center text-slate-500',
        className
      )}
      aria-label={`Sampul placeholder ${title}`}
    >
      <BookOpen className="h-8 w-8 text-slate-400" />
      <span className="line-clamp-2 text-[11px] font-medium leading-tight text-slate-500">
        {title}
      </span>
    </div>
  );
}

