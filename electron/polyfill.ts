import { fileURLToPath } from 'url';
import path from 'path';

// Polyfill __filename and __dirname globally for ES Module environments
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

Object.defineProperty(globalThis, '__filename', { value: __filename, writable: true, configurable: true });
Object.defineProperty(globalThis, '__dirname', { value: __dirname, writable: true, configurable: true });
