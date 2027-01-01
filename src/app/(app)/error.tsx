'use client';
import { ErrorState } from '@/components/ui';
export default function E({ error, reset }: { error: Error; reset: () => void }) { return <ErrorState error={new Error(error.message || 'Diese Ansicht ist abgestürzt.')} retry={reset} />; }
