import { spawn } from 'node:child_process';
import net from 'node:net';
import os from 'node:os';

/*
|==============================================================================
| Lanzador inteligente de Expo Go en red Wi-Fi local (Windows / Linux / macOS)
|==============================================================================
|
| ¿POR QUÉ EXISTE ESTE SCRIPT?
| En Linux con Docker (`docker0`, `br-*`) y/o Tailscale (`tailscale0`), y en
| Windows con WSL, Hyper-V o VirtualBox, `expo start` puede elegir una interfaz
| virtual para armar el código QR, haciendo imposible entrar desde Expo Go.
|
| Este script detecta automáticamente la interfaz física Wi-Fi / Ethernet
| (por ejemplo `wlp2s0` en Linux, o `Wi-Fi` / `Ethernet` en Windows), fija
| `REACT_NATIVE_PACKAGER_HOSTNAME` con esa IP y levanta Expo Go en modo
| `--lan --go`.
|
| Si la detección automática falla, define la IP manualmente:
|   Windows PowerShell:  $env:EXPO_LAN_IP="192.168.1.50"; npm run lan
|   Linux / macOS:       EXPO_LAN_IP=192.168.1.50 npm run lan
|
*/

const VIRTUAL_INTERFACE_PATTERN =
  /(^lo$|loopback|docker|^br-|veth|virbr|tailscale|^tun|^tap|^wg|wireguard|openvpn|^zt|zerotier|vethernet|virtualbox|vmware|hyper-v|wsl|wi-fi direct|virtual adapter|bluetooth|npcap|hamachi|radmin|vpn|ppp|utun|awdl|llw|^bridge|local area connection\*)/i;

const WIFI_INTERFACE_PATTERN = /^(wl|wi[- ]?fi|wlan|wireless)/i;
const ETHERNET_INTERFACE_PATTERN = /^(en|eth|ethernet)/i;

function detectPhysicalLanIp() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;

    const lower = name.toLowerCase();

    // Ignorar adaptadores virtuales (Docker, WSL, Hyper-V, VPN, etc.).
    if (VIRTUAL_INTERFACE_PATTERN.test(lower)) {
      continue;
    }

    for (const info of entries) {
      const isIPv4 = info.family === 'IPv4' || info.family === 4;

      if (!isIPv4 || info.internal) {
        continue;
      }

      const isWifi = WIFI_INTERFACE_PATTERN.test(lower);
      const isEthernet = ETHERNET_INTERFACE_PATTERN.test(lower);
      const priority = isWifi ? 1 : isEthernet ? 2 : 3;

      candidates.push({ name, address: info.address, priority });
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  return candidates[0] ?? null;
}

const manualIp = (process.env.EXPO_LAN_IP ?? '').trim();
let detected = null;

if (manualIp) {
  if (net.isIP(manualIp) === 4) {
    detected = { name: 'EXPO_LAN_IP', address: manualIp };
  } else {
    console.warn(
      `\nAVISO: EXPO_LAN_IP="${manualIp}" no es una IPv4 válida. Se detectará automáticamente.`
    );
  }
}

if (!detected) {
  detected = detectPhysicalLanIp();
}

const env = { ...process.env };

console.log('\n==============================================================');
console.log('  Credenciales ITSS — Lanzador Expo Go (Windows / Linux / macOS)');
console.log('==============================================================');

if (detected) {
  env.REACT_NATIVE_PACKAGER_HOSTNAME = detected.address;
  console.log(`✔ Interfaz detectada: ${detected.name} -> ${detected.address}`);
  console.log(`✔ QR de Expo Go apuntará a:  exp://${detected.address}:8081`);
  console.log(`✔ La app conectará la API a: http://${detected.address}:8000/api`);
} else {
  console.log('⚠ No se detectó una interfaz Wi-Fi/Ethernet física.');
  console.log('   Define EXPO_LAN_IP con tu IP local y vuelve a ejecutar:');
  console.log('   Windows:  $env:EXPO_LAN_IP="192.168.1.50"; npm run lan');
  console.log('   Linux:    EXPO_LAN_IP=192.168.1.50 npm run lan');
}

console.log('\nSi el celular no logra conectar al escanear el QR:');

if (process.platform === 'win32') {
  console.log('  1) Permite PHP (8000) y Node (8081) en el Firewall de Windows, red privada.');
  console.log('  2) Verifica que el celular y la PC estén en la misma red Wi-Fi.');
  console.log('  3) Si la IP detectada no es la correcta, define EXPO_LAN_IP y reintenta.');
} else if (process.platform === 'linux') {
  console.log('  1) Abre los puertos en UFW (solo una vez):');
  console.log('     sudo ufw allow 8081/tcp && sudo ufw allow 8000/tcp');
  console.log('  2) Verifica que celular y PC estén en la misma red Wi-Fi.');
  console.log('  3) Verifica que Laravel esté corriendo con:');
  console.log('     php artisan serve --host=0.0.0.0 --port=8000');
} else {
  console.log('  1) Permite PHP (8000) y Node (8081) en el firewall de macOS.');
  console.log('  2) Verifica que el celular y la Mac estén en la misma red Wi-Fi.');
}

console.log('==============================================================\n');

const extraArgs = process.argv.slice(2);
const isWindows = process.platform === 'win32';
const command = isWindows ? 'npx.cmd' : 'npx';

const child = spawn(
  command,
  ['expo', 'start', '--lan', '--go', ...extraArgs],
  {
    stdio: 'inherit',
    env,
    // En Windows `npx` es un archivo .cmd y necesita un shell para ejecutarse.
    shell: isWindows,
  }
);

child.on('error', (error) => {
  console.error(`\nNo se pudo iniciar Expo: ${error.message}`);
  console.error('Verifica que Node.js y npm estén instalados y disponibles en el PATH.');
  process.exit(1);
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
