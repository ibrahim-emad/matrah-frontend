'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { photoUrl } from '@/lib/catalog';

/** Hall photos: one large view and thumbnails to switch it. */
export function VenueGallery({ name, photos }: { name: string; photos: string[] }) {
  const t = useTranslations('Hall');
  const [index, setIndex] = useState(0);
  const current = photos[index] ?? photos[0]!;

  return (
    <div className="grid gap-2">
      <div className="relative aspect-16/9 overflow-hidden rounded-md bg-surface">
        <Image
          src={photoUrl(current)}
          alt={t('gallery_photo_of', { name, n: index + 1, total: photos.length })}
          fill
          priority
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="object-cover"
        />
        <span className="absolute end-3 bottom-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
          {index + 1} / {photos.length}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {photos.map((file, i) => (
          <button
            key={file}
            type="button"
            onClick={() => setIndex(i)}
            aria-pressed={i === index}
            aria-label={t('gallery_photo_of', { name, n: i + 1, total: photos.length })}
            className="relative aspect-4/3 overflow-hidden rounded-xs border-2 border-transparent opacity-80 transition hover:opacity-100 aria-pressed:border-navy aria-pressed:opacity-100"
          >
            <Image src={photoUrl(file)} alt="" fill sizes="20vw" className="object-cover" />
          </button>
        ))}
      </div>
      <p className="text-xs text-soft">
        {t('photos_credit')}{' '}
        <Link href="/credits" className="underline hover:text-navy">
          {t('photos_credit_link')}
        </Link>
      </p>
    </div>
  );
}
