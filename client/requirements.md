## Packages
html2canvas | Required for generating image from the DOM to put into PDF
jspdf | Required for downloading the generated wellness plan as a PDF report
react-hook-form | Form state management
@hookform/resolvers | Zod validation resolver for react-hook-form
framer-motion | Page transitions and rich animations
clsx | Utility for constructing className strings conditionally
tailwind-merge | Utility for merging tailwind classes

## Notes
- `planData` from the backend is assumed to be a JSON object containing arrays of strings for: `dailyRoutine`, `exerciseSuggestions`, `nutritionTips`, `sleepImprovement`, `stressManagement`.
- The chat API returns an optional `audioUrl` which will be automatically played in the browser for the "Indian female tone" voice assistance feature.
- Authentication endpoints manage cookies/session automatically via standard `/api/auth/*` routes.
- Tailwind config should support custom font families var(--font-display) and var(--font-body).
