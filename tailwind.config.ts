import type {Config} from "tailwindcss";
const config:Config={content:["./src/**/*.{ts,tsx}"],theme:{extend:{colors:{brand:{DEFAULT:"#f5b800",dark:"#c99700"},ink:{DEFAULT:"#23252a",soft:"#2b2d33",deep:"#17181c"}},fontFamily:{display:["Impact","Arial Narrow","sans-serif"]}}},plugins:[]};
export default config;
