import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { supabase } from './lib/supabase';
import { SupabaseApp } from './SupabaseApp';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>{supabase ? <SupabaseApp client={supabase} /> : <App />}</React.StrictMode>);
