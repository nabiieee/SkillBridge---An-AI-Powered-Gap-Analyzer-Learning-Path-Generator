# Project Guide

This is a standalone React application built with Vite and Tailwind CSS v4.

## Project Structure

- `src/main.jsx` mounts the React application and imports global styles.
- `src/App.jsx` contains the main learning-path experience.
- `src/ResumeAnalyzer.jsx` and `src/resumeAnalysis.js` handle resume analysis.
- `src/index.css` contains global styles and Tailwind theme customization.
- `index.html` is the Vite HTML entry point.
- `vite.config.ts` configures the React and Tailwind Vite plugins.

## Commands

- `npm run dev` starts the local development server.
- `npm run build` creates a production build.
- `npm run preview` serves the production build locally.
- `npm run format` formats the project with oxfmt.

## Styling

Tailwind CSS v4 is configured through `@tailwindcss/vite`. Use utility classes in JSX and keep global styles and theme customization in `src/index.css`.
