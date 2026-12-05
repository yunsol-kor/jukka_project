import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { IdentityProvider } from './account';
import { supabase } from './lib/supabase';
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

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><IdentityProvider client={supabase}><App /></IdentityProvider></React.StrictMode>);
