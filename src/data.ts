import { AppItem, UserAccount } from './types';

export const DEFAULT_APPS: Omit<AppItem, 'id' | 'createdAt'>[] = [
  // Super Apps
  {
    name: "Enterprise Workspace Hub",
    icon: "Briefcase",
    description: "An all-in-one corporate environment coordinating email, project scheduling, cloud documents, and real-time messaging teams.",
    category: "super",
    url: "https://workspace.google.com",
    order: 1,
    tags: ["workspace", "productivity", "collaboration", "corporate"],
    ratingSum: 14,
    ratingCount: 3,
    averageRating: 4.7,
    viewCount: 154
  },
  {
    name: "Creative Studio Playground",
    icon: "Palette",
    description: "A sandbox for web design, interactive typography rendering, SVG animations, and rich-audio synthesis testing.",
    category: "super",
    url: "https://youtube.com",
    order: 2,
    tags: ["design", "multimedia", "sandbox", "creative"],
    ratingSum: 9,
    ratingCount: 2,
    averageRating: 4.5,
    viewCount: 98
  },
  // Simple Apps
  {
    name: "Smart Unit Converter",
    icon: "Calculator",
    description: "Convert metrics, temperatures, areas, and currencies instantly.",
    category: "simple",
    url: "https://www.google.com/search?q=unit+converter",
    order: 1,
    tags: ["utility", "tools", "math", "finance"],
    ratingSum: 12,
    ratingCount: 3,
    averageRating: 4.0,
    viewCount: 74
  },
  {
    name: "Markdown Pad",
    icon: "FileText",
    description: "Draft, edit, and export beautiful Markdown formatted documents in real-time.",
    category: "simple",
    url: "https://stackedit.io",
    order: 2,
    tags: ["editor", "writing", "markdown", "utility"],
    ratingSum: 5,
    ratingCount: 1,
    averageRating: 5.0,
    viewCount: 65
  },
  {
    name: "Live Weather Station",
    icon: "Cloud",
    description: "Retrieve comprehensive weather warnings and air quality charts for any location worldwide.",
    category: "simple",
    url: "https://weather.com",
    order: 3,
    tags: ["weather", "charts", "utility", "location"],
    ratingSum: 13,
    ratingCount: 3,
    averageRating: 4.3,
    viewCount: 112
  },
  // Useful Links
  {
    name: "Google AI Studio Console",
    icon: "Cpu",
    description: "Build, configure, and secure Gemini API deployments.",
    category: "link",
    url: "https://aistudio.google.com",
    order: 1,
    tags: ["ai", "gemini", "developer", "console"],
    ratingSum: 15,
    ratingCount: 3,
    averageRating: 5.0,
    viewCount: 210
  },
  {
    name: "GitHub Repository",
    icon: "Github",
    description: "Review source code, track active issues, and view active pull requests.",
    category: "link",
    url: "https://github.com",
    order: 2,
    tags: ["code", "git", "developer", "open-source"],
    ratingSum: 14,
    ratingCount: 3,
    averageRating: 4.7,
    viewCount: 185
  },
  {
    name: "React Developer Docs",
    icon: "BookOpen",
    description: "Reference guide for React 19 hooks, state patterns, and API rendering.",
    category: "link",
    url: "https://react.dev",
    order: 3,
    tags: ["react", "frontend", "developer", "documentation"],
    ratingSum: 14,
    ratingCount: 3,
    averageRating: 4.7,
    viewCount: 120
  }
];

export const AVAILABLE_ICONS = [
  "Briefcase",
  "Palette",
  "Calculator",
  "FileText",
  "Cloud",
  "Cpu",
  "Github",
  "BookOpen",
  "Globe",
  "Smartphone",
  "Link",
  "Sparkles",
  "Layers",
  "Settings",
  "Shield",
  "Key",
  "Folder",
  "File",
  "Play",
  "Terminal"
];
