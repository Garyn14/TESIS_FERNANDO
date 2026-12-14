import html
F="font-family='Arial, Helvetica, sans-serif'"
o=[]
def esc(t): return html.escape(t)
def t(x,y,s,size=14,anchor='middle',color='#ffffff',bold=False,italic=False,halo=None):
    h=f" paint-order='stroke' stroke='{halo}' stroke-width='4'" if halo else ""
    o.append(f"<text x='{x}' y='{y}' text-anchor='{anchor}' {F} font-size='{size}' fill='{color}' font-weight='{'bold' if bold else 'normal'}'{' font-style=\"italic\"' if italic else ''}{h}>{esc(s)}</text>")
def bloque(cx,y,nombre,tipo,desc,color='#ffffff'):
    t(cx,y,nombre,16,'middle',color,True); t(cx,y+19,tipo,12.5,'middle',color,italic=True)
    for i,l in enumerate(desc): t(cx,y+44+i*17,l,13,'middle',color)
PER='#08427B'; CON='#438DD5'; EXT='#8C8C8C'
def persona(cx,y,nombre,desc,externa=False):
    c='#686868' if externa else PER
    o.append(f"<circle cx='{cx}' cy='{y+30}' r='30' fill='{c}'/>")
    o.append(f"<rect x='{cx-120}' y='{y+52}' width='240' height='108' rx='28' fill='{c}'/>")
    bloque(cx,y+82,nombre,'[Persona]',desc)
def contenedor(x,y,w,h,nombre,tipo,desc,color=CON):
    o.append(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='8' fill='{color}' stroke='{color}'/>")
    bloque(x+w/2,y+32,nombre,tipo,desc)
def cilindro(x,y,w,h,nombre,tipo,desc):
    e=14
    o.append(f"<path d='M{x},{y+e} a{w/2},{e} 0 0,1 {w},0 v{h-2*e} a{w/2},{e} 0 0,1 {-w},0 z' fill='{CON}' stroke='#3C7FC0'/>")
    o.append(f"<path d='M{x},{y+e} a{w/2},{e} 0 0,0 {w},0' fill='none' stroke='#2E6295' stroke-width='1.5'/>")
    bloque(x+w/2,y+48,nombre,tipo,desc)
def rel(pts,lineas,lx,ly,anchor='middle'):
    p=" ".join(f"{a},{b}" for a,b in pts)
    o.append(f"<polyline points='{p}' fill='none' stroke='#707070' stroke-width='1.7' stroke-dasharray='7 5' marker-end='url(#fin)'/>")
    for i,l in enumerate(lineas):
        t(lx,ly+i*16,l,12.5 if i==0 else 11.5,anchor,'#333333',bold=(i==0),halo='#ffffff')

W,H=1620,1160
t(40,34,'Diagrama de contenedores (C4, nivel 2): Plataforma DRA Satipo',20,'start','#111827',True)
t(40,56,'Qué partes tiene el sistema y cómo se comunican. Dónde se ejecuta cada una se muestra en el diagrama de despliegue.',13.5,'start','#4b5563')
Y=60
persona(290,40+Y,'Ciudadano o empleador',['Verifica si un documento','es auténtico'],externa=True)
persona(700,40+Y,'Personal de la DRA',['Registra solicitudes,','consulta y administra'])
persona(980,40+Y,'Director',['Revisa y firma','los documentos'])
o.append(f"<rect x='60' y='{250+Y}' width='1150' height='700' rx='10' fill='none' stroke='#444444' stroke-width='1.6' stroke-dasharray='10 6'/>")
t(80,918+Y,'Plataforma DRA Satipo',15,'start','#222222',True); t(80,936+Y,'[Sistema de software]',12.5,'start','#444444',italic=True)
contenedor(100,300+Y,400,130,'Portal público de verificación','[Contenedor: React 19 + Vite, aplicación web]',['Permite verificar un documento por','su código QR o por su código, sin cuenta'])
contenedor(600,300+Y,460,130,'Plataforma interna','[Contenedor: React 19 + Vite, aplicación web]',['Solicitudes, revisión y firma, consulta,','auditoría, indicadores y administración'])
contenedor(300,520+Y,620,130,'Servidor de aplicaciones','[Contenedor: Java 21 + Spring Boot 4.1, API REST]',['Reglas del proceso, usuarios y roles, PDF con código QR,','lectura de la blockchain. Nunca firma ni guarda claves.'])
cilindro(100,740+Y,320,140,'Base de datos','[Contenedor: PostgreSQL 17]',['Usuarios, solicitudes,','documentos e historial'])
cilindro(470,740+Y,320,140,'Almacén de documentos','[Contenedor: IPFS privado (Kubo)]',['PDF firmados,','identificados por su CID'])
contenedor(840,740+Y,340,140,'Red blockchain','[Contenedor: Hyperledger Besu, QBFT]',['4 validadores. Ejecuta el smart contract','RegistroDocumentos (Solidity): huellas,','anulaciones y reemisiones'])
contenedor(1270,300+Y,300,130,'Billetera MetaMask','[Sistema externo]',['Extensión del navegador del','Director: guarda su clave','privada y firma'],color=EXT)
rel([(290,200+Y),(290,300+Y)],['Verifica un documento','[HTTPS]'],300,222+Y,'start')
rel([(700,200+Y),(700,300+Y)],['Usa','[HTTPS]'],710,222+Y,'start')
rel([(980,200+Y),(980,300+Y)],['Revisa y firma','[HTTPS]'],990,222+Y,'start')
rel([(1100,150+Y),(1420,150+Y),(1420,300+Y)],['Aprueba cada firma'],1430,222+Y,'start')
rel([(1060,365+Y),(1270,365+Y)],['Pide la firma','[ethers.js]'],1130,340+Y)
rel([(400,430+Y),(400,520+Y)],['Consulta la verificación','[JSON/HTTPS]'],410,468+Y,'start')
rel([(820,430+Y),(820,520+Y)],['Llama a la API','[JSON/HTTPS]'],830,468+Y,'start')
rel([(360,650+Y),(360,740+Y)],['Lee y escribe','[JDBC]'],370,688+Y,'start')
rel([(630,650+Y),(630,740+Y)],['Guarda y lee los PDF','[HTTP]'],640,688+Y,'start')
rel([(880,650+Y),(880,740+Y)],['Lee transacciones','y eventos [JSON-RPC]'],890,688+Y,'start')
rel([(1420,430+Y),(1420,810+Y),(1180,810+Y)],['Envía la transacción','firmada [JSON-RPC]'],1430,610+Y,'start')
# leyenda
ly=980+Y
o.append(f"<rect x='60' y='{ly}' width='1510' height='96' rx='8' fill='#f9fafb' stroke='#d1d5db'/>")
t(80,ly+24,'Leyenda',14,'start','#111827',True)
o.append(f"<circle cx='100' cy='{ly+52}' r='9' fill='{PER}'/><rect x='88' y='{ly+60}' width='24' height='16' rx='6' fill='{PER}'/>"); t(122,ly+72,'Persona',13,'start','#333')
o.append(f"<circle cx='215' cy='{ly+52}' r='9' fill='#686868'/><rect x='203' y='{ly+60}' width='24' height='16' rx='6' fill='#686868'/>"); t(237,ly+72,'Persona externa',13,'start','#333')
o.append(f"<rect x='370' y='{ly+48}' width='34' height='26' rx='4' fill='{CON}'/>"); t(414,ly+66,'Contenedor',13,'start','#333')
o.append(f"<path d='M520,{ly+50} a17,5 0 0,1 34,0 v20 a17,5 0 0,1 -34,0 z' fill='{CON}'/>"); t(564,ly+66,'Contenedor de datos',13,'start','#333')
o.append(f"<rect x='720' y='{ly+48}' width='34' height='26' rx='4' fill='{EXT}'/>"); t(764,ly+66,'Sistema externo',13,'start','#333')
o.append(f"<rect x='900' y='{ly+48}' width='34' height='26' rx='4' fill='none' stroke='#444' stroke-dasharray='5 3'/>"); t(944,ly+66,'Límite del sistema',13,'start','#333')
o.append(f"<line x1='1100' y1='{ly+61}' x2='1150' y2='{ly+61}' stroke='#707070' stroke-width='1.7' stroke-dasharray='7 5' marker-end='url(#fin)'/>"); t(1160,ly+66,'Relación: acción [tecnología]',13,'start','#333')
defs="<defs><marker id='fin' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='8' markerHeight='8' orient='auto-start-reverse'><path d='M0,0 L10,5 L0,10 z' fill='#707070'/></marker></defs>"
open('./arquitectura.svg','w').write(f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' viewBox='0 0 {W} {H}'><rect width='100%' height='100%' fill='#ffffff'/>{defs}{''.join(o)}</svg>")
