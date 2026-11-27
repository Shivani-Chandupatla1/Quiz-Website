// =============================================================================
// SEED DATA
// These courses are copied into data/db.json the very first time the app runs
// (see createInitialDb in src/lib/db.ts). After that, the database is the
// source of truth — admins add new courses/questions from /admin/questions,
// and editing this file will NOT change an existing database.
// To start fresh, stop the dev server and delete the /data folder.
// =============================================================================
import type { Course } from "@/types/quiz";

export const seedCourses: Course[] = [
  {
    slug: "javascript",
    title: "JavaScript",
    description: "Core language concepts every web developer should know.",
    emoji: "🟨",
    questions: [
      {
        id: 1,
        question: "Which keyword declares a block-scoped variable that can be reassigned?",
        options: ["var", "let", "const", "static"],
        answer: 1,
        explanation: "`let` is block-scoped and reassignable; `const` is block-scoped but not reassignable.",
      },
      {
        id: 2,
        question: "What does `typeof null` return?",
        options: ['"null"', '"undefined"', '"object"', '"number"'],
        answer: 2,
        explanation: 'A long-standing quirk of JavaScript: `typeof null` is "object".',
      },
      {
        id: 3,
        question: "Which array method returns a new array with only the elements that pass a test?",
        options: ["map()", "filter()", "reduce()", "forEach()"],
        answer: 1,
      },
      {
        id: 4,
        question: "What is the result of `0.1 + 0.2 === 0.3`?",
        options: ["true", "false", "TypeError", "NaN"],
        answer: 1,
        explanation: "Floating-point rounding makes 0.1 + 0.2 equal 0.30000000000000004.",
      },
      {
        id: 5,
        question: "Which operator checks both value and type equality?",
        options: ["==", "=", "===", "!="],
        answer: 2,
      },
    ],
  },
  {
    slug: "react",
    title: "React",
    description: "Components, hooks and rendering fundamentals.",
    emoji: "⚛️",
    questions: [
      {
        id: 1,
        question: "Which hook adds local state to a function component?",
        options: ["useEffect", "useState", "useRef", "useMemo"],
        answer: 1,
      },
      {
        id: 2,
        question: "What prop should each item in a rendered list have?",
        options: ["id", "index", "key", "name"],
        answer: 2,
        explanation: "`key` helps React identify which items changed, were added or removed.",
      },
      {
        id: 3,
        question: "When does a `useEffect` with an empty dependency array run?",
        options: ["On every render", "Only after the first render", "Never", "Before the first render"],
        answer: 1,
      },
      {
        id: 4,
        question: "What does JSX compile to?",
        options: ["HTML strings", "Function calls that create elements", "CSS", "Web Components"],
        answer: 1,
      },
      {
        id: 5,
        question: "Which hook keeps a mutable value without causing a re-render when it changes?",
        options: ["useState", "useReducer", "useRef", "useContext"],
        answer: 2,
      },
    ],
  },
  {
    slug: "nextjs",
    title: "Next.js",
    description: "Routing, rendering and the App Router.",
    emoji: "▲",
    questions: [
      {
        id: 1,
        question: "In the App Router, which file defines the UI for a route?",
        options: ["index.tsx", "route.tsx", "page.tsx", "view.tsx"],
        answer: 2,
      },
      {
        id: 2,
        question: "How do you create a dynamic route segment for `/quiz/:category`?",
        options: ["quiz/category.tsx", "quiz/[category]/page.tsx", "quiz/:category/page.tsx", "quiz/{category}/page.tsx"],
        answer: 1,
      },
      {
        id: 3,
        question: "Which directive marks a component as a Client Component?",
        options: ['"use server"', '"use client"', '"client only"', '"use browser"'],
        answer: 1,
      },
      {
        id: 4,
        question: "Which component should you use for client-side navigation?",
        options: ["<a>", "<Link>", "<Nav>", "<Router>"],
        answer: 1,
      },
      {
        id: 5,
        question: "Which file wraps every page with shared UI such as a navbar?",
        options: ["layout.tsx", "template.tsx", "_app.tsx", "wrapper.tsx"],
        answer: 0,
      },
    ],
  },
  {
    slug: "general",
    title: "General Knowledge",
    description: "A little bit of everything.",
    emoji: "🌍",
    questions: [
      {
        id: 1,
        question: "What is the largest planet in our solar system?",
        options: ["Earth", "Saturn", "Jupiter", "Neptune"],
        answer: 2,
      },
      {
        id: 2,
        question: "What is the chemical symbol for gold?",
        options: ["Go", "Gd", "Au", "Ag"],
        answer: 2,
      },
      {
        id: 3,
        question: "How many continents are there?",
        options: ["5", "6", "7", "8"],
        answer: 2,
      },
      {
        id: 4,
        question: "Which ocean is the largest?",
        options: ["Atlantic", "Indian", "Arctic", "Pacific"],
        answer: 3,
      },
      {
        id: 5,
        question: "Who wrote 'Romeo and Juliet'?",
        options: ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"],
        answer: 1,
      },
    ],
  },
];
