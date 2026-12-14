# Navegador de pruebas de la DRA (Chrome + Playwright MCP por CDP)

Para que una sesión de Claude Code **en la PC del equipo** maneje un Chrome real: el usuario inicia sesión a mano y el agente navega, carga datos y toma capturas. No se puede desde una sesión en la nube: esa sesión no llega al `localhost` de la PC.

Entorno: Windows 11 con WSL2 en red *mirrored* (el `localhost` de WSL es el de Windows) y Claude Code corriendo en WSL.

## 1. Arquitectura

```
Claude Code (WSL, en tesis_fernando)
   └─ MCP "playwright" ──CDP http://localhost:9225──► Chrome de Windows, perfil "dra-pruebas"
```

Los puertos 9222, 9223 y 9224 los usan otros proyectos de la misma PC: **la DRA usa el 9225**.

## 2. Preparación (una sola vez)

### 2.1 Acceso directo de Chrome

Crear un acceso directo "Chrome DRA pruebas" con este destino (ajustar la ruta de Chrome si está en `Program Files (x86)`):

```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir="%USERPROFILE%\ChromeProfiles\dra-pruebas" --remote-debugging-port=9225
```

- **Desde Git Bash** no funciona `%USERPROFILE%` (es sintaxis de Windows) y Chrome abre el perfil normal ("Se está abriendo en una sesión de navegador existente"). Usar la ruta completa y terminar con `&`:
  `"/c/Program Files/Google/Chrome/Application/chrome.exe" --user-data-dir="C:\Users\<usuario>\ChromeProfiles\dra-pruebas" --remote-debugging-port=9225 &`
  Si salió bien, la terminal dice `DevTools listening on ws://…` y Chrome abre limpio ("Mantener sesión cerrada").
- `--user-data-dir` es una carpeta propia: el inicio de sesión persiste y no se mezcla con el Chrome personal. Chrome exige un perfil distinto del normal para abrir el puerto.
- Comprobar desde WSL: `curl -s http://localhost:9225/json/version` debe devolver un JSON con `webSocketDebuggerUrl`.

### 2.2 El repositorio en WSL

```bash
git clone https://github.com/Garyn14/TESIS_FERNANDO.git ~/tesis_fernando   # si aún no está
cd ~/tesis_fernando && git pull
```

La autoría de los commits se configura como dice `CLAUDE.md` (sección "Autoría de los commits").

### 2.3 Registrar el Playwright MCP (dentro de la carpeta del proyecto)

```bash
cd ~/tesis_fernando
claude mcp add -s local playwright -- npx @playwright/mcp@0.0.86 --cdp-endpoint http://localhost:9225
claude mcp list   # debe decir: playwright ... ✔ Connected (con el Chrome del 2.1 abierto)
```

Las herramientas `mcp__playwright__*` solo se cargan al iniciar Claude Code: si se agrega el MCP con una sesión abierta, reiniciarla con `claude --resume`.

### 2.4 Variante en Windows (sin WSL)

Si Claude Code corre directamente en Windows (como en la sesión del 14/12/2026), no hace falta WSL:

1. **Acceso directo en el escritorio** "Chrome - DRA pruebas", con el mismo destino del 2.1 pero con la ruta completa (`C:\Users\<usuario>\ChromeProfiles\dra-pruebas`) y, si se quiere, la dirección de PROD al final.
2. **Registrar el MCP** desde la carpeta del repositorio clonado (por ejemplo `D:\TESIS_FERNANDO`), con el mismo comando del 2.3 (`claude mcp add -s local playwright -- npx @playwright/mcp@0.0.86 --cdp-endpoint http://localhost:9225`).
3. **Reiniciar la sesión** con `claude --resume`: las herramientas `mcp__playwright__*` no aparecen hasta entonces.
4. La carpeta `.playwright-mcp/` que el MCP crea en la raíz del repositorio guarda capturas y registros de la página: **no se sube** al repositorio (público). Excluirla con `echo ".playwright-mcp/" >> .git/info/exclude`.

Otro navegador distinto es el **integrado de la app de escritorio de Claude** (herramientas `mcp__Claude_Browser__*`): sirve para leer páginas públicas, pero **no** tiene la sesión de PROD ni el perfil `dra-pruebas`. Su panel puede estar oculto: se muestra con el panel "Browser" de la app.

## 3. Cada vez que se use

1. Abrir el acceso directo "Chrome DRA pruebas".
2. En ese Chrome, **iniciar sesión a mano** en la plataforma del ambiente que toque.
3. En WSL: `cd ~/tesis_fernando && claude`, y pedirle: *"Lee CLAUDE.md y docs/tesis/TRASPASO.md y usa el navegador de pruebas (docs/arquitectura/navegador-de-pruebas.md) para …"*.

## 4. Ambientes

| Ambiente | Plataforma | Portal |
|---|---|---|
| Local (`./e2e/levantar.sh demo`) | http://localhost:5173 | http://localhost:5174 |
| QA (encenderlo antes con "QA – Encender") | https://d1px0ea1324c4y.cloudfront.net | https://d3u5jxvc0sbgm7.cloudfront.net |
| PROD | https://d3mn8k34zrn3aw.cloudfront.net | https://d2vpr5ni8b0nya.cloudfront.net |

## 5. Reglas para el agente

- **El inicio de sesión lo hace el usuario.** El agente nunca escribe contraseñas ni maneja la billetera MetaMask; si cae en la pantalla de inicio de sesión, se detiene y lo pide.
- No cerrar la ventana, el navegador ni pestañas. Reutilizar la pestaña del ambiente (`browser_tabs list`).
- No leer ni reportar cookies, `localStorage`, tokens ni cabeceras `Authorization`.
- **PROD es solo lectura**, salvo lo que el usuario pida expresamente. Excepción vigente: la **demo para el cliente** (14/12/2026), con datos parecidos a los reales pero **inventados** (nombres, DNI y empresas ficticios). Lo que se firme queda en la blockchain hasta que PROD se reinicie después de la demo (`docs/tesis/TRASPASO.md`, sección 5).
- Evidencia: capturas en `docs/evidencias/…` solo si van a la documentación; las de trabajo, fuera del repositorio. El repositorio es público: ninguna captura con datos reales.

## 6. Problemas frecuentes

| Síntoma | Solución |
|---|---|
| `playwright ✗ Failed` en `claude mcp list` | El Chrome del 2.1 no está abierto con el puerto: abrir el acceso directo |
| `curl localhost:9225/json/version` no responde | Hay otra ventana de ese perfil abierta sin el puerto: cerrar todas y reabrir con el acceso directo |
| Desde WSL no llega a `localhost:9225` | Revisar `networkingMode=mirrored` en `%USERPROFILE%\.wslconfig`, o usar la IP de Windows en `--cdp-endpoint` |
| No aparecen las herramientas `mcp__playwright__*` | Reiniciar Claude Code con `claude --resume` |
