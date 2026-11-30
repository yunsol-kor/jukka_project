import { createContext, useContext } from 'react';
import { businesses, cases, reports, earnings, exampleQueries } from './researchData';

export type ResearchData = {
  businesses: typeof businesses;
  cases: typeof cases;
  reports: typeof reports;
  earnings: typeof earnings;
  exampleQueries: string[];
};
export const ResearchContext = createContext<ResearchData>({ businesses, cases, reports, earnings, exampleQueries });
export const useResearchData = () => useContext(ResearchContext);
