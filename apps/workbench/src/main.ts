import { bootWorkbench } from './app/index.ts';

if (typeof document !== 'undefined' && typeof window !== 'undefined') void bootWorkbench();
