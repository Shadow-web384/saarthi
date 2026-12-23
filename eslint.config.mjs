import nextVitals from 'eslint-config-next/core-web-vitals';

// eslint-config-next 16 ships the new React Compiler lint rules
// (react-hooks/purity, set-state-in-effect, refs, ...). This app targets
// Next 14 and its existing code uses those patterns on purpose, so keep the
// classic core-web-vitals rules and turn the compiler-only rules off.
export default [
  ...nextVitals,
  {
    ignores: ['node_modules/**', '.next/**', 'public/**', 'next-env.d.ts'],
  },
  {
    rules: {
      'react-hooks/purity': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/static-components': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/use-memo': 'off',
    },
  },
];
