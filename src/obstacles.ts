// En este archivo definimos los obstaculos del juego
// Lo usamos tanto para la geometría 3D/texturas como para las colisiones AABB

// Interface que define un obstaculo
export interface ObstacleDef {

    id: string;
    // Centro de la caja en coordenadas del mundo: [x, y, z] 
    center: readonly [number, number, number];
    // Semidimensiones [hx, hy, hz] es decir mitad del ancho, alto y profund
    halfExtents: readonly [number, number, number];

    // Estos son datos por si hacemos que el obstaculo se pueda destruir
    destructible?: boolean;
    alive?: boolean;

}

// Lista unica de obstaculos compartida entre geometria 3D/texturas y colisiones AABB. 
export const OBSTACLES: ObstacleDef[] = [
    {
        id: 'muro_izq',
        center: [-5, 1.0, -10],
        // tamaño total: 2.0 x 2.0 x 5.0
        halfExtents: [1.0, 1.0, 2.5], 
        destructible: false,
        alive: true,
    },
    {
        id: 'bloque_centro',
        center: [0, 0.8, -14],
        // tamaño total: 3.0 x 1.6 x 2.4
        halfExtents: [1.5, 0.8, 1.2], 
        destructible: true,
        alive: true,
    },
    {
        id: 'muro_der',
        center: [5.5, 1.2, -18],
        // tamaño total: 2.4 x 2.4 x 4.0
        halfExtents: [1.2, 1.2, 2.0], 
        destructible: false,
        alive: true,
    },
];