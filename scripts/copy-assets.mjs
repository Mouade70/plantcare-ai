// Model/runtime/icons live in repo assets/ (binary, already on GitHub).
// Copy into public/ so Vite serves them same-origin at /assets/*.
import {cpSync,mkdirSync,existsSync,copyFileSync} from "node:fs";
mkdirSync("public/assets",{recursive:true});
if(existsSync("assets"))cpSync("assets","public/assets",{recursive:true});
if(existsSync("icon.svg"))copyFileSync("icon.svg","public/icon.svg");
console.log("assets copied to public/");
