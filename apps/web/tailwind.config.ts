import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "#09090b", // Zinc 950
                surface: "#18181b",     // Zinc 900
                border: "#27272a",      // Zinc 800

                // Primary Actions (Neon Green)
                primary: "#00e676",
                "primary-dark": "#00a856",

                // Typography
                text: {
                    main: "#e4e4e7",   // Zinc 200
                    muted: "#a1a1aa",  // Zinc 400
                },

                // Status
                danger: "#ef4444",
                success: "#00e676",

                // WhatsApp Specific
                whatsapp: {
                    bg: "#0b141a",
                    sent: "#005c4b",
                    recv: "#202c33",
                    header: "#202c33"
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                mono: ['monospace'], // Simple mono fallback
            }
        },
    },
    plugins: [],
};
export default config;
