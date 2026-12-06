import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { IdentityProvider } from './account';
import { supabase,supabaseConfigurationError } from './lib/supabase';
import {LegalPage,legalPageFromPath} from './components/LegalPages';
import './workspace.css';
import './ui.css';
import './dashboard.css';
import './community.css';
import './analysis.css';
import './home.css';
import './news-reading.css';
import './analysis-reading.css';
import './typography.css';
import './usability.css';

const legalPage=legalPageFromPath(location.pathname);
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>{legalPage?<LegalPage kind={legalPage}/>:<IdentityProvider client={supabase} configurationError={supabaseConfigurationError}><App /></IdentityProvider>}</React.StrictMode>);

import './request-refinements.css';
import './hero-motion.css';
import './interface-motion.css';
import './flow-summary.css';
import './revenue-composition.css';
import './site-notices.css';
import './responsive.css';
import './term-explanations.css';
