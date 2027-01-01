import next from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';
export default [...next, ...ts, { rules: { '@next/next/no-img-element': 'off', 'react-hooks/set-state-in-effect': 'off', 'react-hooks/purity': 'off', 'react-hooks/refs': 'off', 'react-hooks/static-components': 'off', '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] } }, { ignores: ['.next/**', 'public/**', 'next-env.d.ts'] }];
