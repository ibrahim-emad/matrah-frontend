import { use } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

type Credit = {
  file: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourcePage: string;
};

/** Hall photos are freely licensed images; this lists each one's author and license. */
export default function CreditsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations('Hall');
  const credits = JSON.parse(
    readFileSync(join(process.cwd(), 'public/img/credits.json'), 'utf8'),
  ) as Credit[];

  return (
    <main className="mx-auto max-w-(--container-page) px-5 py-8">
      <h1 className="text-2xl font-bold text-navy">{t('credits_title')}</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">{t('credits_sub')}</p>
      <div className="mt-5 overflow-x-auto rounded-md border border-line bg-paper">
        <table className="w-full min-w-2xl text-sm">
          <thead className="bg-surface text-xs text-muted">
            <tr>
              <th className="px-3 py-2 text-start font-semibold">{t('col_photo')}</th>
              <th className="px-3 py-2 text-start font-semibold">{t('col_author')}</th>
              <th className="px-3 py-2 text-start font-semibold">{t('col_license')}</th>
            </tr>
          </thead>
          <tbody>
            {credits.map((credit) => (
              <tr key={credit.file} className="border-t border-line">
                <td className="px-3 py-2">
                  <a href={credit.sourcePage} className="text-navy-3 underline" target="_blank" rel="noreferrer">
                    {credit.title}
                  </a>
                </td>
                <td className="px-3 py-2">{credit.author}</td>
                <td className="px-3 py-2">
                  {credit.licenseUrl ? (
                    <a href={credit.licenseUrl} className="underline" target="_blank" rel="noreferrer">
                      {credit.license}
                    </a>
                  ) : (
                    credit.license
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
