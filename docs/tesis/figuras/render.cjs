const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();for(const n of ['arquitectura','despliegue']){const p=await b.newPage({deviceScaleFactor:2});await p.goto('file://'+__dirname+'/'+n+'.svg');const s=await p.$('svg');await s.screenshot({path:n+'.png'});}await b.close();})();
