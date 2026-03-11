/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'zoho-blue': '#0066cc',
                'zoho-dark': '#1e293b',
                'zoho-light': '#f1f5f9',
            }
        },
    },
    plugins: [],
}
