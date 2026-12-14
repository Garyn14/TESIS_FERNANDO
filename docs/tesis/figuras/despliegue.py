import html, re, json, os
B='./iconos'
AWS=B+'/pkg/package/icons/'
SI=B+'/si/package/icons/'
F="font-family='Arial, Helvetica, sans-serif'"
HEX={x['slug']:x['hex'] for x in json.load(open(B+'/si/package/data/simple-icons.json'))}
n=[0]
def icono(path,x,y,size,color=None):
    s=open(path).read()
    vb=re.search(r'viewBox="([^"]+)"',s).group(1)
    inner=re.sub(r'^.*?<svg[^>]*>','',s,flags=re.S); inner=re.sub(r'</svg>\s*$','',inner)
    inner=re.sub(r'<title>.*?</title>','',inner)
    n[0]+=1; p=f'i{n[0]}_'
    inner=re.sub(r'id="([^"]+)"',lambda m:f'id="{p}{m.group(1)}"',inner)
    inner=re.sub(r'url\(#([^)]+)\)',lambda m:f'url(#{p}{m.group(1)})',inner)
    inner=re.sub(r'href="#([^"]+)"',lambda m:f'href="#{p}{m.group(1)}"',inner)
    fill=f" fill='#{color}'" if color else ""
    return f"<svg x='{x}' y='{y}' width='{size}' height='{size}' viewBox='{vb}'{fill}>{inner}</svg>"
def logo(slug,x,y,size): return icono(SI+slug+'.svg',x,y,size,HEX[slug])
def aws(rel,x,y,size): return icono(AWS+rel,x,y,size)
def esc(t): return html.escape(t)
class D:
    def __init__(s,w,h): s.w,s.h,s.o=w,h,[]
    def add(s,x): s.o.append(x)
    def t(s,x,y,txt,size=13.5,anchor='middle',color='#1f2937',bold=False,halo=False):
        h=" paint-order='stroke' stroke='#ffffff' stroke-width='4'" if halo else ""
        s.o.append(f"<text x='{x}' y='{y}' text-anchor='{anchor}' {F} font-size='{size}' fill='{color}' font-weight='{'bold' if bold else 'normal'}'{h}>{esc(txt)}</text>")
    def rect(s,x,y,w,h,stroke,fill='none',dash=None,rx=0,sw=1.6):
        d=f" stroke-dasharray='{dash}'" if dash else ""
        s.o.append(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{rx}' fill='{fill}' stroke='{stroke}' stroke-width='{sw}'{d}/>")
    def flecha(s,pts,etq=None,ex=0,ey=0,dash=False,anchor='middle',color='#545B64'):
        d=" stroke-dasharray='6 5'" if dash else ""
        p=" ".join(f"{a},{b}" for a,b in pts)
        s.o.append(f"<polyline points='{p}' fill='none' stroke='{color}' stroke-width='1.8'{d} marker-end='url(#fin)'/>")
        if etq:
            for i,l in enumerate(etq if isinstance(etq,list) else [etq]):
                s.t(ex,ey+i*16,l,12.5,anchor,'#1f2937',halo=True)
    def svg(s):
        defs="<defs><marker id='fin' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='8' markerHeight='8' orient='auto-start-reverse'><path d='M0,0 L10,5 L0,10 z' fill='#545B64'/></marker></defs>"
        return f"<svg xmlns='http://www.w3.org/2000/svg' width='{s.w}' height='{s.h}' viewBox='0 0 {s.w} {s.h}'><rect width='100%' height='100%' fill='#ffffff'/>{defs}{''.join(s.o)}</svg>"

# ================= DESPLIEGUE (íconos oficiales de AWS) =================
d=D(1720,1100)
def grupo(x,y,w,h,etq,color,icon=None,fill='none',dash=None):
    d.rect(x,y,w,h,color,fill,dash)
    if icon:
        d.add(aws('architecture-group/'+icon,x,y,32)); d.t(x+40,y+21,etq,14,'start',color if color!='#232F3E' else '#232F3E',True)
    else: d.t(x+10,y+21,etq,13.5,'start',color,True)
def servicio(rel,cx,y,etq,size=56):
    d.add(aws(rel,cx-size/2,y,size))
    for i,l in enumerate(etq if isinstance(etq,list) else [etq]):
        d.t(cx,y+size+18+i*16,l,13 if i else 13.5,'middle','#1f2937',bold=(i==0))
# fuera de AWS
servicio('resource/Users.svg',120,190,['Personal de la DRA','y Director (con MetaMask)'],64)
servicio('resource/Mobileclient.svg',120,560,['Ciudadano o','empleador'],64)
grupo(290,30,1400,880,'AWS Cloud','#232F3E','AWSCloudlogo.svg')
servicio('architecture-service/AmazonCloudFront.svg',420,190,['Amazon CloudFront','Plataforma interna (HTTPS)'])
servicio('architecture-service/AmazonCloudFront.svg',420,560,['Amazon CloudFront','Portal público (HTTPS)'])
grupo(570,80,1100,810,'Región us-east-2 (Ohio)','#00A4A6','Region.svg',dash='8 5')
servicio('resource/AmazonSimpleStorageServiceBucketWithObjects.svg',690,120,['Bucket S3','Plataforma interna'],52)
servicio('resource/AmazonSimpleStorageServiceBucketWithObjects.svg',690,770,['Bucket S3','Portal público'],52)
servicio('resource/AmazonSimpleStorageServiceBucket.svg',1250,770,['Bucket S3','Artefactos del servidor'],52)
servicio('resource/AWSSystemsManagerParameterStore.svg',1490,770,['Parameter Store','Secretos (SecureString)'],52)
grupo(800,170,850,560,'VPC','#8C4FFF','VirtualprivatecloudVPC.svg')
d.add(aws('resource/AmazonVPCInternetGateway.svg',776,398,48)); d.t(770,466,'Internet',12.5,'end','#1f2937',halo=True); d.t(770,481,'gateway',12.5,'end','#1f2937',halo=True)
grupo(850,220,780,490,'Subred pública','#7AA116','Publicsubnet.svg',fill='#F2F6E8')
d.rect(870,265,740,430,'#DD344C',dash='7 5'); d.t(1600,284,'Grupo de seguridad: solo CloudFront, puerto 80',12.5,'end','#DD344C',True)
grupo(890,295,700,385,'Instancia EC2 t4g.medium · Docker Compose','#ED7100','EC2instancecontents.svg',fill='#ffffff')
def cont(cx,y,etq,slug):
    d.add(aws('resource/AmazonElasticContainerServiceContainer1.svg',cx-22,y,44))
    d.add(logo(slug,cx+14,y+26,20))
    for i,l in enumerate(etq if isinstance(etq,list) else [etq]):
        d.t(cx,y+62+i*15,l,13 if i==0 else 12,'middle','#1f2937',bold=(i==0))
cont(960,400,['nginx','puerto 80'],'nginx')
cont(1140,350,['Servidor','Spring Boot · 8080'],'springboot')
cont(1330,350,['PostgreSQL','17'],'postgresql')
cont(1500,350,['IPFS privado','Kubo'],'ipfs')
d.rect(1060,520,510,145,'#9a3412',dash='5 4'); d.t(1560,655,'Red Besu · QBFT · contrato RegistroDocumentos',12.5,'end','#9a3412',True)
for i in range(4): cont(1120+i*125,550,f'Nodo {i+1}','ethereum')
# flechas
d.flecha([(152,222),(390,222)],'HTTPS',225,212)
d.flecha([(152,592),(390,592)],'HTTPS',225,582)
d.flecha([(448,210),(560,210),(560,146),(662,146)],'/*',600,200)
d.flecha([(448,236),(600,236),(600,422),(776,422)],['/api/*','/rpc'],640,300)
d.flecha([(448,580),(560,580),(560,796),(662,796)],'/*',552,700,anchor='end')
d.flecha([(448,606),(600,606),(600,436),(776,436)],'/api/verificacion/*',612,520,anchor='start')
d.flecha([(824,422),(936,422)])
d.flecha([(984,416),(1050,416),(1050,372),(1116,372)],'/api/',1058,400,anchor='start')
d.flecha([(984,430),(1030,430),(1030,572),(1096,572)],'/rpc',1038,500,anchor='start')
d.flecha([(1164,372),(1306,372)])
d.flecha([(1140,350),(1140,335),(1500,335),(1500,348)])
d.flecha([(1140,440),(1140,548)],['Lee la','blockchain'],1150,475,anchor='start')
d.flecha([(1250,770),(1250,682)],dash=True); d.flecha([(1490,770),(1490,682)],dash=True)
d.t(1370,752,'Se leen al arrancar',12.5,'middle','#545B64',halo=True)
# fuera: Terraform y GitHub Actions
d.rect(290,945,1400,130,'#545B64',fill='#fafafa',dash='6 4',rx=6)
d.add(logo('terraform',330,975,52)); d.t(400,996,'Terraform',15,'start','#1f2937',True); d.t(400,1018,'Define toda la infraestructura (estado en S3).',13,'start','#374151'); d.t(400,1036,'QA y producción salen de la misma plantilla.',13,'start','#374151')
d.add(logo('githubactions',1000,975,52)); d.t(1070,996,'GitHub Actions',15,'start','#1f2937',True); d.t(1070,1018,'QA – Encender, QA – Apagar y QA – Destruir.',13,'start','#374151'); d.t(1070,1036,'Publican la última versión de main.',13,'start','#374151')
d.flecha([(990,945),(990,912)],dash=True); d.t(1000,932,'Crean y actualizan',12.5,'start','#545B64',halo=True)
open('./despliegue.svg','w').write(d.svg())

# ================= ARQUITECTURA POR CAPAS =================
a=D(1500,1060)
d=a
capas=[('Usuarios',20,110,'#f8fafc','#94a3b8'),('Capa de presentación',140,180,'#eff6ff','#1d4ed8'),('Capa de aplicación',350,280,'#ecfdf5','#047857'),('Capa de datos',660,150,'#f5f3ff','#6d28d9'),('Capa de registro (blockchain)',840,200,'#fff7ed','#9a3412')]
for nom,y,h,fill,col in capas:
    a.rect(20,y,1460,h,col,fill,rx=10)
    a.add(f"<text x='48' y='{y+h/2}' transform='rotate(-90 48 {y+h/2})' text-anchor='middle' {F} font-size='14' font-weight='bold' fill='{col}'>{esc(nom)}</text>")
def caja(x,y,w,h,tit,sub,logos=(),stroke='#334155',fill='#ffffff'):
    a.rect(x,y,w,h,stroke,fill,rx=8)
    lx=x+14
    for sl in logos: a.add(logo(sl,lx,y+14,28)); lx+=36
    a.t(x+w/2,y+(34 if not logos else 62),tit,16,'middle','#0f172a',True)
    for i,l in enumerate(sub): a.t(x+w/2,y+(34 if not logos else 62)+22+i*17,l,13,'middle','#475569')
# usuarios
for cx,lab in [(330,'Personal de la DRA'),(840,'Ciudadano o empleador'),(1290,'Director')]:
    a.add(aws('resource/User.svg',cx-90,40,44)); a.t(cx-36,68,lab,14.5,'start','#1f2937',True)
# presentación
caja(90,155,480,150,'Plataforma interna',['Solicitudes, revisión y firma, consulta,','auditoría, indicadores y administración'],['react','vite'])
caja(610,155,460,150,'Portal público de verificación',['Verificación por código QR o por código,','sin cuenta'],['react','vite'])
caja(1110,155,350,150,'Billetera MetaMask',['En el navegador del Director. La plataforma','interna le pide firmar (ethers.js)'],['ethereum'],stroke='#b45309',fill='#fffbeb')
# aplicación
a.rect(90,365,1040,250,'#047857','#ffffff',rx=8)
a.add(logo('springboot',104,379,28)); a.add(logo('openjdk',140,379,28))
a.t(610,400,'Servidor de aplicaciones · Spring Boot 4.1 · Java 21',16,'middle','#0f172a',True)
a.t(610,421,'API REST con Spring Security, reglas del proceso y estados de cada documento',13,'middle','#475569')
mods=['Usuarios, roles y áreas','Solicitudes y documentos','Revisión, observación y firma','Anulación y reemisión','PDF y código QR (OpenPDF, ZXing)','Lectura de la blockchain (web3j)','Verificación pública','Consulta, historial y avisos','Indicadores']
for i,m in enumerate(mods):
    cx=110+(i%3)*340; cy=440+(i//3)*55
    a.rect(cx,cy,320,42,'#6ee7b7','#ecfdf5',rx=6); a.t(cx+160,cy+26,m,13.5,'middle','#064e3b')
# datos
caja(90,675,480,120,'PostgreSQL 17',['Usuarios, solicitudes, documentos e historial','(JPA y migraciones con Flyway)'],['postgresql'])
caja(610,675,520,120,'IPFS privado (Kubo)',['PDF firmados, identificados por su CID'],['ipfs'])
# blockchain
a.rect(90,855,1370,170,'#9a3412','#ffffff',rx=8)
a.add(logo('ethereum',104,869,28))
a.t(420,892,'Red Hyperledger Besu · consenso QBFT',16,'middle','#0f172a',True)
for i in range(4):
    a.rect(140+i*150,915,130,46,'#9a3412','#ffedd5',rx=6); a.t(205+i*150,943,f'Validador {i+1}',13.5,'middle','#7c2d12',True)
a.t(420,995,'Cuatro nodos validadores; red permisionada',13,'middle','#475569')
a.rect(800,880,640,125,'#9a3412','#fff7ed',rx=8); a.add(logo('solidity',816,894,28))
a.t(1120,912,'Smart contract RegistroDocumentos (Solidity)',15.5,'middle','#0f172a',True)
a.t(1120,936,'Registra la huella (hash SHA-256) de cada documento,',13,'middle','#475569')
a.t(1120,954,'su anulación y su reemisión; solo el firmante autorizado',13,'middle','#475569')
a.t(1120,972,'puede escribir; cualquiera puede consultar',13,'middle','#475569')
# flechas
a.flecha([(330,80),(330,155)]); a.flecha([(840,80),(840,155)]); a.flecha([(1290,80),(1290,155)])
a.flecha([(330,305),(330,365)],'HTTPS · REST / JSON',340,340,anchor='start')
a.flecha([(840,305),(840,365)],'HTTPS · REST / JSON',850,340,anchor='start')
a.flecha([(330,615),(330,675)],'JPA / JDBC',340,650,anchor='start')
a.flecha([(840,615),(840,675)],'API HTTP de IPFS',850,650,anchor='start')
a.flecha([(1130,560),(1200,560),(1200,880)],['JSON-RPC (web3j),','solo lectura'],1210,725,anchor='start')
a.flecha([(1400,305),(1400,880)],['JSON-RPC: transacción','firmada (registrar,','anular, reemitir)'],1390,420,anchor='end')
open('./arquitectura.svg','w').write(a.svg())
