import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { IdentityProvider } from './account';
import './workspace.css';
import './ui.css';
import './dashboard.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><IdentityProvider><App /></IdentityProvider></React.StrictMode>);
