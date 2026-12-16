import type { Config } from "tailwindcss"; 
const config: Config = { 
    darkMode: ["class"], 
    content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"], 
    theme: { extend: 
        { colors: 
            { background: "var(--background)", 
                foreground: "var(--foreground)", 
                border: "var(--border)", 
                input: "var(--input)", 
                ring: "var(--ring)", 
                card: { DEFAULT: "var(--card)", 
                    foreground: "var(--card-foreground)", }, 
                    popover: { DEFAULT: "var(--popover)", 
                        foreground: "var(--popover-foreground)", }, 
                        primary: { DEFAULT: "var(--primary)", 
                            foreground: "var(--primary-foreground)", },
                             secondary: { DEFAULT: "var(--secondary)", 
                                foreground: "var(--secondary-foreground)", },
                                 muted: { DEFAULT: "var(--muted)", 
                                    foreground: "var(--muted-foreground)", }, 
                                    accent: { DEFAULT: "var(--accent)", 
                                        foreground: "var(--accent-foreground)", }, 
                                        destructive: "var(--destructive)", 
                                        chart: { 
                                            1: "var(--chart-1)", 
                                            2: "var(--chart-2)",
                                             3: "var(--chart-3)", 
                                             4: "var(--chart-4)", 
                                             5: "var(--chart-5)", }, 
                                             brand: {
                                                 DEFAULT: "#f5b800", 
                                                 dark: "#c99700", }, 
                                                 ink: { 
                                                    DEFAULT: "#23252a", 
                                                    soft: "#2b2d33", 
                                                    deep: "#17181c", }, 
                                                }, 
                                                fontFamily: { 
                                                    display: ["Impact", "Arial Narrow", "sans-serif"], }, }, }, 
                                                    plugins: [], }; 
                                                    export default config;