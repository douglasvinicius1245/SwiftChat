/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}", // Garante que ele leia os arquivos da pasta src
  ],
  theme: {
    extend: {},
  },
  plugins: [], // 👈 ATENÇÃO AQUI: Deve ser um array vazio [], e não um objeto {}
}