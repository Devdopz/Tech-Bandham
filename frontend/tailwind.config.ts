import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#2563EB",
          light: "#3B82F6",
          background: "#FFFFFF",
          canvas: "#F8FAFC",
          text: "#0F172A",
          muted: "#64748B",
          border: "#E2E8F0",
          highlight: "#EFF6FF",
        },
      },
      boxShadow: {
        "brand-sm": "0 1px 2px rgba(15, 23, 42, 0.05), 0 8px 24px rgba(37, 99, 235, 0.04)",
        "brand-md": "0 10px 24px rgba(15, 23, 42, 0.08), 0 4px 12px rgba(37, 99, 235, 0.05)",
        "brand-lg": "0 18px 36px rgba(15, 23, 42, 0.12), 0 8px 20px rgba(37, 99, 235, 0.08)",
      },
      borderRadius: {
        card: "1rem",
        panel: "1.25rem",
      },
    },
  },
};

export default config;
