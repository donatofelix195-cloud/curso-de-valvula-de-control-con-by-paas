# Simulador Interactivo 3D y Video Narrativo de Arreglo de Válvulas de Gas

Este proyecto es una plataforma interactiva y educativa diseñada para ilustrar el funcionamiento físico, el protocolo de seguridad y el desvío por bypass en un arreglo de válvulas de regulación de presión de gas.

## Estructura del Proyecto

*   **`index.html`**: Página principal del simulador. Carga las bibliotecas **Three.js** y **OrbitControls** para renderizado WebGL en 3D directo en el navegador, junto a una interfaz SCADA con manómetros y HUD digital.
*   **`styles.css`**: Hoja de estilos con variables dinámicas CSS, diseño translúcido (*glassmorphic*), tema oscuro industrial y LEDs de advertencia.
*   **`app.js`**: El núcleo de la simulación. Gestiona:
    *   **Escena 3D**: Renderizado de tuberías metálicas, soportes industriales y modelos de válvulas tridimensionales.
    *   **Física de Partículas**: Movimiento tridimensional de las moléculas de gas variando velocidad y color según la presión sectorizada.
    *   **Cámaras Cinemáticas**: Transición fluida del enfoque de la cámara (paneos, zooms) sincronizada con las fases del entrenamiento.
    *   **Audio y Narración**: Síntesis de voz en español (Web Speech API) leyendo las lecciones educativas.
    *   **Colisión 3D (Raycasting)**: Detección de clics en las válvulas manuales 3D para abrirlas/cerrarlas en modo interactivo.
*   **`generate_video.py`**: Script complementario de Python (OpenCV/Pillow) que compila de forma local los esquemas animados por si se requiere un archivo de video tradicional.

---

## Cómo Ejecutar el Simulador en 3D

1.  Ve a tu carpeta de Descargas e ingresa al directorio:
    `C:\Users\Dfelix25046\Downloads\gas_valve_simulation\`
2.  Haz doble clic sobre el archivo **`index.html`** para abrirlo en tu navegador web (Google Chrome, Microsoft Edge, Opera o Mozilla Firefox).
3.  **¡Listo!** El simulador cargará la escena 3D en tiempo real.

---

## Guía de Uso del Simulador

### A) Modo Video Narrado (Por Defecto)
1.  Haz clic en **"Iniciar Narración"** (botón azul en la barra de control).
2.  La simulación comenzará a moverse sola: la cámara hará acercamientos automáticos a cada válvula para mostrártela en 3D, mientras escuchas la **voz del narrador en español** y lees los subtítulos explicativos.
3.  Puedes pausar, reanudar, silenciar la voz o hacer clic en cualquiera de las fases del panel derecho para saltar directamente a ella.

### B) Modo Control Libre 3D
1.  Activa el botón **"Control Libre 3D"** en la tarjeta de Modo de Funcionamiento (panel derecho).
2.  **Navegación 3D**:
    *   **Rotar**: Arrastra manteniendo pulsado el botón izquierdo del mouse.
    *   **Desplazar (Pan)**: Arrastra manteniendo pulsado el botón derecho del mouse.
    *   **Zoom**: Usa la rueda de desplazamiento del mouse.
3.  **Interacción de Válvulas**: Haz clic directamente sobre cualquiera de las válvulas 3D en pantalla (los volantes rojos o naranja, o la válvula de control azul). Verás cómo gira el volante, el indicador LED cambia de color (Verde = Abierta, Rojo = Cerrada) y los manómetros analógicos y el HUD recalculan las presiones en tiempo real.

---

## Cómo Grabar/Exportar la Simulación a Video MP4 con Audio en Windows

Debido a que los navegadores bloquean la grabación automática de la voz de síntesis del sistema por seguridad, la forma más rápida y con mejor calidad para guardar esta simulación como video `.mp4` con audio es usando la **Barra de Juegos de Windows (preinstalada de fábrica)**:

1.  Abre el simulador en tu navegador (`index.html`).
2.  Presiona el atajo de teclado **`Win` + `G`** para abrir la barra de juegos, o simplemente **`Win` + `Alt` + `R`** para comenzar a grabar directamente.
3.  Haz clic en **"Iniciar Narración"** en el simulador.
4.  La grabadora registrará la pantalla en 3D a 60 FPS fluidos junto con la narración hablada en español.
5.  Cuando termine el recorrido (Etapa 6), presiona de nuevo **`Win` + `Alt` + `R`** para detener la grabación.
6.  Tu video `.mp4` con audio y video 3D estará guardado automáticamente en tu carpeta de Windows: `C:\Users\TuUsuario\Videos\Captures\`.
