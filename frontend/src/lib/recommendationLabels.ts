const labels:Record<string,string>={
  '관심 후보':'살펴볼 종목',
  '관망':'더 지켜보기',
  '주의 필요':'주의해서 보기',
  '주의':'주의해서 보기',
};

/** Keep stored classifications and filtering stable while using plain language in the UI. */
export function recommendationLabel(value:string) { return labels[value]||value; }

export const recommendationHelp={
  '관심 후보':'좋은 뉴스나 실적 등 살펴볼 만한 근거가 있는 종목이에요. 카드의 확인할 조건과 위험 요인도 함께 보세요.',
  '관망':'좋은 점과 위험 요인이 함께 있거나, 확인할 자료가 더 필요한 종목이에요. 다음 뉴스와 실적을 조금 더 지켜보세요.',
  '주의 필요':'확인된 부정적인 소식이나 뚜렷한 위험 요인이 있는 종목이에요. 무엇을 주의해야 하는지 먼저 확인해 보세요.',
};
