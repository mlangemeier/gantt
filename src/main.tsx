import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// Development-only accessibility audit with axe-core
if (import.meta.env.DEV) {
  import('axe-core').then(axe => {
    // Run audit after hydration
    setTimeout(() => {
      axe.default.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'best-practice'] } })
        .then(results => {
          if (results.violations.length > 0) {
            console.group('♿ Accessibility Audit Results');
            results.violations.forEach(violation => {
              console.warn(`[${violation.impact}] ${violation.help} (${violation.nodes.length} occurrences)`);
              violation.nodes.forEach(node => {
                console.warn('  →', node.html);
              });
            });
            console.groupEnd();
          } else {
            console.log('♿ Accessibility Audit: No violations found ✓');
          }
        })
        .catch(err => console.warn('Axe audit failed:', err));
    }, 1000);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
