#!/usr/bin/env node
// Copia scripts/foro-rico.js dentro de alumnos/admin/index.html (entre los marcadores).
const fs=require('fs'),path=require('path');
const f=path.join(__dirname,'..','alumnos','admin','index.html');
let h=fs.readFileSync(f,'utf8');
const md=fs.readFileSync(path.join(__dirname,'foro-rico.js'),'utf8');
const re=/\/\*MD-FORO:START\*\/[\s\S]*?\/\*MD-FORO:END\*\//;
if(!re.test(h)){console.error('Faltan marcadores en admin/index.html');process.exit(1);}
h=h.replace(re,()=>'/*MD-FORO:START*/\n'+md+'\n/*MD-FORO:END*/');
fs.writeFileSync(f,h);console.log('OK admin sincronizado');
