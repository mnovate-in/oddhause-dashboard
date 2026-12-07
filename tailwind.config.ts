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
        canvas: "#F4F4F5",
        surface: "#FFFFFF",
        primaryText: "#171717",
        secondaryText: "#737373",
        mutedText: "#A3A3A3",
        brandBorder: "#E5E5E5",
        chartPrimary: "#111111",
        chartGrid: "#EEEEEE",
        statusSuccess: "#15803D",
        statusWarning: "#CA8A04",
        statusDanger: "#DC2626",
        statusInfo: "#525252",
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
      fontSize: {
        "2xs": ["10px", "14px"],
        xs: ["11px", "15px"],
        sm: ["12px", "16px"],
        base: ["13px", "18px"],
        md: ["14px", "20px"],
        lg: ["16px", "24px"],
        xl: ["20px", "28px"],
        "2xl": ["24px", "32px"],
        "3xl": ["28px", "36px"],
      },
      borderRadius: {
        DEFAULT: "4px",
        sm: "3px",
        md: "6px",
        lg: "8px",
      },
    },
  },
  plugins: [],
};
export default config;

