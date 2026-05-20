# -*- coding: utf-8 -*-
"""
==========================================================================
GENERADOR DE VIDEO 3D: SIMULACIÓN DE ARREGLO DE VÁLVULAS DE GAS (.MP4)
Módulo educativo e industrial. Renderiza cuadro por cuadro a 30 FPS con audio de voz.
==========================================================================
"""

import os
import sys
import math
import random
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from gtts import gTTS
from moviepy import AudioFileClip, VideoFileClip, concatenate_videoclips

# Dimensiones del video (720p HD)
WIDTH = 1280
HEIGHT = 720
FPS = 30

# Colores (RGB) - Paleta SCADA Claro Pizarra
COLOR_BG = (47, 53, 66)            # Fondo gris pizarra claro
COLOR_PIPE_DARK = (74, 82, 90)      # Sombra de tubería
COLOR_PIPE_MID = (189, 195, 199)    # Acero gris claro
COLOR_PIPE_LIGHT = (255, 255, 255)  # Brillo de acero
COLOR_TEXT_MAIN = (255, 255, 255)   # Blanco brillante
COLOR_TEXT_MUTED = (164, 176, 190)  # Gris claro apagado
COLOR_PRIMARY = (0, 229, 255)       # Azul regulador (Cian muy claro)
COLOR_SUCCESS = (46, 213, 115)      # Verde brillante
COLOR_WARNING = (255, 165, 2)       # Naranja bypass
COLOR_DANGER = (255, 71, 87)        # Rojo brillante

# Rutas de salida del video
OUTPUT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'simulacion_valvulas_gas.mp4')
TEMP_VIDEO_RAW = "temp_video_raw.mp4"

# Inicialización de fuentes en PIL (arial es estándar en Windows)
try:
    font_title = ImageFont.truetype("arial.ttf", 26)
    font_subtitle = ImageFont.truetype("arial.ttf", 20)
    font_label = ImageFont.truetype("arial.ttf", 16)
    font_sublabel = ImageFont.truetype("arial.ttf", 12)
    font_gauge = ImageFont.truetype("arial.ttf", 15)
    font_mono = ImageFont.truetype("consola.ttf", 14)
except IOError:
    font_title = font_subtitle = font_label = font_sublabel = font_gauge = font_mono = ImageFont.load_default()

# === PASOS Y NARRATIVA DEL VIDEO (IGUAL A APP.JS) ===
narrative_steps = [
    {
        "title": "1. Introducción al Arreglo de Válvulas",
        "text": "Bienvenido al simulador interactivo 3D. Este arreglo de válvulas es fundamental para regular la presión de una línea de distribución de gas. Está compuesto por una válvula de control de presión central, dos válvulas mecánicas de seguridad en los extremos para aislamiento, y un anillo superior que actúa como línea de bypass para situaciones de mantenimiento o emergencia.",
        "vsm1": True, "vcp": True, "vsm2": True, "vbp": False,
        "status": "NORMAL - APAGADO INICIAL",
        "led_color": COLOR_SUCCESS,
        "inlet": 150.0, "center": 40.0, "outlet": 40.0,
        "flow": "LÍNEA PRINCIPAL"
    },
    {
        "title": "2. Operación Normal del Sistema",
        "text": "En condiciones normales de operación, el gas entra a alta presión por la izquierda a ciento cincuenta PSI. El gas fluye pasando por el Filtro 'Y', el cual atrapa partículas y óxido de la tubería para proteger a la válvula central. Al llegar a la Válvula de Control de Presión, esta estrangula el flujo reduciendo y estabilizando la presión a cuarenta PSI. El gas sale finalmente a través de la VSM-2 hacia la red de consumo doméstico.",
        "vsm1": True, "vcp": True, "vsm2": True, "vbp": False,
        "status": "OPERACIÓN NORMAL - SUMINISTRO ESTABLE",
        "led_color": COLOR_SUCCESS,
        "inlet": 150.0, "center": 40.0, "outlet": 40.0,
        "flow": "LÍNEA PRINCIPAL"
    },
    {
        "title": "3. Falla Crítica en Línea Principal",
        "text": "Supongamos una falla mecánica: la VCP pierde control o se bloquea. La presión aguas abajo podría subir peligrosamente. Si la presión continuara subiendo hacia límites letales, la Válvula de Alivio (PSV) a la derecha se dispararía automáticamente para ventear el gas a la atmósfera. Por seguridad, nuestro sistema se bloquea: el flujo se interrumpe y la presión aguas abajo cae a cero PSI, mientras que la presión central se eleva a ciento cincuenta PSI.",
        "vsm1": True, "vcp": False, "vsm2": True, "vbp": False,
        "status": "¡FALLA DE VÁLVULA! - CORTE DE SUMINISTRO",
        "led_color": COLOR_DANGER,
        "inlet": 150.0, "center": 150.0, "outlet": 0.0,
        "flow": "SIN FLUJO"
    },
    {
        "title": "4. Cierre de VSM-1 y Apertura de Bypass",
        "text": "Ante la falla, el primer paso del operador es cerrar mecánicamente la VSM-1 para sellar la entrada de alta presión a la válvula de control y desairar esa tubería. Simultáneamente, va abriendo poco a poco la válvula de Bypass manual en el anillo superior. Esto permite redirigir el flujo hacia los consumidores de manera segura y regulada, recuperando la presión de salida a cuarenta PSI.",
        "vsm1": False, "vcp": False, "vsm2": True, "vbp": True,
        "status": "EMERGENCIA - BYPASS ACTIVO, VSM-1 CERRADA",
        "led_color": COLOR_WARNING,
        "inlet": 150.0, "center": 0.0, "outlet": 40.0,
        "flow": "BYPASS"
    },
    {
        "title": "5. Cierre de VSM-2 y Aislamiento Total",
        "text": "Con el flujo por el bypass estabilizado y los consumidores abastecidos, el operador procede a terminar de cerrar la VSM-2. Esto aísla completamente por ambos extremos la válvula de control dañada. La cámara central queda totalmente despresurizada y encapsulada sin interrumpir el flujo principal de la planta.",
        "vsm1": False, "vcp": False, "vsm2": False, "vbp": True,
        "status": "MANTENIMIENTO - AISLAMIENTO TOTAL",
        "led_color": COLOR_WARNING,
        "inlet": 150.0, "center": 0.0, "outlet": 40.0,
        "flow": "BYPASS"
    },
    {
        "title": "6. Mantenimiento Seguro y Purga",
        "text": "Finalmente, se termina de cerrar la VSM-2. La zona central de la válvula de control queda totalmente aislada de la presión con su respectivo bloqueo LOTO. Antes de intervenir, se abre la válvula de Drenaje/Purga inferior (debajo de la VCP) para vaciar a cero el gas atrapado en esa sección. Ahora los técnicos pueden desarmar la válvula de forma 100% segura, mientras la ciudad sigue recibiendo gas por el bypass.",
        "vsm1": False, "vcp": False, "vsm2": False, "vbp": True,
        "status": "MANTENIMIENTO SEGURO Y OPERACIÓN CONTINUA",
        "led_color": COLOR_SUCCESS,
        "inlet": 150.0, "center": 0.0, "outlet": 40.0,
        "flow": "BYPASS"
    }
]

# === CONFIGURACIÓN DE CÁMARA 3D (IGUAL A APP.JS) ===
camera_targets = [
    {"pos": (-12.0, 5.0, 15.0), "look": (0.0, 0.5, 0.0)},
    {"pos": (0.0, 2.0, 9.0),    "look": (0.0, 0.0, 0.0)},
    {"pos": (4.0, 1.5, 6.0),    "look": (6.0, 0.0, 0.0)},
    {"pos": (-6.0, 3.0, 10.0),  "look": (-6.0, 0.0, 0.0)},
    {"pos": (6.0, 2.0, 12.0),   "look": (6.0, 0.0, 0.0)},
    {"pos": (0.0, 1.2, 6.0),    "look": (0.0, 0.0, 0.0)},
]
initial_camera = {"pos": (-15.0, 6.0, 20.0), "look": (0.0, 0.5, 0.0)}

# === MOTOR DE PROYECCIÓN PERSPECTIVA 3D ===
def project_point(pt, cam_pos, cam_look):
    # Traslación de cámara
    tx = pt[0] - cam_pos[0]
    ty = pt[1] - cam_pos[1]
    tz = pt[2] - cam_pos[2]
    
    # Calcular vectores de vista de cámara (look-at matrix)
    # 1. Forward (Z)
    fx = cam_look[0] - cam_pos[0]
    fy = cam_look[1] - cam_pos[1]
    fz = cam_look[2] - cam_pos[2]
    fl = math.sqrt(fx*fx + fy*fy + fz*fz)
    if fl < 1e-5:
        fx, fy, fz = 0.0, 0.0, 1.0
    else:
        fx /= fl
        fy /= fl
        fz /= fl
        
    # 2. Right (X) = Forward x UpReference(0, 1, 0)
    rx = fy * 0.0 - fz * 1.0
    ry = fz * 0.0 - fx * 0.0
    rz = fx * 1.0 - fy * 0.0
    rl = math.sqrt(rx*rx + ry*ry + rz*rz)
    if rl < 1e-5:
        rx, ry, rz = 1.0, 0.0, 0.0
    else:
        rx /= rl
        ry /= rl
        rz /= rl
        
    # 3. Up (Y) = Right x Forward
    ux = ry * fz - rz * fy
    uy = rz * fx - rx * fz
    uz = rx * fy - ry * fx
    ul = math.sqrt(ux*ux + uy*uy + uz*uz)
    if ul < 1e-5:
        ux, uy, uz = 0.0, 1.0, 0.0
    else:
        ux /= ul
        uy /= ul
        uz /= ul
        
    # Multiplicación de la matriz de vista (Rotación a espacio cámara)
    cx = tx * rx + ty * ry + tz * rz
    cy = tx * ux + ty * uy + tz * uz
    cz = tx * fx + ty * fy + tz * fz
    
    # Si está detrás del plano de la cámara, ignorar
    if cz < 0.1:
        return None
        
    # Fórmulas de perspectiva
    d = 10.0      # Distancia focal ficticia
    scale = 55.0  # Escala física a píxeles
    
    sx = WIDTH / 2.0 + (cx * d / cz) * scale
    sy = HEIGHT / 2.0 - (cy * d / cz) * scale # El eje Y va hacia abajo en imágenes
    
    return (sx, sy, cz)

# === SISTEMA DE PARTÍCULAS DE GAS EN 3D ===
class GasParticle3D:
    def __init__(self):
        self.reset()
        # Repartir aleatoriamente a lo largo de la tubería al inicio
        self.x = -16.0 + random.random() * 32.0
        
    def reset(self):
        self.x = -16.0
        self.path = "main" # "main" o "bypass"
        self.offset_y = (random.random() - 0.5) * 0.25
        self.offset_z = (random.random() - 0.5) * 0.25
        self.speed = 0.12 + random.random() * 0.08
        
    def update(self, valves, flow_active):
        if flow_active == "SIN FLUJO":
            # Leve oscilación browniana si está bloqueado
            self.x += (random.random() - 0.5) * 0.01
            return
            
        # Avance físico
        self.x += self.speed
        
        # Bifurcación
        if self.x >= -10.0 and self.x <= -9.8:
            if valves["vbp"] and not valves["vsm1"]:
                self.path = "bypass"
            elif valves["vbp"] and valves["vsm1"]:
                self.path = "bypass" if random.random() > 0.4 else "main"
            else:
                self.path = "main"
                
        # Bloqueos por válvulas
        if not valves["vsm1"] and self.path == "main" and self.x >= -6.0 and self.x < -2.0:
            self.x = -6.0
        if not valves["vcp"] and self.path == "main" and self.x >= 0.0 and self.x < 4.0:
            self.x = 0.0
        if not valves["vsm2"] and self.path == "main" and self.x >= 6.0 and self.x < 8.0:
            self.x = 6.0
        if not valves["vbp"] and self.path == "bypass" and self.x >= 0.0 and self.x < 4.0:
            self.x = 0.0
            
        # Si sale del tubo, reiniciar
        if self.x > 16.0:
            self.reset()
            
    def get_coords3d(self):
        # Mapear trayectoria en 3D
        y = 0.0
        z = 0.0
        x = self.x
        
        if self.path == "bypass":
            if x < -10.0:
                y = 0.0
            elif x >= -10.0 and x < -9.5:
                # Subida
                pct = (x - (-10.0)) / 0.5
                x = -10.0
                y = pct * 3.5
            elif x >= -9.5 and x < 9.5:
                # Horizontal
                x = x - 0.5
                y = 3.5
            elif x >= 9.5 and x < 10.0:
                # Bajada
                pct = (x - 9.5) / 0.5
                x = 10.0
                y = 3.5 - (pct * 3.5)
            else:
                # Regreso a principal
                x = x - 1.0
                y = 0.0
                
        return (x, y + self.offset_y, z + self.offset_z)

# Inicializar pool de 200 partículas
particles = [GasParticle3D() for _ in range(200)]

# === FUNCIONES DE RENDERIZADO DE ELEMENTOS 3D ===

def draw_3d_grid_floor(draw, cam_pos, cam_look):
    """ Dibuja un plano de suelo cuadriculado proyectado en perspectiva """
    grid_y = -1.5
    # Líneas paralelas al eje Z
    for x in range(-20, 21, 2):
        pt1 = (float(x), grid_y, -20.0)
        pt2 = (float(x), grid_y, 20.0)
        p1 = project_point(pt1, cam_pos, cam_look)
        p2 = project_point(pt2, cam_pos, cam_look)
        if p1 and p2:
            draw.line([p1[0], p1[1], p2[0], p2[1]], fill=(116, 125, 140), width=1)
            
    # Líneas paralelas al eje X
    for z in range(-20, 21, 2):
        pt1 = (-20.0, grid_y, float(z))
        pt2 = 20.0, grid_y, float(z)
        p1 = project_point(pt1, cam_pos, cam_look)
        p2 = project_point(pt2, cam_pos, cam_look)
        if p1 and p2:
            draw.line([p1[0], p1[1], p2[0], p2[1]], fill=(116, 125, 140), width=1)

def draw_3d_pipe_segment(draw, pt1, pt2, cam_pos, cam_look):
    """ Dibuja un segmento de tubería cilíndrico sombreado en perspectiva """
    p1 = project_point(pt1, cam_pos, cam_look)
    p2 = project_point(pt2, cam_pos, cam_look)
    
    if p1 and p2:
        # Calcular diámetro proporcional a la cercanía de cámara
        cz_avg = (p1[2] + p2[2]) / 2.0
        dia = max(2.0, (0.7 * 10.0 / cz_avg) * 55.0)
        
        # Dibujar líneas superpuestas para dar volumen 3D cilíndrico metálico
        draw.line([p1[0], p1[1], p2[0], p2[1]], fill=COLOR_PIPE_DARK, width=int(dia))
        draw.line([p1[0], p1[1], p2[0], p2[1]], fill=COLOR_PIPE_MID, width=int(dia * 0.75))
        draw.line([p1[0], p1[1], p2[0], p2[1]], fill=COLOR_PIPE_LIGHT, width=int(dia * 0.25))

def draw_3d_pipeline(draw, cam_pos, cam_look):
    # A) Línea Principal (Y=0, Z=0)
    draw_3d_pipe_segment(draw, (-16.0, 0, 0), (-10.0, 0, 0), cam_pos, cam_look)
    draw_3d_pipe_segment(draw, (-10.0, 0, 0), (-6.0, 0, 0), cam_pos, cam_look)
    draw_3d_pipe_segment(draw, (-6.0, 0, 0), (6.0, 0, 0), cam_pos, cam_look)
    draw_3d_pipe_segment(draw, (6.0, 0, 0), (10.0, 0, 0), cam_pos, cam_look)
    draw_3d_pipe_segment(draw, (10.0, 0, 0), (16.0, 0, 0), cam_pos, cam_look)
    
    # B) Bypass Superior
    draw_3d_pipe_segment(draw, (-10.0, 0, 0), (-10.0, 3.5, 0), cam_pos, cam_look)   # Subida
    draw_3d_pipe_segment(draw, (-10.0, 3.5, 0), (10.0, 3.5, 0), cam_pos, cam_look)   # Tramo horizontal
    draw_3d_pipe_segment(draw, (10.0, 3.5, 0), (10.0, 0, 0), cam_pos, cam_look)     # Bajada

    # C) Soportes al suelo
    pillar_x = [-14, -8, -4, 4, 8, 14]
    for px in pillar_x:
        # Dibujar pilar amarillo manualmente para que resalte
        p_top = project_point((float(px), 0.0, 0.0), cam_pos, cam_look)
        p_bot = project_point((float(px), -1.5, 0.0), cam_pos, cam_look)
        if p_top and p_bot:
            draw.line([p_top[0], p_top[1], p_bot[0], p_bot[1]], fill=COLOR_WARNING, width=6)
            
    # D) Filtro Y (Y-Strainer) en x = -3
    p_strainer = project_point((-3.0, -0.4, 0.0), cam_pos, cam_look)
    p_pipe = project_point((-3.0, 0.0, 0.0), cam_pos, cam_look)
    if p_strainer and p_pipe:
        draw.line([p_pipe[0], p_pipe[1], p_strainer[0], p_strainer[1]], fill=COLOR_PIPE_DARK, width=12)
        draw.ellipse([p_strainer[0]-8, p_strainer[1]-8, p_strainer[0]+8, p_strainer[1]+8], fill=COLOR_TEXT_MAIN)
        
    # E) Válvula de Alivio (PSV) en x = 3
    p_psv_base = project_point((3.0, 0.3, 0.0), cam_pos, cam_look)
    p_psv_top = project_point((3.0, 1.4, 0.0), cam_pos, cam_look)
    p_psv_vent = project_point((3.0, 2.75, 0.0), cam_pos, cam_look)
    p_psv_vent_out = project_point((3.5, 2.75, 0.0), cam_pos, cam_look)
    p_pipe_psv = project_point((3.0, 0.0, 0.0), cam_pos, cam_look)
    if p_psv_base and p_psv_top and p_psv_vent and p_pipe_psv and p_psv_vent_out:
        draw.line([p_pipe_psv[0], p_pipe_psv[1], p_psv_base[0], p_psv_base[1]], fill=COLOR_PIPE_DARK, width=8)
        draw.line([p_psv_base[0], p_psv_base[1], p_psv_top[0], p_psv_top[1]], fill=COLOR_DANGER, width=14)
        draw.line([p_psv_top[0], p_psv_top[1], p_psv_vent[0], p_psv_vent[1]], fill=COLOR_PIPE_LIGHT, width=6)
        draw.line([p_psv_vent[0], p_psv_vent[1], p_psv_vent_out[0], p_psv_vent_out[1]], fill=COLOR_PIPE_LIGHT, width=6)

def draw_3d_circle(draw, center, radius, plane, color, width, cam_pos, cam_look, fill=None):
    """ Dibuja un círculo orientado en 3D (X-Y o X-Z) en perspectiva """
    points = []
    num_pts = 16
    for i in range(num_pts + 1):
        angle = (i * 2 * math.pi) / num_pts
        if plane == 'XZ':
            pt = (center[0] + radius * math.cos(angle), center[1], center[2] + radius * math.sin(angle))
        else: # XY
            pt = (center[0] + radius * math.cos(angle), center[1] + radius * math.sin(angle), center[2])
            
        p_proj = project_point(pt, cam_pos, cam_look)
        if p_proj:
            points.append((p_proj[0], p_proj[1]))
            
    if len(points) > 1:
        if fill:
            draw.polygon(points, fill=fill)
        draw.line(points, fill=color, width=width)

def draw_3d_valve(draw, center, label, open_ratio, is_control, is_bypass, rot_angle, cam_pos, cam_look, op_action=None):
    """ Dibuja el ensamble 3D de una válvula (cuerpo, vástago, volante, LED) con apertura analógica y radios en los volantes """
    # 1. Cuerpo de la válvula (Cilindro o caja pequeña)
    p_body = project_point(center, cam_pos, cam_look)
    if not p_body:
        return
        
    cz = p_body[2]
    scale_factor = 10.0 / cz * 55.0
    
    # Determinar color del cuerpo (mezcla según open_ratio de cerrado a abierto)
    if is_control:
        target_color = COLOR_PRIMARY
    elif is_bypass:
        target_color = COLOR_WARNING
    else:
        target_color = COLOR_PIPE_MID
        
    r = int(COLOR_DANGER[0] + (target_color[0] - COLOR_DANGER[0]) * open_ratio)
    g = int(COLOR_DANGER[1] + (target_color[1] - COLOR_DANGER[1]) * open_ratio)
    b = int(COLOR_DANGER[2] + (target_color[2] - COLOR_DANGER[2]) * open_ratio)
    body_color = (r, g, b)
        
    # Dibujar cuerpo base (caja 3D o esfera en pantalla) - MODO TRANSPARENTE/WIREFRAME
    body_rad = int(0.6 * scale_factor)
    draw.ellipse([p_body[0] - body_rad, p_body[1] - body_rad, p_body[0] + body_rad, p_body[1] + body_rad], outline=body_color, width=3)
    
    # Dibujar válvula de purga/drenaje (solo en VCP)
    if is_control:
        drain_center = (center[0], center[1] - 0.9, center[2])
        drain_proj = project_point(drain_center, cam_pos, cam_look)
        if drain_proj:
            # Tubo de drenaje
            draw.line([p_body[0], p_body[1], drain_proj[0], drain_proj[1]], fill=COLOR_PIPE_DARK, width=max(2, int(4 * scale_factor / 20)))
            # Cuerpo de la válvula de drenaje
            drain_rad = int(0.2 * scale_factor)
            draw.rectangle([drain_proj[0]-drain_rad, drain_proj[1]-drain_rad, drain_proj[0]+drain_rad, drain_proj[1]+drain_rad], fill=COLOR_TEXT_MAIN, outline=COLOR_PIPE_DARK)
    
    # Asiento de la válvula (anillo estático en el fondo)
    draw_3d_circle(draw, (center[0], center[1], center[2]), 0.35, 'XZ', COLOR_TEXT_MAIN, 2, cam_pos, cam_look)
    
    # 2. Vástago móvil y obturador interno (sube y baja con open_ratio)
    stem_travel = 0.5 if is_bypass else 0.8
    plug_y = center[1] + (open_ratio * stem_travel)
    stem_top_y = plug_y + 1.2
    
    # Vástago
    draw_3d_pipe_segment(draw, (center[0], plug_y, center[2]), (center[0], stem_top_y, center[2]), cam_pos, cam_look)
    
    # Obturador
    p_plug = project_point((center[0], plug_y, center[2]), cam_pos, cam_look)
    if p_plug:
        plug_rad_x = int(0.35 * scale_factor)
        plug_rad_y = int(0.12 * scale_factor)
        draw.rectangle([p_plug[0] - plug_rad_x, p_plug[1] - plug_rad_y, p_plug[0] + plug_rad_x, p_plug[1] + plug_rad_y], fill=COLOR_TEXT_MAIN, outline=COLOR_PIPE_DARK)
    
    # 3. Volante o Actuador
    if is_control:
        # Actuador Neumático (Cúpula azul aplanada)
        actuator_center = (center[0], stem_top_y + 0.3, center[2])
        draw_3d_circle(draw, actuator_center, 0.7, 'XZ', COLOR_TEXT_MAIN, 2, cam_pos, cam_look, fill=COLOR_PRIMARY)
    else:
        # Volante mecánico giratorio
        wheel_center = (center[0], stem_top_y + 0.3, center[2])
        draw_3d_circle(draw, wheel_center, 0.45, 'XZ', COLOR_TEXT_MAIN, 2, cam_pos, cam_look, fill=COLOR_BG)
        # Dibujar radios del volante que rotan
        for sp in range(3):
            sp_angle = rot_angle + (sp * 2 * math.pi / 3)
            sp_end = (wheel_center[0] + 0.45 * math.cos(sp_angle), wheel_center[1], wheel_center[2] + 0.45 * math.sin(sp_angle))
            p_end = project_point(sp_end, cam_pos, cam_look)
            p_center = project_point(wheel_center, cam_pos, cam_look)
            if p_center and p_end:
                draw.line([p_center[0], p_center[1], p_end[0], p_end[1]], fill=COLOR_TEXT_MAIN, width=2)
                
    # 4. LED de estado en 3D (mezcla rojo a verde según open_ratio)
    led_r = int(COLOR_DANGER[0] + (COLOR_SUCCESS[0] - COLOR_DANGER[0]) * open_ratio)
    led_g = int(COLOR_DANGER[1] + (COLOR_SUCCESS[1] - COLOR_DANGER[1]) * open_ratio)
    led_b = int(COLOR_DANGER[2] + (COLOR_SUCCESS[2] - COLOR_DANGER[2]) * open_ratio)
    led_color = (led_r, led_g, led_b)
    
    led_pos = (center[0], center[1] + 0.4, center[2] + 0.5)
    p_led = project_point(led_pos, cam_pos, cam_look)
    if p_led:
        led_rad = max(2, int(0.12 * scale_factor))
        draw.ellipse([p_led[0] - led_rad, p_led[1] - led_rad, p_led[0] + led_rad, p_led[1] + led_rad], fill=led_color)
        
    # Etiqueta
    p_lbl = project_point((center[0], center[1] - 0.9, center[2]), cam_pos, cam_look)
    if p_lbl:
        draw.text((p_lbl[0], p_lbl[1]), label, fill=COLOR_TEXT_MAIN, font=font_label, anchor="mm")

    # Cartel de Operador
    if op_action:
        label_pos = (center[0], center[1] + (2.0 if is_control else 1.6), center[2])
        p_label = project_point(label_pos, cam_pos, cam_look)
        if p_label:
            text_str = f"🔧 OPERADOR: {op_action} {label}"
            tw, th = 200, 20
            bx1 = p_label[0] - tw // 2 - 8
            by1 = p_label[1] - th // 2 - 6
            bx2 = p_label[0] + tw // 2 + 8
            by2 = p_label[1] + th // 2 + 6
            badge_color = COLOR_WARNING if "ABRIENDO" in op_action else COLOR_DANGER
            if hasattr(draw, 'rounded_rectangle'):
                draw.rounded_rectangle([bx1, by1, bx2, by2], radius=4, fill=badge_color, outline=COLOR_TEXT_MAIN, width=1)
            else:
                draw.rectangle([bx1, by1, bx2, by2], fill=badge_color, outline=COLOR_TEXT_MAIN, width=1)
            draw.text((p_label[0], p_label[1]), text_str, fill=(255, 255, 255), font=font_sublabel, anchor="mm")

def draw_3d_gauge(draw, center, label, value, cam_pos, cam_look, max_val=200, unit="PSI", color=COLOR_PRIMARY):
    """ Dibuja un manómetro analógico en 3D (cuadrante y aguja física rotante) """
    p_gauge = project_point(center, cam_pos, cam_look)
    if not p_gauge:
        return
        
    cz = p_gauge[2]
    scale_factor = 10.0 / cz * 55.0
    rad = int(0.55 * scale_factor)
    
    # 1. Caja circular blanca
    draw.ellipse([p_gauge[0] - rad, p_gauge[1] - rad, p_gauge[0] + rad, p_gauge[1] + rad], fill=(15, 23, 42), outline=COLOR_PIPE_MID, width=2)
    draw.ellipse([p_gauge[0] - int(rad*0.9), p_gauge[1] - int(rad*0.9), p_gauge[0] + int(rad*0.9), p_gauge[1] + int(rad*0.9)], fill=(255, 255, 255))
    
    # 2. Aguja giratoria
    angle_deg = -120 + (value / max_val) * 240
    # Invertir para escala de aguja horaria en pantalla
    angle_rad = math.radians(angle_deg - 90)
    
    nx = p_gauge[0] + int(rad * 0.7 * math.cos(angle_rad))
    ny = p_gauge[1] + int(rad * 0.7 * math.sin(angle_rad))
    
    draw.line([p_gauge[0], p_gauge[1], nx, ny], fill=(255, 23, 68), width=2)
    draw.ellipse([p_gauge[0] - 4, p_gauge[1] - 4, p_gauge[0] + 4, p_gauge[1] + 4], fill=color)
    
    # 3. Textos flotantes
    draw.text((p_gauge[0], p_gauge[1] + rad + 14), label, fill=COLOR_TEXT_MUTED, font=font_sublabel, anchor="mm")
    draw.text((p_gauge[0], p_gauge[1] - int(rad*0.25)), f"{int(value)}", fill=COLOR_BG, font=font_gauge, anchor="mm")
    draw.text((p_gauge[0], p_gauge[1] + int(rad*0.25)), unit, fill=COLOR_TEXT_MUTED, font=font_sublabel, anchor="mm")

def draw_3d_safe_zone(draw, center, progress, cam_pos, cam_look):
    """ Dibuja una esfera de rejilla holográfica que respira para la zona segura """
    radius = 1.6 + 0.12 * math.sin(progress * math.pi * 4)
    # Dibujar anillos de latitud y longitud en 3D
    num_rings = 4
    for ring in range(num_rings):
        h_offset = (ring - num_rings / 2.0) * (radius * 0.4)
        r_ring = math.sqrt(max(0.1, radius**2 - h_offset**2))
        ring_center = (center[0], center[1] + h_offset, center[2])
        draw_3d_circle(draw, ring_center, r_ring, 'XZ', COLOR_SUCCESS, 1, cam_pos, cam_look)
        
    # Anillos verticales
    for sp in range(4):
        angle = sp * math.pi / 4
        # Dibujar como círculos inclinados o planos principales XY
        draw_3d_circle(draw, center, radius, 'XY', COLOR_SUCCESS, 1, cam_pos, cam_look)

def draw_subtitles_box(draw, text):
    """ Dibuja el panel de subtítulos SCADA semitransparente """
    box_x1 = 50
    box_y1 = 580
    box_x2 = WIDTH - 50
    box_y2 = HEIGHT - 30
    
    overlay = Image.new('RGBA', (WIDTH, HEIGHT), (0, 0, 0, 0))
    ol_draw = ImageDraw.Draw(overlay)
    ol_draw.rounded_rectangle([box_x1, box_y1, box_x2, box_y2], radius=10, fill=(15, 23, 42, 210), outline=(0, 229, 255, 30))
    
    # Envoltura de texto
    words = text.split(' ')
    lines = []
    current_line = []
    
    for word in words:
        current_line.append(word)
        test_str = ' '.join(current_line)
        w = font_subtitle.getlength(test_str)
        if w > (box_x2 - box_x1 - 60):
            current_line.pop()
            lines.append(' '.join(current_line))
            current_line = [word]
    if current_line:
        lines.append(' '.join(current_line))
        
    y_offset = box_y1 + 15
    if len(lines) == 1:
        y_offset += 12
    elif len(lines) == 2:
        y_offset += 5
        
    for line in lines:
        ol_draw.text((WIDTH / 2, y_offset), line, fill=COLOR_TEXT_MAIN, font=font_subtitle, anchor="mm")
        y_offset += 24
        
    return overlay

# === FUNCION GENERADORA DE NARRACIONES DE VOZ ===
def generate_voiceovers():
    print("Iniciando síntesis de voz...")
    temp_files = []
    for idx, step in enumerate(narrative_steps):
        text = step["text"]
        filename = f"temp_voice_{idx}.mp3"
        print(f"Generando narración paso {idx+1}/{len(narrative_steps)}...")
        
        # Generar archivo de audio con gTTS en español
        tts = gTTS(text=text, lang='es')
        tts.save(filename)
        temp_files.append(filename)
    return temp_files

# === PROCESAMIENTO Y COMPILACIÓN PRINCIPAL ===
def main():
    print("--------------------------------------------------")
    print("INICIANDO COMPILACIÓN DE VIDEO NARRADO 3D")
    print("--------------------------------------------------")
    
    # 1. Generar audios narrados con gTTS
    temp_audios = generate_voiceovers()
    
    # 2. Medir duración exacta de cada audio y calcular tiempos del video
    audio_clips = []
    durations = []
    for path in temp_audios:
        clip = AudioFileClip(path)
        audio_clips.append(clip)
        durations.append(clip.duration + 0.5)  # Añadir 0.5s de buffer para transiciones cómodas
        
    total_video_duration = sum(durations)
    total_frames = int(total_video_duration * FPS)
    print(f"Duración total del video: {total_video_duration:.2f}s | Cuadros totales a renderizar: {total_frames}")

    # 3. Setup de OpenCV VideoWriter para el video en bruto temporal
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    video_writer = cv2.VideoWriter(TEMP_VIDEO_RAW, fourcc, FPS, (WIDTH, HEIGHT))
    
    if not video_writer.isOpened():
        print("ERROR: No se pudo abrir OpenCV VideoWriter.", file=sys.stderr)
        sys.exit(1)
        
    frame_count = 0
    wheel_angles = {"vsm1": 0.0, "vsm2": 0.0, "vbp": 0.0}
    
    try:
        # Bucle de cuadros
        for step_idx, step in enumerate(narrative_steps):
            step_duration = durations[step_idx]
            step_frames = int(step_duration * FPS)
            
            print(f"\nRenderizando etapa {step_idx + 1}/6: '{step['title']}' ({step_frames} cuadros)")
            
            # Obtener estados físicos e interruptores de la etapa actual
            v_vsm1 = step["vsm1"]
            v_vcp = step["vcp"]
            v_vsm2 = step["vsm2"]
            v_vbp = step["vbp"]
            flow_active = step["flow"]
            led_status_color = step["led_color"]
            
            # Obtener estados de la etapa anterior (para transición suave física)
            if step_idx == 0:
                prev_states = {
                    "vsm1": True, "vcp": True, "vsm2": True, "vbp": False,
                    "inlet": 150.0, "center": 40.0, "outlet": 40.0,
                    "flow": "LÍNEA PRINCIPAL"
                }
            else:
                prev_states = narrative_steps[step_idx - 1]
                
            # Corte de cámara instantáneo para la etapa
            target_cam = camera_targets[step_idx]
            cam_pos = target_cam["pos"]
            cam_look = target_cam["look"]
                
            for f in range(step_frames):
                # Progreso de la transición física en los primeros 45 cuadros (1.5 segundos)
                trans_frames = 45
                if f < trans_frames:
                    t = float(f) / float(trans_frames)
                    t_smooth = t * t * (3.0 - 2.0 * t)
                    show_hud = False  # Ocultar HUD durante la transición de etapa
                else:
                    t_smooth = 1.0
                    show_hud = True
                
                # Interpolación analógica de presiones
                press_inlet = prev_states["inlet"] + (step["inlet"] - prev_states["inlet"]) * t_smooth
                press_center = prev_states["center"] + (step["center"] - prev_states["center"]) * t_smooth
                press_outlet = prev_states["outlet"] + (step["outlet"] - prev_states["outlet"]) * t_smooth
                
                # Interpolación analógica de válvulas (de 0.0 cerrado a 1.0 abierto)
                vsm1_open = float(prev_states["vsm1"]) + (float(step["vsm1"]) - float(prev_states["vsm1"])) * t_smooth
                vcp_open = float(prev_states["vcp"]) + (float(step["vcp"]) - float(prev_states["vcp"])) * t_smooth
                vsm2_open = float(prev_states["vsm2"]) + (float(step["vsm2"]) - float(prev_states["vsm2"])) * t_smooth
                vbp_open = float(prev_states["vbp"]) + (float(step["vbp"]) - float(prev_states["vbp"])) * t_smooth
                
                # Ángulo de rotación de volantes mecánicos (da 3 vueltas completas al cerrar)
                wheel_vsm1_angle = (1.0 - vsm1_open) * 6.0 * math.pi
                wheel_vsm2_angle = (1.0 - vsm2_open) * 6.0 * math.pi
                wheel_vbp_angle = (1.0 - vbp_open) * 6.0 * math.pi
                
                # Estado para el movimiento de partículas de gas
                interp_valves = {
                    "vsm1": vsm1_open > 0.5,
                    "vcp": vcp_open > 0.5,
                    "vsm2": vsm2_open > 0.5,
                    "vbp": vbp_open > 0.5
                }
                
                # 1. Imagen base
                img = Image.new('RGB', (WIDTH, HEIGHT), COLOR_BG)
                draw = ImageDraw.Draw(img)
                
                # 2. Dibujar Suelo 3D
                draw_3d_grid_floor(draw, cam_pos, cam_look)
                
                # 3. Dibujar Tuberías 3D
                draw_3d_pipeline(draw, cam_pos, cam_look)
                
                # 4. Dibujar partículas de gas en 3D
                for p in particles:
                    p.update(interp_valves, flow_active)
                    pt3d = p.get_coords3d()
                    proj = project_point(pt3d, cam_pos, cam_look)
                    
                    if proj:
                        cz = proj[2]
                        # Radio de partícula basado en distancia
                        p_rad = max(2.5, (0.13 * 10.0 / cz) * 55.0)
                        
                        # Color de partícula
                        if p.path == "bypass":
                            p_color = COLOR_WARNING
                        else:
                            if pt3d[0] < -10.0:
                                p_color = COLOR_DANGER
                            elif pt3d[0] >= -10.0 and pt3d[0] < 0.0:
                                p_color = COLOR_DANGER if press_center > 100 else COLOR_PRIMARY
                            else:
                                p_color = COLOR_PRIMARY if press_outlet > 20 else (148, 163, 184)
                                
                        draw.ellipse([proj[0] - p_rad, proj[1] - p_rad, proj[0] + p_rad, proj[1] + p_rad], fill=p_color)
                        
                # 5. Dibujar Zona de Seguridad de Mantenimiento en 3D (Fase 6)
                if step_idx == 5:
                    draw_3d_safe_zone(draw, (0.0, 0.2, 0.0), t_smooth, cam_pos, cam_look)
                    
                # Determinar acción del operador en esta transición
                op_vsm1 = op_vsm2 = op_vcp = op_vbp = None
                if f < trans_frames:
                    if step["vsm1"] != prev_states["vsm1"]: op_vsm1 = "ABRIENDO" if step["vsm1"] else "CERRANDO"
                    if step["vsm2"] != prev_states["vsm2"]: op_vsm2 = "ABRIENDO" if step["vsm2"] else "CERRANDO"
                    if step["vcp"] != prev_states["vcp"]: op_vcp = "ABRIENDO" if step["vcp"] else "CERRANDO"
                    if step["vbp"] != prev_states["vbp"]: op_vbp = "ABRIENDO" if step["vbp"] else "CERRANDO"

                # 6. Dibujar Válvulas en 3D con apertura analógica
                draw_3d_valve(draw, (-6.0, 0, 0), "VSM-1", vsm1_open, False, False, wheel_vsm1_angle, cam_pos, cam_look, op_vsm1)
                draw_3d_valve(draw, (0.0, 0, 0), "VCP", vcp_open, True, False, 0.0, cam_pos, cam_look, op_vcp)
                draw_3d_valve(draw, (6.0, 0, 0), "VSM-2", vsm2_open, False, False, wheel_vsm2_angle, cam_pos, cam_look, op_vsm2)
                draw_3d_valve(draw, (0.0, 3.5, 0), "VBP (Bypass)", vbp_open, False, True, wheel_vbp_angle, cam_pos, cam_look, op_vbp)
                
                # 7. Dibujar Instrumentación 3D
                draw_3d_gauge(draw, (-8.0, 0.9, -0.3), "Presión Entrada", press_inlet, color=COLOR_DANGER if press_inlet > 130 else COLOR_PRIMARY, cam_pos=cam_pos, cam_look=cam_look)
                draw_3d_gauge(draw, (-1.5, 0.9, -0.3), "Presión Central", press_center, cam_pos=cam_pos, cam_look=cam_look)
                draw_3d_gauge(draw, (8.0, 0.9, -0.3), "Presión Salida", press_outlet, cam_pos=cam_pos, cam_look=cam_look)
                
                # 8. Dibujar Panel de Cabecera SCADA (2D Overlay) - Sólo si show_hud es True
                if show_hud:
                    draw.rectangle([30, 20, WIDTH - 30, 75], fill=(30, 39, 46), outline=COLOR_PIPE_DARK, width=1)
                    draw.ellipse([50, 42, 60, 52], fill=led_status_color)
                    draw.text((75, 47), f"SCADA GASFLOW 3D: {step['status']}", fill=COLOR_TEXT_MAIN, font=font_title, anchor="lm")
                    
                    # Tiempo del video
                    current_sec = frame_count / FPS
                    time_str = f"TIEMPO: {int(current_sec // 60)}:{int(current_sec % 60):02d} / {int(total_video_duration // 60)}:{int(total_video_duration % 60):02d}"
                    draw.text((WIDTH - 50, 47), time_str, fill=COLOR_TEXT_MUTED, font=font_mono, anchor="rm")
                    
                    # Display digital del flujo activo
                    draw.text((350, 530), f"FLUJO ACTIVO: {flow_active}", fill=led_status_color, font=font_subtitle, anchor="mm")
                
                # 9. Superponer caja de subtítulos narrados (sólo si show_hud es True, cortándola en transición)
                if show_hud:
                    sub_layer = draw_subtitles_box(draw, step["text"])
                    img = Image.alpha_composite(img.convert('RGBA'), sub_layer).convert('RGB')
                
                # 10. Escribir cuadro
                frame_np = np.array(img)
                frame_bgr = cv2.cvtColor(frame_np, cv2.COLOR_RGB2BGR)
                video_writer.write(frame_bgr)
                
                frame_count += 1
                
        print("\nRenderizado físico de todos los cuadros completado.")
    except Exception as e:
        print(f"ERROR durante el renderizado físico: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)
    finally:
        video_writer.release()
        print("Video en bruto liberado.")

    # 4. Combinar Video y Audio de voz usando MoviePy
    print("\nIniciando multiplexación de audio de voz y video en MoviePy...")
    try:
        video_raw_clip = VideoFileClip(TEMP_VIDEO_RAW)
        
        # Concatenar todos los clips de audio con sus respectivas duraciones
        step_audio_clips = []
        start_time = 0.0
        for idx, duration in enumerate(durations):
            audio_clip = AudioFileClip(temp_audios[idx])
            # Desplazar el clip de audio al inicio de su fase correspondiente en el video
            step_audio_clips.append(audio_clip.with_start(start_time))
            start_time += duration
            
        # Combinar audios
        from moviepy import CompositeAudioClip
        final_audio = CompositeAudioClip(step_audio_clips)
        
        # Asignar la pista de audio final al video raw
        final_video_clip = video_raw_clip.with_audio(final_audio)
        
        # Escribir el archivo MP4 codificado en H264 y AAC de forma optimizada
        print(f"Escribiendo archivo de video final en: {OUTPUT_PATH}")
        final_video_clip.write_videofile(
            OUTPUT_PATH,
            fps=30,
            codec="libx264",
            audio_codec="aac",
            temp_audiofile="temp-audio.m4a",
            remove_temp=True
        )
        
        # Cerrar clips para liberar manejadores de archivo
        final_video_clip.close()
        video_raw_clip.close()
        for a in audio_clips:
            a.close()
            
        print("\n¡VIDEO GENERADO CON ÉXITO CON AUDIO COMPLETO!")
    except Exception as e:
        print(f"ERROR durante la codificación final de video/audio: {e}", file=sys.stderr)
        sys.exit(1)
    finally:
        # 5. Limpieza de archivos temporales
        print("\nRealizando limpieza de archivos temporales...")
        for path in temp_audios:
            if os.path.exists(path):
                try:
                    os.remove(path)
                except Exception:
                    pass
        if os.path.exists(TEMP_VIDEO_RAW):
            try:
                os.remove(TEMP_VIDEO_RAW)
            except Exception:
                pass
        print("Limpieza completada.")

if __name__ == "__main__":
    main()
