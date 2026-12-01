export const REACT_GUIDELINES = `# React guidelines

1. Function components only, named exports, one component per file.
2. Every component has a typed \`<Name>Props\` interface; no \`any\`.
3. Keep components small; move data fetching into hooks (\`useXxx\`).
4. Effects must have correct dependency arrays and clean up subscriptions/timers.
5. Accessibility: interactive elements are buttons or links, images have alt text, form fields have labels.
6. Memoise only after measuring (React DevTools profiler); avoid premature \`useMemo\`/\`useCallback\`.
7. Each component has a React Testing Library test that checks behaviour, not implementation.
8. No secrets or environment-specific URLs in components; read them from config.
`;
