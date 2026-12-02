// Aqui estan las medidas, colores, piezas y transformaciones del tanque
// update usa estas matrices (la bala necesita la punta del cañón) y render las lee para dibujar.
import { mat4, vec3 } from 'gl-matrix';
import { SceneNode } from './sceneNode';
import type { Mesh } from './mesh';
import type { FixedFunction } from './vendor/ff/ff';


type Vector3 = readonly [number, number, number];

//============================== COLORES ==============================

/** el tanque tanque sera gris oscuro #404045 para cuerpo, torreta y cañón. */
export const TANK_COLOR: readonly [number, number, number, number] = [0x40 / 255, 0x40 / 255, 0x45 / 255, 1];

/** Para algunos detalles usaremos gris más oscuro #262629 para orugas y escapes. */
export const DETAIL_COLOR: readonly [number, number, number, number] = [0x26 / 255, 0x26 / 255, 0x29 / 255, 1];

/** rojo para el emblem #BF1F14 para la media luna y la circunferencia. */
export const EMBLEM_COLOR: readonly [number, number, number, number] = [0xbf / 255, 0x1f / 255, 0x14 / 255, 1];

//==================== MEDIDAS DE LAS PARTES DEL TANQUE ==============================

// Cuerpo (un cubo) con ancho (x), alto (y), largo (z). El tanque mira hacia -Z.
export const BODY_SIZE: Vector3 = [1.6, 0.6, 2.2];

// Torreta (un cilindro acostado a lo largo de X) gira sobre su propio eje se ve igual en cualquier ángulo.
export const TURRET_RADIUS = 0.35;
export const TURRET_LENGTH = 1.0;

// Cañón (un cilindro) que sale de la torreta hacia -Z.
export const BARREL_RADIUS = 0.1;
export const BARREL_LENGTH = 1.4;

// Orugas (cajas largas y bajas a los lados del cuerpo).
export const TRACK_SIZE: Vector3 = [0.35, 0.5, 2.4];

// Escapes (cilindros verticales en las esquinas de atrás).
export const EXHAUST_RADIUS = 0.08;
export const EXHAUST_HEIGHT = 0.5;

// Emblema (media luna y circunferencia sobre el techo, detrás de la torreta).
export const CRESCENT_RADIUS = 0.25;
export const CRESCENT_WIDTH = 0.08;
export const EMBLEM_CIRCLE_RADIUS = 0.08;
export const EMBLEM_CIRCLE_HEIGHT = 0.01;

// Elevación del cañón en grados (Esto es fijo del enunciado).
export const MIN_ELEVATION = 5;
export const MAX_ELEVATION = 90;

//============================== NIVELES DE FUERZA ==============================

// Colores del indicador de fuerza.
// verde claro #6BE05A
export const POWER_ON_COLOR: readonly [number, number, number, number] = [0x6b / 255, 0xe0 / 255, 0x5a / 255, 1];
// verde oscuro #1F4A1C
export const POWER_OFF_COLOR: readonly [number, number, number, number] = [0x1f / 255, 0x4a / 255, 0x1c / 255, 1];

// barras en la cara de atras del cuerpo 
export const POWER_LEVELS = 3;
export const POWER_BAR_SIZE: Vector3 = [0.5, 0.08, 0.02];
// espc=acio entre las barras
const POWER_BAR_GAP = 0.04;

const POWER_BAR_Z = BODY_SIZE[2] / 2 + POWER_BAR_SIZE[2] / 2;
// distancia de una barra a la siguiente
const POWER_BAR_STEP = POWER_BAR_SIZE[1] + POWER_BAR_GAP; 

// Posicio de cada barra respecto al centro del cuerpo
export const POWER_BAR_OFFSETS: readonly Vector3[] = [
  [0, -POWER_BAR_STEP, POWER_BAR_Z], // abajo
  [0, 0, POWER_BAR_Z], // medio
  [0, POWER_BAR_STEP, POWER_BAR_Z], // arriba
];

//============================== PIEZAS FIJAS AL CUERPO ==============================

// Calculamos la mitad de las dimensiones del cuerpo para colocar las piezas respecto a su centro.
const BODY_HALF_W = BODY_SIZE[0] / 2;
const BODY_HALF_H = BODY_SIZE[1] / 2;

// Las orugas se meten un poco en el cuerpo de forma horizontal para que no quede una rendija entre ambos.
const TRACK_X = BODY_HALF_W + TRACK_SIZE[0] / 2 - 0.025;
const TRACK_Y = TRACK_SIZE[1] / 2 - BODY_HALF_H;

// Los escapes se apoyan sobre el techo.
const EXHAUST_Y = BODY_HALF_H + EXHAUST_HEIGHT / 2;

// Mallas que puede usar una pieza fija. Sus nombres deben existir en createMeshes.
export type BodyPartMesh = 'track' | 'exhaust';

// Deberiamos agregar el nombre de cada pieza?
// Piezas que van pegadas al cuerpo del tanque: su malla y donde van respecto al centro del cuerpo del tanque. 
export const BODY_PARTS: readonly { mesh: BodyPartMesh; offset: Vector3 }[] = [
    { mesh: 'track',   offset: [-TRACK_X, TRACK_Y, 0] },    // oruga izquierda
    { mesh: 'track',   offset: [TRACK_X, TRACK_Y, 0] },     // oruga derecha
    { mesh: 'exhaust', offset: [-0.6, EXHAUST_Y, 0.9] },    // escape trasero izquierdo
    { mesh: 'exhaust', offset: [0.6, EXHAUST_Y, 0.9] },     // escape trasero derecho
];

// el emblema va apenas por encima del techo para evitar el z-fighting.
const EMBLEM_Y = BODY_HALF_H + 0.005;
const EMBLEM_Z = 0.6;
export const CRESCENT_OFFSET: Vector3 = [0, EMBLEM_Y, EMBLEM_Z];
// La circunferencia va dentro del hueco de la media luna, separada de ella.
export const EMBLEM_CIRCLE_OFFSET: Vector3 = [0, EMBLEM_Y, EMBLEM_Z + 0.06];

//============================== MATRICES ==============================

const DEG = Math.PI / 180;

// Creamos un nodo para cada pieza principal del tanque
const baseNode = new SceneNode('Cuerpo');
const turretPivotNode = new SceneNode('Pivote de torreta');
const turretNode = new SceneNode('Torreta');
const barrelNode = new SceneNode('Cañon');

// Establecemos las relaciones entre las piezas

// El pivote depende del cuerpo del tanque
baseNode.addChild(turretPivotNode);

// La torreta y el cañon dependen del pivote
turretPivotNode.addChild(turretNode);
turretPivotNode.addChild(barrelNode);

//arreglo que guarda los nodos de las piezas fijas junto con el nombre de la malla que utiliza cada una
export const bodyPartNodes: {
    mesh: BodyPartMesh;
    node: SceneNode;
}[] = [];

//creamos un nodo para cada oruga y escape
for (const part of BODY_PARTS) {

    const partNode = new SceneNode(part.mesh);

    // Colocamos la pieza respecto al centro del cuerpo
    mat4.fromTranslation(
        partNode.localMatrix,
        part.offset
    );

    // La pieza debe acompañar al cuerpo del tanque, por eso la agregamos como hija de la base
    baseNode.addChild(partNode);

    // Guardamos el nodo y el nombre de su malla para poder dibujarlo posteriormente
    bodyPartNodes.push({
        mesh: part.mesh,
        node: partNode
    });
}

// NODOS DEL EMBLEMA

// Creamos los dos nodos que forman el emblema
export const crescentNode = new SceneNode('Media luna');
export const emblemCircleNode = new SceneNode('Circulo del emblema');

// Colocamos la media luna respecto al cuerpo
mat4.fromTranslation(
    crescentNode.localMatrix,
    CRESCENT_OFFSET
);

// Colocamos el circulo respecto al cuerpo
mat4.fromTranslation(
    emblemCircleNode.localMatrix,
    EMBLEM_CIRCLE_OFFSET
);

// Ambas piezas deben acompañar al cuerpo del tanque
baseNode.addChild(crescentNode);
baseNode.addChild(emblemCircleNode);


//NODOS DE FUERZA

// Arreglo donde guardaremos los nodos de las barras
export const powerBarNodes: SceneNode[] = [];
// Creamos un nodo para cada barra de fuerza
for (let i = 0; i < POWER_LEVELS; i++) {

    const barNode = new SceneNode('Barra ' + (i + 1));

    // Colocamos la barra respecto al cuerpo
    mat4.fromTranslation(
        barNode.localMatrix,
        POWER_BAR_OFFSETS[i]
    );

    // La barra depende del cuerpo del tanque
    baseNode.addChild(barNode);

    // Guardamos el nodo para utilizarlo posteriormente
    powerBarNodes.push(barNode);
}

// Actualiza las transformaciones locales de las piezas y luego calcula sus transformaciones globales
export function updateTankMatrices(
    new_posX: number,
    elevationDeg: number
): void {

    // Convertimos el angulo de elevacion a radianes
    const elevationRad = elevationDeg * DEG;

    // 1. Posicion del cuerpo del tanque
    // Lo elevamos media altura para apoyarlo sobre el suelo
    mat4.fromTranslation(
        baseNode.localMatrix,
        [new_posX, BODY_HALF_H, 0]
    );

    // 2. Posicion del pivote respecto al cuerpo
    // Lo colocamos encima del cuerpo del tanque
    mat4.fromTranslation(
        turretPivotNode.localMatrix,
        [0, BODY_HALF_H + TURRET_RADIUS, 0]
    );

    // Aplicamos la elevacion alrededor del eje X
    mat4.rotateX(
        turretPivotNode.localMatrix,
        turretPivotNode.localMatrix,
        elevationRad
    );

    // 3. Orientacion de la torreta respecto al pivote
    // Acostamos el cilindro a lo largo del eje X
    mat4.fromZRotation(
        turretNode.localMatrix,
        Math.PI / 2
    );

    // 4. Orientacion del cañon respecto al pivote
    // Acostamos el cilindro para que apunte hacia -Z
    mat4.fromXRotation(
        barrelNode.localMatrix,
        -Math.PI / 2
    );

    // Desplazamos el cañon media longitud para que uno de sus extremos quede unido al pivote
    mat4.translate(
        barrelNode.localMatrix,
        barrelNode.localMatrix,
        [0, BARREL_LENGTH / 2, 0]
    );

    // 5. Actualizamos las matrices globales de todo el arbol, comenzando desde el cuerpo
    baseNode.updateWorldMatrix();
}

//punta del cañon en coordenadas globales
export function barrelTip(out: vec3): vec3 {
    // Vector que representa la punta del cañon respecto al centro de su cilindro.
    const localTip = vec3.fromValues(
        0,BARREL_LENGTH / 2,0
    );
    //transformamos la punta del espacio local al espacio global utilizando el nodo del cañon
    vec3.transformMat4(
        out,
        localTip,
        barrelNode.worldMatrix
    );

    return out;
}

// Base del cañon en coordenadas globales
const barrelBase = vec3.create();

//calcula la direccion hacia donde apunta el cañon
export function barrelDirection(out: vec3): vec3 {
    // Vector que representa la base del cañon respecto al centro de su cilindro.
    const localBase = vec3.fromValues(
        0, -BARREL_LENGTH / 2, 0
    );
    //calculamos la posicion global de la base
    vec3.transformMat4(
        barrelBase,
        localBase,
        barrelNode.worldMatrix
    );
    //calculamos la posicion global de la punta
    barrelTip(out);
    // Restamos la base a la punta para obtener la direccion
    vec3.subtract(out, out, barrelBase);
    //hacemos que el vector tenga longitud 1
    vec3.normalize(out, out);
    return out;
}

// primero creamos la estructura del tanque y después le asignamos su geometría, estamos reutilizando las mallas que ya tenemos

// Asigna la geometria y los colores a los nodos del tanque
// Recibe las mallas que fueron creadas en main.ts
export function setupTankMeshes(meshes: {
    body: Mesh;
    turret: Mesh;
    barrel: Mesh;
    track: Mesh;
    exhaust: Mesh;
    crescent: Mesh;
    emblemCircle: Mesh;
    powerBar: Mesh;
}): void {

    // Cuerpo del tanque
    baseNode.mesh = meshes.body;
    baseNode.color = TANK_COLOR;

    // Torreta
    turretNode.mesh = meshes.turret;
    turretNode.color = TANK_COLOR;

    // Cañon
    barrelNode.mesh = meshes.barrel;
    barrelNode.color = TANK_COLOR;

    // Orugas y escapes
    for (const part of bodyPartNodes) {

        part.node.mesh = meshes[part.mesh];
        part.node.color = DETAIL_COLOR;
    }

    // Media luna del emblema
    crescentNode.mesh = meshes.crescent;
    crescentNode.color = EMBLEM_COLOR;

    // Circulo del emblema
    emblemCircleNode.mesh = meshes.emblemCircle;
    emblemCircleNode.color = EMBLEM_COLOR;

    // Barras de fuerza
    for (const barNode of powerBarNodes) {

        barNode.mesh = meshes.powerBar;
        barNode.color = POWER_OFF_COLOR;
    }
}

//Actualiza el color de las barras segun la fuerza elegida
//esta función permite dibujar el tanque completo sin que main.ts tenga que conocer todos sus nodos
export function updateTankPower(power: number): void {
    for (let i = 0; i < powerBarNodes.length; i++) {
        const barNode = powerBarNodes[i];
        if (i < power) {
            barNode.color = POWER_ON_COLOR;
        } else {
            barNode.color = POWER_OFF_COLOR;
        }
    }
}

// Dibuja todas las piezas del tanque recorriendo el arbol de escena desde el nodo principal.
export function drawTank(
    gl: WebGL2RenderingContext,
    ff: FixedFunction
): void {

    baseNode.draw(gl, ff);
}