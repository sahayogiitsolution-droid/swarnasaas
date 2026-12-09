import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {initRuntimeSecurityGuard} from './utils/securityGuard';

initRuntimeSecurityGuard();
registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(<App />);
