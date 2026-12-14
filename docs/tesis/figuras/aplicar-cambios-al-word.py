import re, shutil
from PIL import Image

B = './'
U = B + 't2/u/'
N = B + 'nuevas/'
x = open(U + 'word/document.xml', encoding='utf-8').read()
rels = open(U + 'word/_rels/document.xml.rels', encoding='utf-8').read()


def rep(old, new, count=1):
    global x
    c = x.count(old)
    assert c == count, (old[:80], c)
    x = x.replace(old, new)


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def para_span(text, start=0):
    i = x.index(text, start)
    s = x.rfind('<w:p ', 0, i)
    e = x.index('</w:p>', i) + 6
    return s, e


def sin_ids(s):
    return re.sub(r' w14:(paraId|textId)="[^"]*"', '', s)


# ---------- 1. Números de las figuras existentes -> fichas ----------
P = r'(SEQ Fig\. \\\* ARABIC </w:instrText><w:fldChar w:fldCharType="separate"/>(?:</w:r><w:r>(?:<w:rPr>(?:(?!</w:rPr>).)*</w:rPr>)?)?<w:t>)(\d+)(</w:t>)'
x, n = re.subn(P, lambda m: m.group(1) + '§o' + m.group(2) + '§' + m.group(3), x)
assert n == 32, n

# ---------- 2. Citas existentes -> fichas ----------
rep('La Figura 2 presenta', 'La Figura ¤o3¤ presenta')
rep('La Figura 3 presenta', 'La Figura ¤o4¤ presenta')
rep('La Figura 4 presenta', 'La Figura ¤o5¤ presenta')
rep('la Figura 5 muestra el Release', 'la Figura ¤o6¤ muestra el Release')
for k in range(9, 17):
    rep(f'la Figura {k} muestra', f'la Figura ¤o{k}¤ muestra')

# ---------- 3. Imágenes ----------
EMU_W = 5400000
rid_n = [200]
img_n = [100]
doc_n = [9500]


def tam(f, maxw=EMU_W, maxh=4300000):
    w, h = Image.open(f).size
    cx = maxw
    cy = int(cx * h / w)
    if cy > maxh:
        cy = maxh
        cx = int(cy * w / h)
    return cx, cy


def set_extent(rid, cx, cy):
    global x
    i = x.index(f'r:embed="{rid}"')
    s = x.rfind('<w:drawing>', 0, i)
    e = x.index('</w:drawing>', i)
    d = x[s:e]
    d = re.sub(r'<wp:extent cx="\d+" cy="\d+"/>', f'<wp:extent cx="{cx}" cy="{cy}"/>', d)
    d = re.sub(r'<a:ext cx="\d+" cy="\d+"/>', f'<a:ext cx="{cx}" cy="{cy}"/>', d)
    x = x[:s] + d + x[e:]


def reemplazar_imagen(rid, media, f, maxh=4300000):
    shutil.copy(f, U + 'word/media/' + media)
    set_extent(rid, *tam(f, maxh=maxh))


reemplazar_imagen('rId18', 'image7.png', N + 'velocidad.png')
reemplazar_imagen('rId19', 'image8.png', N + 'burndown.png')
reemplazar_imagen('rId20', 'image9.png', N + 'arquitectura.png', maxh=6000000)
reemplazar_imagen('rId21', 'image10.png', N + 'der.png', maxh=6500000)


def p_imagen(f, maxh=4300000):
    global rels
    rid = f'rId{rid_n[0]}'; rid_n[0] += 1
    media = f'image{img_n[0]}.png'; img_n[0] += 1
    did = doc_n[0]; doc_n[0] += 1
    shutil.copy(f, U + 'word/media/' + media)
    rels = rels.replace('</Relationships>', f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/{media}"/></Relationships>')
    cx, cy = tam(f, maxh=maxh)
    return ('<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>'
            '<w:r><w:rPr><w:noProof/></w:rPr><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">'
            f'<wp:extent cx="{cx}" cy="{cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>'
            f'<wp:docPr id="{did}" name="Figura {did}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="{did}" name="{media}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
            '<a:ln w="6350"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></pic:spPr></pic:pic>'
            '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>')


def p_pie(fid, titulo):
    return ('<w:p><w:pPr><w:keepNext/><w:spacing w:line="240" w:lineRule="auto"/><w:ind w:firstLine="0"/><w:rPr><w:b/></w:rPr></w:pPr>'
            '<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Fig. </w:t><w:fldChar w:fldCharType="begin"/>'
            '<w:instrText xml:space="preserve"> SEQ Fig. \\* ARABIC </w:instrText><w:fldChar w:fldCharType="separate"/></w:r>'
            f'<w:r><w:rPr><w:b/><w:noProof/></w:rPr><w:t>§{fid}§</w:t></w:r>'
            '<w:r><w:rPr><w:b/></w:rPr><w:fldChar w:fldCharType="end"/><w:t xml:space="preserve"> </w:t></w:r>'
            f'<w:r><w:rPr><w:bCs/></w:rPr><w:t>{esc(titulo)}</w:t></w:r></w:p>')


def p_texto(t, ppr=''):
    return f'<w:p>{ppr}<w:r><w:t xml:space="preserve">{esc(t)}</w:t></w:r></w:p>'


def insertar_despues(nombre_docpr, bloques):
    global x
    i = x.index(f'name="{nombre_docpr}"')
    e = x.index('</w:p>', i) + 6
    x = x[:e] + ''.join(bloques) + x[e:]


# ---------- 4. Arquitectura y despliegue (Fig. 7) ----------
rep('<w:r><w:rPr><w:bCs/></w:rPr><w:t xml:space="preserve">Arquitectura técnica </w:t></w:r><w:r><w:rPr><w:bCs/><w:highlight w:val="yellow"/></w:rPr><w:t>y diagrama de despliegue de la plataforma</w:t></w:r>',
    '<w:r><w:rPr><w:bCs/></w:rPr><w:t>Diagrama de arquitectura de la plataforma (vista lógica, notación C4 de contenedores)</w:t></w:r>')
s, e = para_span('La Figura 6 ilustra')
viejo = re.sub(r'<[^>]+>', '', x[s:e]).replace('&amp;', '&')
der = viejo[viejo.index('Por su parte, la Figura 7 presenta'):]
der = der.replace('Por su parte, la Figura 7 presenta', 'Por su parte, la Figura ¤o8¤ presenta')
assert '14 tablas y 25 relaciones' in der
der = der.replace('14 tablas y 25 relaciones', '15 tablas y 26 relaciones')
assert 'con su propia tabla.' in der
der = der.replace('con su propia tabla.', 'con su propia tabla. La tabla verificacion_publica registra cada verificación del portal público, con su fecha, el medio y el resultado, sin datos de quien consulta.')
arq = ('Siguiendo la norma ISO/IEC/IEEE 42010 y el modelo de vistas 4+1 de Kruchten (1995), la arquitectura se describe en dos vistas. '
       'La Figura ¤o7¤ presenta la vista lógica con la notación C4 de contenedores: las personas que usan la plataforma; sus contenedores, que son las interfaces web en React, '
       'el servidor de aplicaciones en Spring Boot, la base de datos PostgreSQL, el nodo IPFS privado y la red Hyperledger Besu, y la billetera MetaMask del Director como sistema externo. '
       'La firma la aprueba el Director en su billetera, que envía la transacción a la red Besu: el servidor nunca firma ni guarda claves. '
       'La Figura ¤desp¤ presenta la vista de despliegue en Amazon Web Services: dos distribuciones de CloudFront publican con HTTPS la plataforma y el portal desde Amazon S3 '
       'y dirigen las llamadas a la API a una instancia EC2, donde se ejecutan en contenedores Docker el servidor, la base de datos, el nodo IPFS y los cuatro nodos de Besu; '
       'los secretos se guardan en Parameter Store y la infraestructura se define con Terraform.')
x = x[:s] + p_texto(arq) + x[e:]
insertar_despues('Figura arquitectura', [
    p_pie('desp', 'Diagrama de despliegue de la plataforma en Amazon Web Services (vista física)'),
    p_imagen(N + 'despliegue.png', maxh=6000000),
    p_texto(der),
])

# ---------- 5. Capturas por sprint ----------
CAP = {
    's1': [('login', 'Inicio de sesión', 'La Figura ¤{}¤ muestra el inicio de sesión de la plataforma interna.'),
           ('billetera', 'Billetera del Director', 'La Figura ¤{}¤ muestra la billetera del Director registrada por el Administrador.')],
    's2': [('vista_previa', 'Vista previa de un documento individual', 'La Figura ¤{}¤ muestra la vista previa de un documento individual antes de enviarlo a revisión.'),
           ('carga_lista', 'Carga de beneficiarios desde Excel', 'La Figura ¤{}¤ muestra la carga de los beneficiarios de un lote desde una plantilla de Excel.'),
           ('mis_documentos', 'Documentos registrados por el área', 'La Figura ¤{}¤ muestra la lista de documentos registrados por el área, con su estado.')],
    's3': [('revision', 'Revisión de un documento por el Director', 'La Figura ¤{}¤ muestra la revisión de un documento por el Director, con la vista previa del PDF.'),
           ('pdf_final', 'Documento firmado con código QR', 'La Figura ¤{}¤ muestra el documento firmado, con su código QR y su código de verificación, recuperado del IPFS.')],
    's4': [('observar', 'Observación de un documento', 'La Figura ¤{}¤ muestra la observación de un documento, con su motivo.'),
           ('correccion', 'Corrección de un documento observado', 'La Figura ¤{}¤ muestra la corrección del documento por el área, con los datos precargados.'),
           ('reemision', 'Reemisión de un documento', 'La Figura ¤{}¤ muestra el formulario de reemisión de un documento firmado.')],
    's5': [('valido', 'Resultado de la verificación: documento válido', 'La Figura ¤{}¤ muestra el resultado de un documento válido en el celular.'),
           ('codigo', 'Verificación con el código de verificación', 'La Figura ¤{}¤ muestra la verificación con el código, cuando no se puede escanear el QR.'),
           ('no_valido', 'Resultado de la verificación: documento no válido', 'La Figura ¤{}¤ muestra el resultado cuando el documento no es válido.')],
    's6': [('historial', 'Historial de auditoría de un documento', 'La Figura ¤{}¤ muestra el historial de auditoría de un documento.'),
           ('entrega', 'Documentos listos para entregar', 'La Figura ¤{}¤ muestra los documentos listos para entregar, para su descarga o impresión.'),
           ('avisos', 'Avisos del Director', 'La Figura ¤{}¤ muestra los avisos del Director.'),
           ('ind_resumen', 'Indicadores: resumen y tiempos', 'La Figura ¤{}¤ muestra el resumen y los tiempos de cada etapa en la pantalla de indicadores, disponible solo para el Director y el Administrador.'),
           ('ind_calidad', 'Indicadores: calidad y volumen', 'La Figura ¤{}¤ muestra la calidad y el volumen de los documentos.'),
           ('ind_verif', 'Indicadores: verificaciones públicas', 'La Figura ¤{}¤ muestra las cifras de las verificaciones del portal público.')],
    's7': [('mesa_area', 'Búsqueda de la Mesa de Partes de área', 'La Figura ¤{}¤ muestra la búsqueda de la Mesa de Partes de área, limitada a los documentos de su área.'),
           ('vigencia', 'Documento vigente en el portal público', 'La Figura ¤{}¤ muestra un documento con vigencia en el portal público.')],
    's8': [('faq', 'Preguntas frecuentes del portal público', 'La Figura ¤{}¤ muestra las preguntas frecuentes del portal público.'),
           ('manual', 'Manual de usuario', 'La Figura ¤{}¤ muestra el manual de usuario dentro de la plataforma.')],
}
for sp, lista in CAP.items():
    bloques = []
    for clave, titulo, texto in lista:
        bloques += [p_texto(texto.format(clave), '<w:pPr><w:spacing w:before="240"/></w:pPr>'), p_pie(clave, titulo), p_imagen(N + clave + '.png')]
    insertar_despues(f'Figura sprint {sp}', bloques)

# ---------- 6. Textos ----------
rep('Se definieron 30 historias, codificadas de HU01 a HU30', 'Se definieron 32 historias, codificadas de HU01 a HU32')
rep('30 historias de usuario iniciales (156 puntos de historia)', '32 historias de usuario iniciales (169 puntos de historia)')
rep('totalizando 41 ítems y 193 puntos', 'totalizando 43 ítems y 206 puntos')
rep('desarrollaron las 30 historias del Product Backlog (156 puntos)', 'desarrollaron las 32 historias del Product Backlog (169 puntos)')
rep('velocidad promedio de 24.1 puntos', 'velocidad promedio de 25.8 puntos')
rep('quema progresiva de los 156 puntos', 'quema progresiva de los 169 puntos')
rep('(193 puntos)', '(206 puntos)')
rep('51 requerimientos', '53 requerimientos', 2)
rep('RF01 a RF51', 'RF01 a RF53')
rep('RF42–RF45', 'RF42–RF45, RF52–RF53')
rep('277 pruebas del servidor', '295 pruebas del servidor')
rep('212 de la plataforma interna', '225 de la plataforma interna')
rep('del 15 de noviembre de 2026', 'del 13 de diciembre de 2026')
rep('novel de satisfacción', 'nivel de satisfacción')
rep('Vista previa del registro por listaVista previa del registro por lista', 'Vista previa del registro por lista', 2)
rep('Garyn Huarhuachi – Jefferson Ventura', 'Equipo de desarrollo', 5)
rep('Sprint 6: Consulta interna, auditoría y notificaciones', 'Sprint 6: Consulta interna, auditoría, notificaciones e indicadores', 2)
rep('HU22 – HU28 · 19 puntos', 'HU22 – HU28, HU31 – HU32 · 32 puntos')
rep('los avisos de cada etapa.', 'los avisos de cada etapa, y a la dirección los indicadores de la gestión y de las verificaciones.')
rep('la descarga del documento, y las notificaciones al Director y a las áreas.',
    'la descarga del documento; las notificaciones al Director y a las áreas, y la pantalla de indicadores para el Director y el Administrador, con los tiempos de cada etapa, la calidad y el volumen de los documentos y el registro de las verificaciones del portal público.')
rep('Consulta interna de documentos, historial de auditoría y notificaciones', 'Consulta interna de documentos, historial de auditoría, notificaciones e indicadores de gestión y de verificación')
rep('Implementar la consulta interna, la auditoría y las notificaciones', 'Implementar la consulta interna, la auditoría, las notificaciones y los indicadores')


# ---------- 7. Tablas ----------
def fila(texto, start=0):
    i = x.index(texto, start)
    s = x.rfind('<w:tr ', 0, i)
    e = x.index('</w:tr>', i) + 7
    return s, e


def poner_celdas(tr, valores):
    celdas = list(re.finditer(r'<w:tc>.*?</w:tc>', tr, flags=re.S))
    assert len(celdas) == len(valores), (len(celdas), valores)
    out = tr
    for m, v in reversed(list(zip(celdas, valores))):
        if v is None:
            continue
        tc = m.group(0)
        ts = list(re.finditer(r'<w:t(?: [^>]*)?>[^<]*</w:t>', tc))
        assert ts, tc[:200]
        nuevo = tc
        for k, t in reversed(list(enumerate(ts))):
            rep_t = f'<w:t xml:space="preserve">{esc(v)}</w:t>' if k == 0 else '<w:t></w:t>'
            nuevo = nuevo[:t.start()] + rep_t + nuevo[t.end():]
        out = out[:m.start()] + nuevo + out[m.end():]
    return out


# Tabla 26: HU31 y HU32 después de HU28; filas del Sprint 8
i26 = x.index('Detalle del Product Backlog', x.index('La Tabla 26 presenta'))
s27, e27 = fila('Avisos de resultado al Área encargada', i26)
fila27 = sin_ids(x[s27:e27])
s, e = fila('Avisos de entrega y rechazo a Mesa de Partes', i26)
base = sin_ids(x[s:e])
x = x[:s] + poner_celdas(fila27, ['HU28', 'Avisos de entrega y rechazo a Mesa de Partes', 'E6', 'Baja', '2', '6']) \
    + poner_celdas(fila27, ['HU31', 'Ver los indicadores de gestión y tiempos', 'E5', 'Media', '8', '6']) \
    + poner_celdas(base, ['HU32', 'Registrar y ver las verificaciones públicas', 'E5', 'Media', '5', '6']) + x[e:]
S8 = [('DRA-66', 'Automatizar respaldos de la base de datos y del IPFS', 'Operación', 'Alta', '5'),
      ('DRA-68', 'Configurar monitoreo y alertas automáticas', 'Operación', 'Alta', '5'),
      ('DRA-70', 'Sección "¿Cómo verificar un documento?" en el portal público', 'E4 (Emergente)', 'Media', '2'),
      ('DRA-71', 'Preguntas frecuentes en el portal público', 'E4 (Emergente)', 'Media', '3'),
      ('DRA-74', 'Elaborar la guía de operación del Administrador', 'Operación', 'Media', '3'),
      ('DRA-75', 'Elaborar el manual de usuario general', 'Operación', 'Media', '3')]
for cod, tit, ep, pr, pts in S8:
    s, e = fila(f'>{cod}<', i26)
    x = x[:s] + poner_celdas(x[s:e], [None, tit, ep, pr, pts, None]) + x[e:]

# Tabla 27: fila del Sprint 6
s, e = fila('Implementar la consulta interna, la auditoría, las notificaciones y los indicadores')
tr = x[s:e]
assert tr.count('>HU22 – HU28<') == 1 and tr.count('>19<') == 1
tr = tr.replace('>HU22 – HU28<', '>HU22 – HU28, HU31 – HU32<').replace('>19<', '>32<')
x = x[:s] + tr + x[e:]

# Tabla 21: HU31 y HU32 después de HU25
s, e = fila('quiero descargar o imprimir un documento firmado')
base = sin_ids(x[s:e])
x = x[:e] + poner_celdas(base, ['HU31', 'Como Director o Administrador, quiero ver los indicadores de gestión y los tiempos del proceso, para conocer su desempeño.',
                                'Muestra los documentos emitidos, pendientes, observados, anulados y reemitidos; la mediana y el percentil 90 de los tiempos de cada etapa; las tasas de observación, rechazo, anulación y reemisión, y el volumen por semana o mes. Se filtra por periodo, área y tipo de documento, solo con cifras agregadas.', 'Media', 'RF52']) \
    + poner_celdas(base, ['HU32', 'Como Director o Administrador, quiero que cada verificación del portal público quede registrada y ver sus cifras, para saber cuánto se usa la verificación.',
                          'Cada verificación guarda su fecha, el medio (QR o código) y el resultado, sin datos de quien consulta. Si el registro falla, la verificación responde igual. La pantalla de indicadores muestra el total, el medio y el resultado, con las consultas "No válido" aparte.', 'Media', 'RF53']) + x[e:]

# Tabla 12: RF52 y RF53 después de RF45
s, e = fila('>RF45<')
base = sin_ids(x[s:e])
x = x[:e] + poner_celdas(base, ['RF52', 'El sistema debe mostrar al Director y al Administrador los indicadores de gestión del proceso: documentos emitidos, pendientes, observados, anulados y reemitidos, los tiempos de cada etapa y las tasas de observación, rechazo, anulación y reemisión, filtrados por periodo, área y tipo de documento.']) \
    + poner_celdas(base, ['RF53', 'El sistema debe registrar cada verificación del portal público, con su fecha, el medio y el resultado, sin datos de quien consulta, y mostrar sus cifras en los indicadores.']) + x[e:]

# ---------- 8. Numeración final ----------
orden = {}
for m in re.finditer(r'§(\w+)§', x):
    if m.group(1) not in orden:
        orden[m.group(1)] = len(orden) + 1
x = re.sub(r'§(\w+)§', lambda m: str(orden[m.group(1)]), x)
falt = set(re.findall(r'¤(\w+)¤', x)) - set(orden)
assert not falt, falt
x = re.sub(r'¤(\w+)¤', lambda m: str(orden[m.group(1)]), x)
print('figuras:', len(orden))
print({k: v for k, v in orden.items()})

open(U + 'word/document.xml', 'w', encoding='utf-8').write(x)
open(U + 'word/_rels/document.xml.rels', 'w', encoding='utf-8').write(rels)

# Que Word actualice los índices al abrir
st = open(U + 'word/settings.xml', encoding='utf-8').read()
if '<w:updateFields' not in st:
    pos = min(st.index(t) for t in ('<w:hdrShapeDefaults', '<w:footnotePr', '<w:endnotePr', '<w:compat', '<w:docVars', '<w:rsids') if t in st)
    st = st[:pos] + '<w:updateFields w:val="true"/>' + st[pos:]
    open(U + 'word/settings.xml', 'w', encoding='utf-8').write(st)
