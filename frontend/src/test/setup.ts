import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// jsdom has no scrolling implementation; app navigation scrolls in real browsers.
Object.defineProperty(window, 'scrollTo', { value: vi.fn(), writable: true });
