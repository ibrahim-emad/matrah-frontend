import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { operatorOfHall, pick, type Hall } from '@/lib/catalog';

/** The hall's fixed facts: size, cover, parking, catering, seating and owner. */
export function HallFacts({ hall }: { hall: Hall }) {
  const t = useTranslations('Hall');
  const format = useFormatter();
  const locale = useLocale();
  const operator = operatorOfHall(hall.id);
  const d = hall.details;

  const facts: Array<[string, string]> = [
    [t('fact_setting'), t(`setting_${hall.setting}`)],
    [t('fact_size'), `${format.number(d.size)} m²`],
    [t('fact_ceiling'), pick(d.ceiling, locale)],
    [t('fact_seated'), `${hall.capacityMin}–${hall.capacityMax}`],
    [t('fact_theater'), format.number(Math.round(hall.capacityMax * 1.3))],
    [t('fact_cocktail'), format.number(Math.round(hall.capacityMax * 1.5))],
    [t('fact_parking'), pick(d.parking, locale)],
    [t('fact_catering'), pick(d.catering, locale)],
    [t('fact_address'), pick(d.address, locale)],
  ];
  if (operator) {
    facts.push([
      t('fact_operator'),
      `${pick(operator.name, locale)} · ${t(`operator_${operator.type}`)}`,
    ]);
  }

  return (
    <div>
      <p className="text-sm text-ink">{pick(d.about, locale)}</p>
      <dl className="mt-4 grid gap-x-6 gap-y-3 rounded-md border border-line bg-paper p-4 sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 border-b border-line pb-2 text-sm last:border-0 sm:[&:nth-last-child(2)]:border-0">
            <dt className="text-muted">{label}</dt>
            <dd className="text-end font-medium text-navy">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
