// CONFIGURACIÓN INDUSTRIAL Y FISICA DE FLUIDOS
const PHYSICS = {
    pressureInletMax: 150.0,    // PSI máxima aguas arriba
    pressureRegulated: 40.0,    // PSI regulada por VCP
    pressureMaintSafe: 0.0,     // PSI segura para mantenimiento
    flowBaseVelocity: 0.15      // Velocidad base de las partículas
};

// ESTADO GLOBAL DE LA SIMULACIÓN
let simState = {
    // Estado de las válvulas
    vsm1: true,   // Válvula de Aislamiento 1 (true = Abierta, false = Cerrada)
    vcp: true,    // Válvula de Control de Presión
    vsm2: true,   // Válvula de Aislamiento 2
    vbp: false,   // Válvula de Bypass (false = Cerrada)

    // Estado físico calculado en tiempo real
    pressInlet: 150.0,
    pressCenter: 40.0,
    pressOutlet: 40.0,
    flowActive: "LÍNEA PRINCIPAL", // "LÍNEA PRINCIPAL", "BYPASS", "SIN FLUJO"
    flowSpeed: PHYSICS.flowBaseVelocity,

    // Modo y reproducción
    mode: "narrated",       // "narrated" o "interactive"
    isPlaying: false,       // Estado de reproducción del video explicativo
    currentStep: 0,         // Paso actual del video (0 a 5)
    stepProgress: 0,        // Progreso temporal de la etapa actual
    isMuted: false,         // Control de narración por voz
    
    // Objetos Three.js
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    valves3D: {},          // Referencias a los componentes de las válvulas 3D para rotarlos/colorearlos
    gauges3D: {},          // Agujas de manómetros
    particles: [],         // Lista de esferas de partículas de gas
    lights: {},
    ambientSafeZone: null, // Esfera luminosa de mantenimiento seguro
    
    // Animación de cámara
    camTargetPos: new THREE.Vector3(0, 3, 18),
    camTargetLookAt: new THREE.Vector3(0, 0, 0),
    camCurrentLookAt: new THREE.Vector3(0, 0, 0),
    
    // Narración por voz
    synth: window.speechSynthesis,
    currentUtterance: null
};

// GUION DE LA NARRACIÓN CINEMÁTICA EN 3D
const narrativeSteps = [
    {
        title: "1. Introducción al Arreglo de Válvulas",
        text: "Bienvenido al simulador interactivo 3D. Este arreglo regula la presión de gas. Está compuesto por una Válvula de Control (VCP) protegida por un Filtro 'Y' de impurezas a la izquierda. Cuenta con dos válvulas de aislamiento (VSM-1 y 2), una Válvula de Alivio (PSV) a la derecha para ventear sobrepresiones, y un bypass superior. En la base de la VCP existe una válvula de drenaje (purga) manual para vaciar la sección durante mantenimientos.",
        inlet: 150.0, center: 40.0, outlet: 40.0,
        vsm1: true, vcp: true, vsm2: true, vbp: false,
        flow: "LÍNEA PRINCIPAL",
        camPos: { x: -12, y: 5, z: 15 },
        camLook: { x: 0, y: 0.5, z: 0 },
        duration: 12000, // milisegundos
        techTitle: "Arreglo en Puente de Regulación",
        techFunc: "Reducir presión y asegurar continuidad de suministro",
        techDesign: "Línea principal redundante con lazo de bypass superior",
        techPhysics: "Sistema en estado estático y presurizado"
    },
    {
        title: "2. Operación Normal del Sistema",
        text: "En condiciones normales de operación, el gas entra a alta presión por la izquierda a ciento cincuenta PSI. El gas fluye pasando por el Filtro 'Y', el cual atrapa partículas y óxido de la tubería para proteger a la válvula central. Al llegar a la Válvula de Control de Presión, esta estrangula el flujo reduciendo y estabilizando la presión a cuarenta PSI. El gas sale finalmente a través de la VSM-2 hacia la red de consumo doméstico.",
        inlet: 150.0, center: 40.0, outlet: 40.0,
        vsm1: true, vcp: true, vsm2: true, vbp: false,
        flow: "LÍNEA PRINCIPAL",
        camPos: { x: 0, y: 2, z: 9 },
        camLook: { x: 0, y: 0, z: 0 },
        duration: 13500,
        techTitle: "Válvula de Control de Presión (VCP)",
        techFunc: "Regulación dinámica y automática de salida",
        techDesign: "Actuador de diafragma neumático",
        techPhysics: "Pérdida de carga localizada controlada (Efecto Joule-Thomson)"
    },
    {
        title: "3. Falla Crítica en Línea Principal",
        text: "Supongamos una falla mecánica: la VCP pierde control o se bloquea. La presión aguas abajo podría subir peligrosamente. Si la presión continuara subiendo hacia límites letales, la Válvula de Alivio (PSV) a la derecha se dispararía automáticamente para ventear el gas a la atmósfera. Por seguridad, nuestro sistema se bloquea: el flujo se interrumpe y la presión aguas abajo cae a cero PSI, mientras que la presión central se eleva a ciento cincuenta PSI.",
        inlet: 150.0, center: 150.0, outlet: 0.0,
        vsm1: true, vcp: false, vsm2: true, vbp: false,
        flow: "SIN FLUJO",
        camPos: { x: 4, y: 1.5, z: 6 },
        camLook: { x: 6, y: 0, z: 0 },
        duration: 14000,
        techTitle: "Bloqueo por Falla Neumática",
        techFunc: "Interrupción de flujo por seguridad activa",
        techDesign: "Bloqueo de vástago de la válvula VCP",
        techPhysics: "Igualación de presiones aguas arriba, caída aguas abajo"
    },
    {
        title: "4. Cierre de VSM-1 y Apertura de Bypass",
        text: "Ante la falla, el primer paso del operador es cerrar mecánicamente la VSM-1 para sellar la entrada de alta presión a la válvula de control y desairar esa tubería. Simultáneamente, va abriendo poco a poco la válvula de Bypass manual en el anillo superior. Esto permite redirigir el flujo hacia los consumidores de manera segura y regulada, recuperando la presión de salida a cuarenta PSI.",
        inlet: 150.0, center: 0.0, outlet: 40.0,
        vsm1: false, vcp: false, vsm2: true, vbp: true,
        flow: "BYPASS",
        camPos: { x: -6, y: 3, z: 10 },
        camLook: { x: -6, y: 0, z: 0 },
        duration: 15500,
        techTitle: "Aislamiento de Entrada y Bypass",
        techFunc: "Bloqueo primario y derivación de flujo",
        techDesign: "Cierre de compuerta y apertura gradual manual",
        techPhysics: "Caída de presión central por bloqueo de fuente"
    },
    {
        title: "5. Cierre de VSM-2 y Aislamiento Total",
        text: "Con el flujo por el bypass estabilizado y los consumidores abastecidos, el operador procede a terminar de cerrar la VSM-2. Esto aísla completamente por ambos extremos la válvula de control dañada. La cámara central queda totalmente despresurizada y encapsulada sin interrumpir el flujo principal de la planta.",
        inlet: 150.0, center: 0.0, outlet: 40.0,
        vsm1: false, vcp: false, vsm2: false, vbp: true,
        flow: "BYPASS",
        camPos: { x: 6, y: 2, z: 12 },
        camLook: { x: 6, y: 0, z: 0 },
        duration: 14500,
        techTitle: "Aislamiento Secundario",
        techFunc: "Encapsulamiento hermético del equipo dañado",
        techDesign: "Cierre de doble bloqueo mecánico",
        techPhysics: "Aislamiento total de reflujo aguas abajo"
    },
    {
        title: "6. Área Segura para Mantenimiento",
        text: "¡Objetivo logrado! El tramo central de la tubería se encuentra completamente despresurizado, sin flujo y aislado mecánicamente de las presiones de entrada y salida, delimitando un área de trabajo cien por ciento segura. Los ingenieros de mantenimiento pueden desarmar y reparar la válvula de control sin riesgo, garantizando continuidad y seguridad.",
        inlet: 150.0, center: 0.0, outlet: 40.0,
        vsm1: false, vcp: false, vsm2: false, vbp: true,
        flow: "BYPASS",
        camPos: { x: 0, y: 1.2, z: 6 },
        camLook: { x: 0, y: 0, z: 0 },
        duration: 13000,
        techTitle: "Trabajo Seguro de Mantenimiento",
        techFunc: "Intervención de componentes sin parada de planta",
        techDesign: "Área delimitada segura (Presión = 0 PSI)",
        techPhysics: "Presión cero estable, flujo continuo por bypass"
    }
];

// INICIALIZACIÓN DE LA APLICACIÓN AL CARGAR
window.addEventListener('DOMContentLoaded', () => {
    init3D();
    setupEventListeners();
    updatePhysics();
    animate(0);
});

// INICIALIZAR ESCENA 3D DE THREE.JS
function init3D() {
    const container = document.getElementById('canvas-container3d');
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Escena
    simState.scene = new THREE.Scene();
    simState.scene.background = new THREE.Color(0xf1f5f9);
    simState.scene.fog = new THREE.FogExp2(0xf1f5f9, 0.015);

    // 2. Cámara
    simState.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    // Posición inicial de la cámara
    simState.camera.position.set(-15, 6, 20);
    simState.camTargetPos.set(-15, 6, 20);
    simState.camTargetLookAt.set(0, 0.5, 0);

    // 3. Renderizador WebGL con Antialiasing y Sombras
    simState.renderer = new THREE.WebGLRenderer({ antialias: true });
    simState.renderer.setSize(width, height);
    simState.renderer.setPixelRatio(window.devicePixelRatio);
    simState.renderer.shadowMap.enabled = true;
    simState.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(simState.renderer.domElement);

    // 4. Controles de Órbita
    simState.controls = new THREE.OrbitControls(simState.camera, simState.renderer.domElement);
    simState.controls.enableDamping = true;
    simState.controls.dampingFactor = 0.05;
    simState.controls.maxPolarAngle = Math.PI / 2 - 0.05; // Evita ir bajo el suelo
    simState.controls.minDistance = 3;
    simState.controls.maxDistance = 40;

    // 5. Iluminación Industrial
    // Luz ambiental muy clara para visibilidad completa
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    simState.scene.add(ambientLight);

    // Luces Direccionales del Techo (Simulan paneles LED de planta)
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight1.position.set(-10, 15, 10);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    simState.scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x00e5ff, 0.4); // Matiz azul industrial más fuerte
    dirLight2.position.set(10, 10, -5);
    simState.scene.add(dirLight2);

    // 6. Geometría: Construir la planta de gas
    buildGridFloor();
    buildPipeline3D();
    buildValves3D();
    buildGauges3D();
    buildMaintSafeZone();

    // Luces puntuales decorativas (LEDs de las válvulas)
    createValveLEDs();

    // 7. Sistema de Partículas de Gas
    initParticles3D();

    // Ajustar tamaño al redimensionar ventana
    window.addEventListener('resize', onWindowResize);
}

// -------------------------------------------------------------
// CONSTRUCCIÓN DE COMPONENTES GEOMÉTRICOS (MODELADO 3D)
// -------------------------------------------------------------

// Suelo industrial cuadriculado
function buildGridFloor() {
    // Rejilla de fondo clara
    const gridHelper = new THREE.GridHelper(80, 80, 0x0077b6, 0xcbd5e1);
    gridHelper.position.y = -1.5;
    simState.scene.add(gridHelper);

    // Plano del suelo metálico gris pizarra claro
    const floorGeo = new THREE.PlaneGeometry(100, 100);
    const floorMat = new THREE.MeshStandardMaterial({
        color: 0xdde3ea,
        roughness: 0.6,
        metalness: 0.5
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.52;
    floor.receiveShadow = true;
    simState.scene.add(floor);
}

// Construcción de Tuberías 3D usando cilindros metálicos
function buildPipeline3D() {
    const pipeMaterial = new THREE.MeshStandardMaterial({
        color: 0xa5b1c2, // Acero plateado claro
        metalness: 0.85,
        roughness: 0.25,
        bumpScale: 0.05
    });

    const pipeRadius = 0.35;
    const segments = 32;

    // Función auxiliar para crear y añadir tramos de tubo
    function addPipeSegment(xStart, xEnd, yStart, yEnd, zStart, zEnd) {
        const dx = xEnd - xStart;
        const dy = yEnd - yStart;
        const dz = zEnd - zStart;
        const length = Math.sqrt(dx*dx + dy*dy + dz*dz);

        const geom = new THREE.CylinderGeometry(pipeRadius, pipeRadius, length, segments);
        const mesh = new THREE.Mesh(geom, pipeMaterial);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // Posicionar en el punto medio
        mesh.position.set(xStart + dx/2, yStart + dy/2, zStart + dz/2);

        // Rotar el cilindro para alinear con la dirección del flujo
        const direction = new THREE.Vector3(dx, dy, dz).normalize();
        const up = new THREE.Vector3(0, 1, 0);
        const quaternion = new THREE.Quaternion().setFromUnitVectors(up, direction);
        mesh.setRotationFromQuaternion(quaternion);

        simState.scene.add(mesh);
    }

    // A) LÍNEA PRINCIPAL (y = 0, z = 0)
    addPipeSegment(-16, -10, 0, 0, 0, 0); // Entrada a T-Entrada
    addPipeSegment(-10, -6, 0, 0, 0, 0);  // T-Entrada a VSM-1
    addPipeSegment(-6, 0, 0, 0, 0, 0);    // VSM-1 a VCP
    addPipeSegment(0, 6, 0, 0, 0, 0);     // VCP a VSM-2
    addPipeSegment(6, 10, 0, 0, 0, 0);    // VSM-2 a T-Salida
    addPipeSegment(10, 16, 0, 0, 0, 0);   // T-Salida a Salida

    // B) LAZO DE BYPASS (Anillo Superior)
    // T-Entrada sube
    addPipeSegment(-10, -10, 0, 3.5, 0, 0);
    // Codo superior izquierdo hacia VBP
    addPipeSegment(-10, 0, 3.5, 3.5, 0, 0);
    // VBP hacia codo superior derecho
    addPipeSegment(0, 10, 3.5, 3.5, 0, 0);
    // T-Salida sube desde la tubería principal
    addPipeSegment(10, 10, 0, 3.5, 0, 0);

    // C) SOPORTES DE TUBERÍA (Pilares industriales al suelo)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf1c40f, roughness: 0.5 }); // Amarillo seguridad
    const pillarGeo = new THREE.CylinderGeometry(0.1, 0.1, 1.5, 16);
    
    const supportPositions = [-14, -8, -4, 4, 8, 14];
    supportPositions.forEach(x => {
        const pillar = new THREE.Mesh(pillarGeo, pillarMat);
        pillar.position.set(x, -0.75, 0);
        simState.scene.add(pillar);
        
        // Base del pilar
        const baseGeo = new THREE.BoxGeometry(0.4, 0.1, 0.4);
        const base = new THREE.Mesh(baseGeo, pillarMat);
        base.position.set(x, -1.45, 0);
        simState.scene.add(base);
    });

    // Uniones en T decorativas
    const teeGeo = new THREE.SphereGeometry(0.48, 16, 16);
    const tee1 = new THREE.Mesh(teeGeo, pipeMaterial);
    tee1.position.set(-10, 0, 0);
    simState.scene.add(tee1);

    const tee2 = new THREE.Mesh(teeGeo, pipeMaterial);
    tee2.position.set(10, 0, 0);
    simState.scene.add(tee2);

    const tee3 = new THREE.Mesh(teeGeo, pipeMaterial);
    tee3.position.set(-10, 3.5, 0);
    simState.scene.add(tee3);

    const tee4 = new THREE.Mesh(teeGeo, pipeMaterial);
    tee4.position.set(10, 3.5, 0);
    simState.scene.add(tee4);
}

// Creación de las Válvulas 3D Interactivas
function buildValves3D() {
    // Materiales comunes
    const ironMaterial = new THREE.MeshStandardMaterial({ color: 0x2c3e50, metalness: 0.7, roughness: 0.4 });
    const steelMaterial = new THREE.MeshStandardMaterial({ color: 0xdcdde1, metalness: 0.9, roughness: 0.2 });
    const brassMaterial = new THREE.MeshStandardMaterial({ color: 0xeccc68, metalness: 0.8, roughness: 0.3 });
    const handleMaterial = new THREE.MeshStandardMaterial({ color: 0xff4757, metalness: 0.5, roughness: 0.5 }); // Rojo para manuales
    const bypassHandleMaterial = new THREE.MeshStandardMaterial({ color: 0xffa502, metalness: 0.5, roughness: 0.5 }); // Naranja para bypass
    const glassMaterial = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.35, transmission: 0.9, ior: 1.5, side: THREE.DoubleSide });
    const seatMaterial = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.2 }); // Oro/Latón para asientos

    // --- VÁLVULA DE AISLAMIENTO 1 (VSM-1 - Compuerta manual) ---
    const vsm1Group = new THREE.Group();
    vsm1Group.position.set(-6, 0, 0);
    vsm1Group.userData = { id: 'vsm1', type: 'manual' };

    // Cuerpo de la válvula (Cubo central hueco/cristal)
    const bodyV1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.0), glassMaterial);
    bodyV1.castShadow = true;
    vsm1Group.add(bodyV1);

    // Asiento interno (Seat)
    const seat1 = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 16, 32), seatMaterial);
    seat1.rotation.x = Math.PI / 2;
    vsm1Group.add(seat1);

    // Bridas de conexión (Cilindros laterales)
    const flangeGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.3, 24);
    flangeGeo.rotateZ(Math.PI/2);
    const flangeL = new THREE.Mesh(flangeGeo, steelMaterial);
    flangeL.position.x = -0.5;
    const flangeR = flangeL.clone();
    flangeR.position.x = 0.5;
    vsm1Group.add(flangeL, flangeR);

    // Bonete y Cuello (Cilindro vertical superior cristalino)
    const neck1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 16), glassMaterial);
    neck1.position.y = 0.8;
    vsm1Group.add(neck1);

    // Vástago (Eje metálico móvil largo) y Obturador
    const stem1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 16), steelMaterial);
    stem1.position.y = 2.0; // Estado ABIERTO
    
    const plug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.2, 16), steelMaterial);
    plug1.position.y = -1.2; // Base del vástago, que globalmente queda en 0.8 (arriba del flujo)
    stem1.add(plug1);
    vsm1Group.add(stem1);

    // Volante de accionamiento (Toro / Aro)
    const wheel1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.09, 8, 24), handleMaterial);
    wheel1.rotation.x = Math.PI / 2;
    wheel1.position.y = 1.6;

    // Radios (spokes) para hacer visible la rotación
    const spokeGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8);
    // Para que los radios giren con el volante, debemos ponerlos paralelos al plano XY del toro (que está rotado en X)
    // Pero como los cilindros por defecto están en Y, al meterlos en el toro rotado en X (90deg),
    // el Y del cilindro se alinea con el Z local (que es el Y del mundo original).
    // Entonces rotamos los radios 90 grados en X para que estén planos dentro del aro.
    const spoke1 = new THREE.Mesh(spokeGeo, handleMaterial);
    spoke1.rotation.x = Math.PI / 2;
    const spoke2 = new THREE.Mesh(spokeGeo, handleMaterial);
    spoke2.rotation.x = Math.PI / 2;
    spoke2.rotation.z = Math.PI / 2; // Cruzado a 90 grados
    
    wheel1.add(spoke1, spoke2);

    vsm1Group.add(wheel1);

    simState.scene.add(vsm1Group);
    simState.valves3D.vsm1 = { group: vsm1Group, wheel: wheel1, stem: stem1, initialY: 2.0, travelY: -0.8 };


    // --- VÁLVULA DE AISLAMIENTO 2 (VSM-2 - Compuerta manual) ---
    const vsm2Group = vsm1Group.clone();
    vsm2Group.position.set(6, 0, 0);
    vsm2Group.userData = { id: 'vsm2', type: 'manual' };
    
    // Obtener referencias de los hijos clonados
    const seat2 = vsm2Group.children[1];
    const wheel2 = vsm2Group.children[6];
    const stem2 = vsm2Group.children[5];
    
    simState.scene.add(vsm2Group);
    simState.valves3D.vsm2 = { group: vsm2Group, wheel: wheel2, stem: stem2, initialY: 2.0, travelY: -0.8 };


    // --- VÁLVULA DE BYPASS (VBP - Globo manual naranja) ---
    const vbpGroup = new THREE.Group();
    vbpGroup.position.set(0, 3.5, 0);
    vbpGroup.userData = { id: 'vbp', type: 'manual' };

    const bodyVBP = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 24), glassMaterial);
    bodyVBP.scale.set(1.2, 1, 1);
    bodyVBP.castShadow = true;
    vbpGroup.add(bodyVBP);

    const seatBP = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 16, 32), seatMaterial);
    seatBP.rotation.x = Math.PI / 2;
    vbpGroup.add(seatBP);

    const flangeVBPL = flangeL.clone();
    flangeVBPL.position.set(-0.5, 0, 0);
    const flangeVBPR = flangeR.clone();
    flangeVBPR.position.set(0.5, 0, 0);
    vbpGroup.add(flangeVBPL, flangeVBPR);

    const neckBP = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.6, 16), glassMaterial);
    neckBP.position.y = 0.6;
    vbpGroup.add(neckBP);

    const stemBP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 16), steelMaterial);
    stemBP.position.y = 1.4; // Estado ABIERTO
    
    const plugBP = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), steelMaterial);
    plugBP.scale.set(1, 0.6, 1); // Achatado como válvula de globo
    plugBP.position.y = -0.9;
    stemBP.add(plugBP);
    
    vbpGroup.add(stemBP);

    // Volante naranja de Bypass
    const wheelBP = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 24), bypassHandleMaterial);
    wheelBP.rotation.x = Math.PI / 2;
    wheelBP.position.y = 1.3;

    // Radios (spokes) para el Bypass
    const spokeGeoBP = new THREE.CylinderGeometry(0.03, 0.03, 0.84, 8);
    const spokeBP1 = new THREE.Mesh(spokeGeoBP, bypassHandleMaterial);
    spokeBP1.rotation.x = Math.PI / 2;
    const spokeBP2 = new THREE.Mesh(spokeGeoBP, bypassHandleMaterial);
    spokeBP2.rotation.x = Math.PI / 2;
    spokeBP2.rotation.z = Math.PI / 2;
    
    wheelBP.add(spokeBP1, spokeBP2);

    vbpGroup.add(wheelBP);

    simState.scene.add(vbpGroup);
    simState.valves3D.vbp = { group: vbpGroup, wheel: wheelBP, stem: stemBP, initialY: 1.4, travelY: -0.5 };


    // --- VÁLVULA DE CONTROL DE PRESIÓN (VCP - Automática/Actuador azul) ---
    const vcpGroup = new THREE.Group();
    vcpGroup.position.set(0, 0, 0);
    vcpGroup.userData = { id: 'vcp', type: 'control' };

    // Cuerpo esférico reforzado cristalino
    const bodyVCP = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 24), glassMaterial);
    bodyVCP.scale.set(1.1, 1.1, 1.1);
    bodyVCP.castShadow = true;
    vcpGroup.add(bodyVCP);

    // Asiento
    const seatVCP = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 16, 32), seatMaterial);
    seatVCP.rotation.x = Math.PI / 2;
    vcpGroup.add(seatVCP);

    // Bridas
    const flangeVCPL = flangeL.clone();
    flangeVCPL.position.set(-0.6, 0, 0);
    const flangeVCPR = flangeR.clone();
    flangeVCPR.position.set(0.6, 0, 0);
    vcpGroup.add(flangeVCPL, flangeVCPR);

    // Yugo del actuador (Estructura de dos columnas)
    const yokeGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.1, 12);
    const yokeL = new THREE.Mesh(yokeGeo, steelMaterial);
    yokeL.position.set(-0.25, 0.9, 0);
    const yokeR = yokeL.clone();
    yokeR.position.x = 0.25;
    vcpGroup.add(yokeL, yokeR);

    // Vástago central de control y obturador
    const stemVCP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.0, 16), brassMaterial);
    stemVCP.position.y = 1.6; // Estado ABIERTO
    
    const plugVCP = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.25, 0.4, 16), brassMaterial);
    plugVCP.position.y = -1.0;
    stemVCP.add(plugVCP);
    vcpGroup.add(stemVCP);

    // Carcasa del Diafragma Neumático (Forma de doble platillo / cono azul)
    const actuatorMaterial = new THREE.MeshStandardMaterial({ color: 0x0984e3, metalness: 0.6, roughness: 0.4 }); // Azul
    const topCapGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.15, 32);
    const topCap = new THREE.Mesh(topCapGeo, actuatorMaterial);
    topCap.position.y = 1.5;
    vcpGroup.add(topCap);

    const baseConeGeo = new THREE.ConeGeometry(0.9, 0.4, 32, 1, true);
    baseConeGeo.rotateX(Math.PI);
    const baseCone = new THREE.Mesh(baseConeGeo, actuatorMaterial);
    baseCone.position.y = 1.3;
    vcpGroup.add(baseCone);
    
    const topConeGeo = new THREE.ConeGeometry(0.9, 0.4, 32, 1, true);
    const topCone = new THREE.Mesh(topConeGeo, actuatorMaterial);
    topCone.position.y = 1.7;
    vcpGroup.add(topCone);

    simState.scene.add(vcpGroup);

    // Válvula de Drenaje (Purga) inferior
    const drainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 16), steelMaterial);
    drainPipe.position.set(0, -0.9, 0); // Hacia abajo desde el centro del cuerpo
    vcpGroup.add(drainPipe);

    const drainValve = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), ironMaterial);
    drainValve.position.set(0, -1.2, 0);
    vcpGroup.add(drainValve);

    const drainHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 12), handleMaterial);
    drainHandle.position.set(0, -1.2, 0.2);
    drainHandle.rotation.x = Math.PI / 2;
    vcpGroup.add(drainHandle);
    simState.valves3D.vcp = { group: vcpGroup, stem: stemVCP, initialY: 1.6, travelY: -0.6, actuator: [topCap, baseCone, topCone] };

    // === COMPONENTES INDUSTRIALES ADICIONALES ===
    // 1. Filtro Tipo Y (Y-Strainer) aguas arriba de VCP (en x = -3)
    const yStrainerGroup = new THREE.Group();
    yStrainerGroup.position.set(-3, 0, 0);
    const strainerMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, metalness: 0.8, roughness: 0.3 }); // Gris hierro
    
    const strainerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 16), strainerMat);
    strainerBody.rotation.z = Math.PI / 2;
    yStrainerGroup.add(strainerBody);
    
    const strainerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.0, 16), strainerMat);
    strainerTube.rotation.z = Math.PI / 4;
    strainerTube.position.set(-0.3, -0.4, 0);
    yStrainerGroup.add(strainerTube);
    
    const strainerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0x2c3e50, metalness: 0.9 }));
    strainerCap.rotation.z = Math.PI / 4;
    strainerCap.position.set(-0.65, -0.75, 0);
    yStrainerGroup.add(strainerCap);
    simState.scene.add(yStrainerGroup);
    simState.valves3D.strainer = { group: yStrainerGroup };

    // 2. Válvula de Alivio de Presión (PSV) aguas abajo (en x = 3)
    const psvGroup = new THREE.Group();
    psvGroup.position.set(3, 0, 0);
    const psvBodyMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, metalness: 0.5, roughness: 0.4 }); // Rojo seguridad
    const ventMat = new THREE.MeshStandardMaterial({ color: 0x95a5a6, metalness: 0.7, roughness: 0.3 });
    
    const psvBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 16), psvBodyMat);
    psvBase.position.set(0, 0.3, 0);
    psvGroup.add(psvBase);
    
    const psvBody = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.8, 16), psvBodyMat);
    psvBody.position.set(0, 0.9, 0);
    psvGroup.add(psvBody);
    
    const psvCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x2c3e50, metalness: 0.9 }));
    psvCap.position.set(0, 1.4, 0);
    psvGroup.add(psvCap);
    
    const psvVent = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.5, 16), ventMat);
    psvVent.position.set(0, 2.0, 0);
    psvGroup.add(psvVent);
    
    const psvVentElbow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), ventMat);
    psvVentElbow.position.set(0, 2.75, 0);
    psvGroup.add(psvVentElbow);
    
    const psvVentOut = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 16), ventMat);
    psvVentOut.rotation.z = Math.PI / 2;
    psvVentOut.position.set(0.3, 2.75, 0);
    psvGroup.add(psvVentOut);
    simState.scene.add(psvGroup);
    simState.valves3D.psv = { group: psvGroup };

    const drainGroup = new THREE.Group();
    drainGroup.position.set(0, -1.2, 0);
    simState.scene.add(drainGroup);
    simState.valves3D.drain = { group: drainGroup };

}

// Luces LEDs indicadoras en las válvulas
function createValveLEDs() {
    const ledGeo = new THREE.SphereGeometry(0.12, 12, 12);
    const pos = {
        vsm1: { x: -6, y: 0.8, z: 0.6 },
        vcp: { x: 0, y: 0.8, z: 0.8 },
        vsm2: { x: 6, y: 0.8, z: 0.6 },
        vbp: { x: 0, y: 4.1, z: 0.6 }
    };

    for (let key in pos) {
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x00e676 }); // Inicialmente verde
        const ledMesh = new THREE.Mesh(ledGeo, ledMat);
        ledMesh.position.set(pos[key].x, pos[key].y, pos[key].z);
        simState.scene.add(ledMesh);

        // Crear una luz puntual tenue para proyectar brillo LED en la válvula
        const pointLight = new THREE.PointLight(0x00e676, 0.5, 2.5);
        pointLight.position.set(pos[key].x, pos[key].y, pos[key].z + 0.2);
        simState.scene.add(pointLight);

        simState.valves3D[key].led = ledMesh;
        simState.valves3D[key].ledLight = pointLight;
    }
}

// Construcción de Manómetros / Instrumentación en 3D
function buildGauges3D() {
    const gaugeBodyMat = new THREE.MeshStandardMaterial({ color: 0x353b48, metalness: 0.7, roughness: 0.3 });
    const faceMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const needleMat = new THREE.MeshBasicMaterial({ color: 0xff1744 }); // Aguja roja

    function addGauge(xPos, yPos, zPos, id) {
        const gaugeGroup = new THREE.Group();
        gaugeGroup.position.set(xPos, yPos, zPos);
        gaugeGroup.rotation.y = Math.PI / 6; // Ligeramente orientado hacia la cámara principal

        // Caja de manómetro cilíndrica
        const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 24), gaugeBodyMat);
        casing.rotation.x = Math.PI / 2;
        gaugeGroup.add(casing);

        // Tubo de conexión al caño
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 12), gaugeBodyMat);
        stem.position.y = -0.5;
        gaugeGroup.add(stem);

        // Cara blanca del cuadrante
        const face = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.02, 24), faceMat);
        face.position.z = 0.125;
        face.rotation.x = Math.PI / 2;
        gaugeGroup.add(face);

        // Aguja indicadora
        const needleGroup = new THREE.Group();
        needleGroup.position.set(0, 0, 0.14);
        
        const needlePart = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.02), needleMat);
        needlePart.position.y = 0.15; // Desplazar centro de pivote al origen del grupo
        needleGroup.add(needlePart);
        
        // Eje central de la aguja
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), gaugeBodyMat);
        cap.rotation.x = Math.PI / 2;
        needleGroup.add(cap);

        gaugeGroup.add(needleGroup);
        simState.scene.add(gaugeGroup);

        simState.gauges3D[id] = needleGroup;
    }

    // Gauge Entrada (aguas arriba de VSM-1)
    addGauge(-8, 0.8, 0, 'inlet');
    // Gauge Salida (aguas abajo de VSM-2)
    addGauge(8, 0.8, 0, 'outlet');
    // Gauge Central (entre VCP y VSM-2)
    addGauge(-1.5, 0.8, 0, 'center');
}

// Esfera semitransparente que representa la zona segura de mantenimiento
function buildMaintSafeZone() {
    const geo = new THREE.SphereGeometry(1.6, 32, 32);
    const mat = new THREE.MeshBasicMaterial({
        color: 0x00e676,
        transparent: true,
        opacity: 0.0, // Inicia totalmente invisible
        wireframe: true
    });
    simState.ambientSafeZone = new THREE.Mesh(geo, mat);
    simState.ambientSafeZone.position.set(0, 0.2, 0);
    simState.scene.add(simState.ambientSafeZone);
}

// -------------------------------------------------------------
// SISTEMA DE FLUJO DE PARTÍCULAS DE GAS EN 3D
// -------------------------------------------------------------

function initParticles3D() {
    const count = 350;
    const geo = new THREE.SphereGeometry(0.12, 8, 8);

    for (let i = 0; i < count; i++) {
        // Inicializar color según el estado
        const mat = new THREE.MeshBasicMaterial({
            color: 0x0284c7,
            transparent: true,
            opacity: 0.9
        });
        const particle = new THREE.Mesh(geo, mat);
        
        // Estado de cada partícula
        resetParticle(particle);
        
        // Distribución inicial aleatoria a lo largo de la tubería para que no arranquen todas juntas
        particle.userData.currentX = -16.0 + Math.random() * 32.0;
        
        simState.scene.add(particle);
        simState.particles.push(particle);
    }
}

// Reiniciar la posición de una partícula al inicio de la tubería
function resetParticle(particle) {
    particle.userData.currentX = -16.0;
    particle.userData.path = "main"; // "main" o "bypass"
    particle.position.set(-16.0, 0, 0);
    particle.userData.speedFactor = 0.8 + Math.random() * 0.4;
    particle.userData.offsetY = (Math.random() - 0.5) * 0.35;
    particle.userData.offsetZ = (Math.random() - 0.5) * 0.35;
}

// Actualización física y movimiento de las partículas de gas en 3D
function updateParticlesPhysics(delta) {
    const speed = simState.flowSpeed;

    simState.particles.forEach(p => {
        // Si no hay flujo activo general, detener partículas con una pequeña oscilación browniana
        if (simState.flowActive === "SIN FLUJO") {
            p.position.x += (Math.random() - 0.5) * 0.01;
            p.position.y += (Math.random() - 0.5) * 0.01;
            p.position.z += (Math.random() - 0.5) * 0.01;
            return;
        }

        // Incrementar avance en X
        p.userData.currentX += speed * p.userData.speedFactor;

        // Comportamiento según el punto de bifurcación (Tee Entrada: x = -10)
        if (p.userData.currentX >= -10.0 && p.userData.currentX <= -9.8) {
            // Decidir ruta de la partícula basada en las válvulas abiertas
            if (simState.vbp && !simState.vsm1) {
                p.userData.path = "bypass"; // Forzado por bloqueo principal
            } else if (simState.vbp && simState.vsm1) {
                // Distribuir probabilísticamente en ambas ramas si ambas están abiertas
                p.userData.path = Math.random() > 0.4 ? "bypass" : "main";
            } else {
                p.userData.path = "main";
            }
        }

        // LÓGICA DE BARRERAS (Válvulas cerradas bloquean físicamente)
        // VSM-1 bloquea a x = -6 si está cerrada y va por línea principal
        if (!simState.vsm1 && p.userData.path === "main" && p.userData.currentX >= -6.0 && p.userData.currentX < -2.0) {
            p.userData.currentX = -6.0;
        }

        // VCP bloquea a x = 0 en línea principal
        if (!simState.vcp && p.userData.path === "main" && p.userData.currentX >= 0.0 && p.userData.currentX < 4.0) {
            p.userData.currentX = 0.0;
        }

        // VSM-2 bloquea a x = 6 en línea principal
        if (!simState.vsm2 && p.userData.path === "main" && p.userData.currentX >= 6.0 && p.userData.currentX < 8.0) {
            p.userData.currentX = 6.0;
        }

        // VBP bloquea el bypass en la cima a x = 0
        if (!simState.vbp && p.userData.path === "bypass" && p.userData.currentX >= 0.0 && p.userData.currentX < 4.0) {
            p.userData.currentX = 0.0;
        }

        // CALCULO DE COORDENADAS 3D SEGÚN LA RUTA
        let targetX = p.userData.currentX;
        let targetY = 0;
        let targetZ = 0;

        if (p.userData.path === "bypass") {
            // Lazo superior (x = -10 a x = 10, y = 3.5)
            if (targetX < -10.0) {
                targetY = 0;
            } else if (targetX >= -10.0 && targetX < -9.5) {
                // Codo de subida (transición vertical rápida)
                const pct = (targetX - (-10.0)) / 0.5;
                targetX = -10.0;
                targetY = pct * 3.5;
            } else if (targetX >= -9.5 && targetX < 9.5) {
                // Tramo recto horizontal superior
                targetX = targetX - 0.5; // Ajuste por la subida
                targetY = 3.5;
            } else if (targetX >= 9.5 && targetX < 10.0) {
                // Codo de bajada
                const pct = (targetX - 9.5) / 0.5;
                targetX = 10.0;
                targetY = 3.5 - (pct * 3.5);
            } else {
                // Retorno a la línea principal después del bypass
                targetX = targetX - 1.0;
                targetY = 0;
            }
        } else {
            // Línea principal
            targetY = 0;
        }

        // Aplicar la posición tridimensional calculada con desfases internos del tubo
        p.position.x = targetX;
        p.position.y = targetY + p.userData.offsetY;
        p.position.z = targetZ + p.userData.offsetZ;

        // Cambiar color de la partícula dinámicamente según la presión del sector
        let pColor = 0x0284c7; // Azul cian fuerte (Regulada/Segura)
        
        if (p.userData.path === "bypass") {
            pColor = 0xf59e0b; // Naranja ámbar en derivación
        } else {
            if (targetX < -10.0) {
                pColor = 0xef4444; // Entrada alta presión (rojo)
            } else if (targetX >= -10.0 && targetX < 0.0) {
                pColor = (simState.pressCenter > 100) ? 0xef4444 : 0x0284c7;
            } else if (targetX >= 0.0) {
                pColor = (simState.pressOutlet > 20) ? 0x0284c7 : 0x94a3b8; // Sin gas = gris pizarra
            }
        }
        
        p.material.color.setHex(pColor);

        // Si se sale del rango de visualización, reiniciar al origen
        if (p.userData.currentX > 16.0) {
            resetParticle(p);
        }
    });
}

// -------------------------------------------------------------
// LÓGICA DE CONTROL FÍSICO (RED SCADA)
// -------------------------------------------------------------

function updatePhysics() {
    // 1. Determinar el flujo activo en base al estado de las llaves
    if (simState.vsm1 && simState.vcp && simState.vsm2) {
        simState.flowActive = "LÍNEA PRINCIPAL";
        simState.flowSpeed = PHYSICS.flowBaseVelocity;
        
        simState.pressInlet = PHYSICS.pressureInletMax;
        simState.pressCenter = PHYSICS.pressureRegulated;
        simState.pressOutlet = PHYSICS.pressureRegulated;
    } 
    else if (simState.vbp && ((simState.vsm1 && !simState.vsm2) || (!simState.vsm1 && !simState.vsm2) || (!simState.vcp))) {
        simState.flowActive = "BYPASS";
        simState.flowSpeed = PHYSICS.flowBaseVelocity * 1.1; // Bypass tiene leve caída de carga
        
        simState.pressInlet = PHYSICS.pressureInletMax;
        // Si el tramo central está aislado por VSM-1 y VSM-2
        if (!simState.vsm1 && !simState.vsm2) {
            simState.pressCenter = PHYSICS.pressureMaintSafe;
        } else {
            simState.pressCenter = PHYSICS.pressureInletMax;
        }
        simState.pressOutlet = PHYSICS.pressureRegulated; // Bypass regula manualmente a 40 PSI
    } 
    else {
        simState.flowActive = "SIN FLUJO";
        simState.flowSpeed = 0;
        
        simState.pressInlet = PHYSICS.pressureInletMax;
        
        if (!simState.vsm1) {
            simState.pressCenter = PHYSICS.pressureMaintSafe;
            simState.pressOutlet = PHYSICS.pressureMaintSafe;
        } else {
            if (!simState.vcp || !simState.vsm2) {
                simState.pressCenter = PHYSICS.pressureInletMax; // Acumulada
            } else {
                simState.pressCenter = PHYSICS.pressureRegulated;
            }
            simState.pressOutlet = PHYSICS.pressureMaintSafe;
        }
    }

    // 2. Actualizar HUD en pantalla
    document.getElementById('hud-press-inlet').innerText = `${simState.pressInlet.toFixed(1)} PSI`;
    document.getElementById('hud-press-center').innerText = `${simState.pressCenter.toFixed(1)} PSI`;
    document.getElementById('hud-press-outlet').innerText = `${simState.pressOutlet.toFixed(1)} PSI`;
    
    document.getElementById('status-press-inlet').innerText = `${simState.pressInlet.toFixed(1)} PSI`;
    document.getElementById('status-press-outlet').innerText = `${simState.pressOutlet.toFixed(1)} PSI`;

    const flowLineBadge = document.getElementById('hud-flow-line');
    flowLineBadge.innerText = simState.flowActive;

    // Reset classes del badge
    flowLineBadge.className = "hud-value mono";
    if (simState.flowActive === "LÍNEA PRINCIPAL") flowLineBadge.classList.add("color-normal");
    else if (simState.flowActive === "BYPASS") flowLineBadge.classList.add("color-warning");
    else flowLineBadge.classList.add("color-danger");

    // Actualizar indicador del encabezado
    const sysBadge = document.getElementById('system-status-badge');
    sysBadge.className = "status-badge";
    
    if (simState.flowActive === "LÍNEA PRINCIPAL") {
        sysBadge.innerText = "OPERACIÓN NORMAL";
        sysBadge.classList.add("status-normal");
    } else if (simState.flowActive === "BYPASS") {
        if (!simState.vsm1 && !simState.vsm2) {
            sysBadge.innerText = "MANTENIMIENTO SEGURO ACTIVO";
            sysBadge.classList.add("status-normal");
        } else {
            sysBadge.innerText = "REGULACIÓN POR BYPASS";
            sysBadge.classList.add("status-warning");
        }
    } else {
        sysBadge.innerText = "FALLA - BLOQUEO TOTAL";
        sysBadge.classList.add("status-danger");
    }

    // 3. Sincronizar geometrías y animaciones de Válvulas y Manómetros en 3D
    updateModelStates3D();
}

// Sincronizar el estado físico con el aspecto y orientación 3D
function updateModelStates3D() {
    const list = {
        vsm1: simState.vsm1,
        vsm2: simState.vsm2,
        vbp: simState.vbp,
        vcp: simState.vcp
    };

    let activeMovingValve = null;
    let activeMovingAction = "";

    for (let key in list) {
        const isOpen = list[key];
        const valInfo = simState.valves3D[key];
        let isMoving = false;

        // A) Rotación de volantes en válvulas manuales (gira 3 vueltas completas al cerrar)
        if (valInfo.wheel) {
            const targetRotZ = isOpen ? 0 : 6 * Math.PI;
            if (Math.abs(valInfo.wheel.rotation.z - targetRotZ) > 0.05) isMoving = true;
            valInfo.wheel.rotation.z = THREE.MathUtils.lerp(valInfo.wheel.rotation.z, targetRotZ, 0.05);
        }

        // B) Altura del vástago de cierre (usando el travelY específico de cada válvula)
        const targetYOffset = isOpen ? 0 : valInfo.travelY;
        if (Math.abs(valInfo.stem.position.y - (valInfo.initialY + targetYOffset)) > 0.005) isMoving = true;
        valInfo.stem.position.y = THREE.MathUtils.lerp(valInfo.stem.position.y, valInfo.initialY + targetYOffset, 0.1);

        // C) Luces LED de estado
        const colorHex = isOpen ? 0x00e676 : 0xff1744; // Verde o Rojo
        valInfo.led.material.color.setHex(colorHex);
        valInfo.ledLight.color.setHex(colorHex);

        if (isMoving && !activeMovingValve) {
            activeMovingValve = valInfo.group;
            const names = { vsm1: "VSM-1", vsm2: "VSM-2", vbp: "BYPASS", vcp: "VCP" };
            activeMovingAction = (isOpen ? "ABRIENDO " : "CERRANDO ") + names[key];
            // ID especial para alturas
            activeMovingValve.userData.id = key; 
        }
    }

    const container = document.getElementById('canvas-container3d');

    // F) Actualizar cartel flotante del operador
    const badge = document.getElementById('operator-badge');
    if (badge && activeMovingValve) {
        const tempV = new THREE.Vector3();
        activeMovingValve.getWorldPosition(tempV);
        tempV.y += (activeMovingValve.userData.id === "vbp" ? 2.5 : 2.8); // Más arriba porque alargamos el vástago
        tempV.project(simState.camera);
        
        if (container) {
            const widthHalf = container.clientWidth / 2;
            const heightHalf = container.clientHeight / 2;
            badge.style.left = `${(tempV.x * widthHalf) + widthHalf}px`;
            badge.style.top = `${-(tempV.y * heightHalf) + heightHalf}px`;
            badge.innerText = `🔧 OPERADOR: ${activeMovingAction}`;
            badge.className = "operator-badge" + (activeMovingAction.includes("ABRIENDO") ? " opening" : "");
            badge.style.display = "block";
        }
    } else if (badge) {
        badge.style.display = "none";
    }

    // G) Actualizar etiquetas estáticas
    if (container) {
        const widthHalf = container.clientWidth / 2;
        const heightHalf = container.clientHeight / 2;
        const staticLabels = {
            vsm1: { id: "label-vsm1", yOff: -1.6 },
            vsm2: { id: "label-vsm2", yOff: -1.6 },
            vcp:  { id: "label-vcp", yOff: -1.6 },
            vbp:  { id: "label-vbp", yOff: 1.6 },
            strainer: { id: "label-strainer", yOff: -1.6 },
            psv: { id: "label-psv", yOff: -1.6 },
            drain: { id: "label-drain", yOff: -1.6 }
        };
        for (let key in staticLabels) {
            const lbl = document.getElementById(staticLabels[key].id);
            const valInfo = simState.valves3D[key];
            if (lbl && valInfo && valInfo.group) {
                const tempV = new THREE.Vector3();
                valInfo.group.getWorldPosition(tempV);
                tempV.y += staticLabels[key].yOff;
                tempV.project(simState.camera);
                lbl.style.left = `${(tempV.x * widthHalf) + widthHalf}px`;
                lbl.style.top = `${-(tempV.y * heightHalf) + heightHalf}px`;
                lbl.style.display = "block";
            }
        }
    }

    // D) Rotación física de agujas en manómetros 3D
    const angleInlet = (simState.pressInlet / PHYSICS.pressureInletMax) * (Math.PI * 1.2) - (Math.PI * 0.6);
    simState.gauges3D.inlet.rotation.z = THREE.MathUtils.lerp(simState.gauges3D.inlet.rotation.z, -angleInlet, 0.1);

    const angleCenter = (simState.pressCenter / PHYSICS.pressureInletMax) * (Math.PI * 1.2) - (Math.PI * 0.6);
    simState.gauges3D.center.rotation.z = THREE.MathUtils.lerp(simState.gauges3D.center.rotation.z, -angleCenter, 0.1);

    const angleOutlet = (simState.pressOutlet / PHYSICS.pressureInletMax) * (Math.PI * 1.2) - (Math.PI * 0.6);
    simState.gauges3D.outlet.rotation.z = THREE.MathUtils.lerp(simState.gauges3D.outlet.rotation.z, -angleOutlet, 0.1);

    // E) Opacidad de la zona segura alrededor de la VCP
    let isMaintActive = (!simState.vsm1 && !simState.vsm2 && simState.vbp);
    
    // El anillo solo debe iniciar cuando las válvulas mecánicas hayan terminado de cerrarse físicamente
    if (isMaintActive) {
        const vsm1Target = simState.valves3D.vsm1.initialY + simState.valves3D.vsm1.travelY;
        const vsm2Target = simState.valves3D.vsm2.initialY + simState.valves3D.vsm2.travelY;
        const vsm1Ready = Math.abs(simState.valves3D.vsm1.stem.position.y - vsm1Target) < 0.05;
        const vsm2Ready = Math.abs(simState.valves3D.vsm2.stem.position.y - vsm2Target) < 0.05;
        if (!vsm1Ready || !vsm2Ready) {
            isMaintActive = false; // Aún se están cerrando
        }
    }

    const targetOpacity = isMaintActive ? 0.35 : 0.0;
    simState.ambientSafeZone.material.opacity = THREE.MathUtils.lerp(simState.ambientSafeZone.material.opacity, targetOpacity, 0.05);
}

// -------------------------------------------------------------
// EVENTOS Y ENLACES CON LA INTERFAZ DE USUARIO (GUI)
// -------------------------------------------------------------

function setupEventListeners() {
    // 1. Selector de modo
    document.getElementById('mode-narrated').addEventListener('click', () => {
        setMode("narrated");
    });
    document.getElementById('mode-interactive').addEventListener('click', () => {
        setMode("interactive");
    });

    // 2. Botón Reproducir / Pausar
    document.getElementById('btn-play').addEventListener('click', togglePlay);

    // 3. Botón Reiniciar
    document.getElementById('btn-restart').addEventListener('click', restartNarrative);

    // 4. Botón Silenciar voz
    document.getElementById('btn-mute').addEventListener('click', toggleMute);

    // 5. Clic en las fases de la lista
    document.querySelectorAll('.phases-list .phase-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (simState.mode === "narrated") {
                const targetStep = parseInt(item.getAttribute('data-step'));
                jumpToStep(targetStep);
            }
        });
    });

    // 6. Barra de reproducción (timeline)
    document.getElementById('timeline-track').addEventListener('click', (e) => {
        if (simState.mode === "narrated") {
            const track = e.currentTarget;
            const rect = track.getBoundingClientRect();
            const clickPercent = (e.clientX - rect.left) / rect.width;
            
            // Determinar a qué etapa corresponde la posición del clic
            const totalSteps = narrativeSteps.length;
            const targetStep = Math.min(Math.floor(clickPercent * totalSteps), totalSteps - 1);
            jumpToStep(targetStep);
        }
    });

    // 7. Raycasting: Detección de clics en las válvulas 3D (para modo interactivo)
    simState.renderer.domElement.addEventListener('pointerdown', onDocumentPointerDown, false);
}

function setMode(newMode) {
    simState.mode = newMode;
    
    const btnNarrated = document.getElementById('mode-narrated');
    const btnInteractive = document.getElementById('mode-interactive');
    const descText = document.getElementById('mode-desc');
    const playBtn = document.getElementById('btn-play');

    if (newMode === "narrated") {
        btnNarrated.classList.add('active');
        btnInteractive.classList.remove('active');
        descText.innerText = "La cámara y la explicación avanzan solas de forma cinemática.";
        playBtn.style.opacity = "1";
        playBtn.style.pointerEvents = "auto";
        simState.controls.enabled = false; // Bloquear controles para automatizar cámara
    } else {
        btnNarrated.classList.remove('active');
        btnInteractive.classList.add('active');
        descText.innerText = "Modo de simulación libre. Haz clic en los volantes de las válvulas para abrirlas/cerrarlas.";
        
        // Pausar y desactivar voz
        pauseNarrative();
        simState.synth.cancel();
        
        playBtn.style.opacity = "0.4";
        playBtn.style.pointerEvents = "none";
        
        simState.controls.enabled = true; // Habilitar rotación manual 3D
        
        // Colocar cámara en ángulo general cómodo
        simState.camTargetPos.set(0, 5, 16);
        simState.camTargetLookAt.set(0, 0.5, 0);

        document.getElementById('subtitles-box').innerText = "Modo Interactivo Libre. Manipula las válvulas en 3D para evaluar la presión en el tablero HUD.";
        updatePhysics();
    }
}

// -------------------------------------------------------------
// CONTROLADOR DE AUDIO Y NARRACIÓN DE VOZ (WEB SPEECH API)
// -------------------------------------------------------------

function playVoice(text) {
    if (simState.isMuted) return;

    simState.synth.cancel(); // Cancelar voces en curso

    simState.currentUtterance = new SpeechSynthesisUtterance(text);
    simState.currentUtterance.lang = 'es-ES'; // Forzar voz en español
    simState.currentUtterance.rate = 1.05;    // Velocidad de locución natural

    // Buscar una voz nativa en español
    const voices = simState.synth.getVoices();
    const esVoice = voices.find(v => v.lang.startsWith('es'));
    if (esVoice) {
        simState.currentUtterance.voice = esVoice;
    }

    simState.synth.speak(simState.currentUtterance);
}

function toggleMute() {
    simState.isMuted = !simState.isMuted;
    const btn = document.getElementById('btn-mute');
    
    if (simState.isMuted) {
        btn.querySelector('.icon-volume').classList.add('hidden');
        btn.querySelector('.icon-mute').classList.remove('hidden');
        simState.synth.cancel();
    } else {
        btn.querySelector('.icon-volume').classList.remove('hidden');
        btn.querySelector('.icon-mute').classList.add('hidden');
        if (simState.isPlaying) {
            playVoice(narrativeSteps[simState.currentStep].text);
        }
    }
}

// -------------------------------------------------------------
// REPRODUCTOR DE VIDEO NARRATIVO / CINEMÁTICA
// -------------------------------------------------------------

function togglePlay() {
    if (simState.isPlaying) {
        pauseNarrative();
    } else {
        startNarrative();
    }
}

function startNarrative() {
    simState.isPlaying = true;
    
    // Cambiar icono a pause
    document.getElementById('btn-play').querySelector('.icon-play').classList.add('hidden');
    document.getElementById('btn-play').querySelector('.icon-pause').classList.remove('hidden');
    document.getElementById('play-text').innerText = "Pausar Narración";

    // Cargar parámetros de la etapa actual
    loadStep(simState.currentStep);
}

function pauseNarrative() {
    simState.isPlaying = false;
    
    // Cambiar icono a play
    document.getElementById('btn-play').querySelector('.icon-play').classList.remove('hidden');
    document.getElementById('btn-play').querySelector('.icon-pause').classList.add('hidden');
    document.getElementById('play-text').innerText = "Reanudar Narración";

    simState.synth.pause();
}

function restartNarrative() {
    simState.currentStep = 0;
    simState.stepProgress = 0;
    simState.synth.cancel();
    loadStep(0);
    if (!simState.isPlaying) {
        startNarrative();
    }
}

function jumpToStep(stepIndex) {
    simState.currentStep = stepIndex;
    simState.stepProgress = 0;
    simState.synth.cancel();
    loadStep(stepIndex);
    if (simState.isPlaying) {
        playVoice(narrativeSteps[stepIndex].text);
    }
}

// Cargar la información e interpolar cámara para un paso específico del video
function loadStep(index) {
    const step = narrativeSteps[index];

    // 1. Forzar los estados lógicos de las válvulas según la etapa para ilustrar el escenario
    simState.vsm1 = step.vsm1;
    simState.vcp = step.vcp;
    simState.vsm2 = step.vsm2;
    simState.vbp = step.vbp;

    updatePhysics();

    // 2. Colocar texto en la caja de subtítulos
    document.getElementById('subtitles-box').innerText = step.text;

    // 3. Resaltar la fase en la lista lateral
    document.querySelectorAll('.phases-list .phase-item').forEach(item => item.classList.remove('active'));
    document.getElementById(`phase-${index}`).classList.add('active');

    // 4. Cargar ficha técnica
    document.getElementById('tech-title').innerText = step.techTitle;
    document.getElementById('tech-func').innerText = step.techFunc;
    document.getElementById('tech-design').innerText = step.techDesign;
    document.getElementById('tech-physics').innerText = step.techPhysics;

    const techStatus = document.getElementById('tech-status');
    if (index === 1) {
        techStatus.className = "val-status open";
        techStatus.innerText = "Línea Abierta";
    } else if (index === 2) {
        techStatus.className = "val-status closed";
        techStatus.innerText = "Falla de Bloqueo";
    } else if (index >= 3) {
        techStatus.className = "val-status open";
        techStatus.innerText = "Derivación Activa";
    } else {
        techStatus.className = "val-status open";
        techStatus.innerText = "Inicializado";
    }

    // 5. Fijar destinos de interpolación para la cámara
    simState.camTargetPos.set(step.camPos.x, step.camPos.y, step.camPos.z);
    simState.camTargetLookAt.set(step.camLook.x, step.camLook.y, step.camLook.z);

    // Cortar cámara instantáneamente al cambiar de etapa (salto directo cinematográfico)
    simState.camera.position.copy(simState.camTargetPos);
    simState.camCurrentLookAt.copy(simState.camTargetLookAt);
    simState.controls.target.copy(simState.camTargetLookAt);
    simState.controls.update();

    // 6. Activar la voz sintetizada
    if (simState.isPlaying) {
        playVoice(step.text);
    }
}

// -------------------------------------------------------------
// INTERACCIÓN FÍSICA DIRECTA EN 3D (RAYCASTING)
// -------------------------------------------------------------

function onDocumentPointerDown(event) {
    // Solo permitir manipulación manual directa si está en Modo Control Libre 3D
    if (simState.mode !== "interactive") return;

    // Descartar clics fuera del visor
    const rect = simState.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, simState.camera);

    // Obtener todas las válvulas que forman parte de los grupos interactivos
    const interactTargets = [];
    for (let key in simState.valves3D) {
        interactTargets.push(simState.valves3D[key].group);
    }

    // Evaluar intersección recursiva (por si el clic fue en un hijo del grupo como el volante)
    const intersects = raycaster.intersectObjects(interactTargets, true);

    if (intersects.length > 0) {
        // Encontrar el ancestro de primer nivel que tenga la información en userData
        let clickedObj = intersects[0].object;
        while (clickedObj.parent && !clickedObj.userData.id) {
            clickedObj = clickedObj.parent;
        }

        const valveId = clickedObj.userData.id;
        if (valveId) {
            // Alternar estado lógico
            simState[valveId] = !simState[valveId];
            
            // Reproducir un sonido de clic o pulso táctil
            triggerHapticClick();
            
            // Recalcular la red SCADA
            updatePhysics();
            
            // Actualizar la descripción técnica con el objeto clickeado
            updateInteractiveTechSheet(valveId);
        }
    }
}

function triggerHapticClick() {
    if (window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate(20);
    }
}

// Actualizar la ficha lateral basándose en el componente que el usuario manipuló manualmente
function updateInteractiveTechSheet(valveId) {
    const data = {
        vsm1: {
            title: "Válvula de Seguridad Mecánica 1 (VSM-1)",
            func: "Aislamiento de entrada (alta presión)",
            design: "Válvula de compuerta tipo cuña manual",
            physics: "Apertura completa sin restricción de flujo"
        },
        vsm2: {
            title: "Válvula de Seguridad Mecánica 2 (VSM-2)",
            func: "Aislamiento de salida (baja presión)",
            design: "Válvula de compuerta manual de alta sellabilidad",
            physics: "Asegura estanqueidad completa en el tramo central"
        },
        vbp: {
            title: "Válvula de Bypass (VBP)",
            func: "Línea de desviación auxiliar",
            design: "Válvula globo con volante de control manual",
            physics: "Estrangulación variable para calibrar presión manual"
        },
        vcp: {
            title: "Válvula de Control de Presión (VCP)",
            func: "Regulación automatizada de la red",
            design: "Actuador neumático auto-regulado por diafragma",
            physics: "Control de flujo proporcional continuo"
        }
    };

    const info = data[valveId];
    if (info) {
        document.getElementById('tech-title').innerText = info.title;
        document.getElementById('tech-func').innerText = info.func;
        document.getElementById('tech-design').innerText = info.design;
        document.getElementById('tech-physics').innerText = info.physics;

        const techStatus = document.getElementById('tech-status');
        const isOpen = simState[valveId];
        techStatus.className = isOpen ? "val-status open" : "val-status closed";
        techStatus.innerText = isOpen ? "Abierta (Flujo habilitado)" : "Cerrada (Bloqueo activo)";
    }
}

// Ajuste responsivo de la escena WebGL
function onWindowResize() {
    const container = document.getElementById('canvas-container3d');
    const width = container.clientWidth;
    const height = container.clientHeight;

    simState.camera.aspect = width / height;
    simState.camera.updateProjectionMatrix();
    simState.renderer.setSize(width, height);
}

// -------------------------------------------------------------
// BUCLE DE ANIMACIÓN Y RENDERIZADO PRINCIPAL (60 FPS)
// -------------------------------------------------------------

let lastTime = 0;

function animate(timestamp) {
    requestAnimationFrame(animate);

    if (lastTime === 0) lastTime = timestamp;
    const delta = (timestamp - lastTime) / 1000.0;
    lastTime = timestamp;

    // 1. Actualizar el motor físico de partículas en 3D
    updateParticlesPhysics(delta);

    // 2. Gestionar la línea de tiempo automática del video narrado
    if (simState.mode === "narrated" && simState.isPlaying) {
        const step = narrativeSteps[simState.currentStep];
        
        simState.stepProgress += delta * 1000; // acumular milisegundos

        // Actualizar barra de progreso del timeline
        const totalDuration = narrativeSteps.reduce((acc, s) => acc + s.duration, 0);
        let accumulatedTime = 0;
        for (let i = 0; i < simState.currentStep; i++) {
            accumulatedTime += narrativeSteps[i].duration;
        }
        const currentTime = accumulatedTime + Math.min(simState.stepProgress, step.duration);
        const percent = (currentTime / totalDuration) * 100;
        document.getElementById('timeline-fill').style.width = `${percent}%`;

        // Actualizar temporizadores visuales
        document.getElementById('time-current').innerText = formatTime(currentTime / 1000);
        document.getElementById('time-total').innerText = formatTime(totalDuration / 1000);

        // Si se cumplió el tiempo de esta etapa, avanzar a la siguiente
        if (simState.stepProgress >= step.duration) {
            // Si la voz narradora web sigue hablando, retenemos el avance temporalmente
            if (!simState.isMuted && simState.synth && simState.synth.speaking) {
                simState.stepProgress = step.duration - 100;
            } else {
                simState.stepProgress = 0;
                if (simState.currentStep < narrativeSteps.length - 1) {
                    simState.currentStep++;
                    loadStep(simState.currentStep);
                } else {
                    // Fin del video completo
                    pauseNarrative();
                    simState.currentStep = 0;
                    document.getElementById('timeline-fill').style.width = "100%";
                }
            }
        }
    }

    // 3. Suavizar (lerp) los movimientos cinemáticos de la cámara
    // Interpolación de la posición
    simState.camera.position.lerp(simState.camTargetPos, 0.04);
    
    // Interpolación del punto de mira (lookAt)
    simState.camCurrentLookAt.lerp(simState.camTargetLookAt, 0.04);
    simState.controls.target.copy(simState.camCurrentLookAt);

    // Actualizar animaciones físicas 3D de válvulas y manómetros en tiempo real
    updateModelStates3D();

    // Actualizar controles de órbita y renderizar cuadro 3D
    simState.controls.update();
    simState.renderer.render(simState.scene, simState.camera);
}

// Formatear segundos a minutos:segundos (e.g. "02:15")
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Forzar carga de voces por si acaso al inicio
if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {
        // Precargar voces
    };
}
