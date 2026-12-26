import type { FinancialInsight } from '../domain/analytics';
import type { LanguageCode } from '../domain/types';
import { formatINR } from '../domain/money';
import { translate, translateCategory } from '../i18n/translations';

export function formatFinancialInsight(
  insight: FinancialInsight,
  lang: LanguageCode
): string {
  switch (insight.kind) {
    case 'category-increase':
      return translate(lang, 'insightCategoryIncrease', {
        percent: insight.percent,
        category: translateCategory(lang, insight.category),
        current: formatINR(insight.currentPaise, { lang }),
        previous: formatINR(insight.previousPaise, { lang }),
      });
    case 'category-decrease':
      return translate(lang, 'insightCategoryDecrease', {
        percent: insight.percent,
        category: translateCategory(lang, insight.category),
        current: formatINR(insight.currentPaise, { lang }),
        previous: formatINR(insight.previousPaise, { lang }),
      });
    case 'new-category-spend':
      return translate(lang, 'insightNewCategory', {
        category: translateCategory(lang, insight.category),
        current: formatINR(insight.currentPaise, { lang }),
      });
    case 'top-category':
      return translate(lang, 'insightTopCategory', {
        category: translateCategory(lang, insight.category),
        percent: insight.sharePercent,
        current: formatINR(insight.currentPaise, { lang }),
      });
    case 'no-data':
    default:
      return translate(lang, 'insightNoData');
  }
}
