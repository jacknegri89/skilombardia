import { BufferAttribute, BufferGeometry } from "three";
import detail from "@/data/map-detail.json";
import { VERTICAL_SCALE, WORLD_DEPTH, WORLD_WIDTH, type RegionData } from "./region";

/** La regione è una scacchiera di riquadri: quelli di montagna hanno anche foto e rilievo ravvicinati. */
export const TILES = detail.tiles;
export const TILE_WIDTH = WORLD_WIDTH / TILES;
export const TILE_DEPTH = WORLD_DEPTH / TILES;
/** Suddivisioni di un riquadro ravvicinato: multiplo di quelle di base, così i bordi combaciano. */
export const DETAIL_SEGMENTS = 128;
const DETAILED = new Set(detail.names);
const PLAIN_RELIEF = 250;
/** Quanto le creste ravvicinate possono superare la base: oltre coprirebbero la linea del viaggio. */
const MAX_RISE = 0.12;

export const tileName = (col: number, row: number) => `${col}-${row}`;
export const hasDetail = (col: number, row: number) => DETAILED.has(tileName(col, row));

export interface TerrainGrid {
  segments: number;
  /** Quote del riquadro di base in unità mondo, bordi già uguali a quelli dei vicini. */
  heights: (col: number, row: number) => Float32Array;
  /** Un vertice ogni tanti: 1 in montagna, 2 fuori regione, 4 in pianura. */
  step: (col: number, row: number) => number;
}

export function createTerrainGrid(data: RegionData, segments: number): TerrainGrid {
  const side = segments + 1;
  const total = TILES * segments;
  const raw = (col: number, row: number) => {
    const heights = new Float32Array(side * side);
    for (let i = 0; i < heights.length; i++) {
      heights[i] = data.field.sample((col * segments + (i % side)) / total, (row * segments + Math.floor(i / side)) / total) * VERTICAL_SCALE;
    }
    return heights;
  };
  const cells = Array.from({ length: TILES * TILES }, (_, i) => raw(i % TILES, Math.floor(i / TILES)));
  const steps = cells.map((heights, i) => {
    if (hasDetail(i % TILES, Math.floor(i / TILES))) {
      return 1;
    }
    if (heights.reduce((a, b) => Math.max(a, b)) - heights.reduce((a, b) => Math.min(a, b)) > PLAIN_RELIEF * VERTICAL_SCALE) {
      return 2;
    }
    return 4;
  });
  const step = (col: number, row: number) => {
    if (col < 0 || row < 0 || col >= TILES || row >= TILES) {
      return 1;
    }
    return steps[row * TILES + col]!;
  };

  // Accanto a un riquadro più rado il bordo segue i suoi vertici, o resterebbero fessure.
  cells.forEach((heights, i) => {
    const col = i % TILES;
    const row = Math.floor(i / TILES);
    const sides = [
      { start: 0, stride: 1, other: step(col, row - 1) },
      { start: segments * side, stride: 1, other: step(col, row + 1) },
      { start: 0, stride: side, other: step(col - 1, row) },
      { start: segments, stride: side, other: step(col + 1, row) },
    ];
    for (const { start, stride, other } of sides) {
      const coarse = Math.max(other, step(col, row));
      for (let k = 0; k < segments; k++) {
        const before = k - (k % coarse);
        const a = heights[start + before * stride]!;
        const b = heights[start + (before + coarse) * stride]!;
        heights[start + k * stride] = a + ((b - a) * (k % coarse)) / coarse;
      }
    }
  });
  return { segments, step, heights: (col, row) => cells[row * TILES + col]! };
}

const indexCache = new Map<number, BufferAttribute>();

function gridIndex(count: number): BufferAttribute {
  const cached = indexCache.get(count);
  if (cached) {
    return cached;
  }
  const side = count + 1;
  const indices = new Uint16Array(count * count * 6);
  for (let i = 0; i < count * count; i++) {
    const a = Math.floor(i / count) * side + (i % count);
    const c = a + side;
    indices.set([a, c, a + 1, a + 1, c, c + 1], i * 6);
  }
  const attribute = new BufferAttribute(indices, 1);
  indexCache.set(count, attribute);
  return attribute;
}

function gridGeometry(col: number, row: number, count: number, heightAt: (x: number, y: number) => number): BufferGeometry {
  const side = count + 1;
  const positions = new Float32Array(side * side * 3);
  for (let i = 0; i < side * side; i++) {
    const x = i % side;
    const y = Math.floor(i / side);
    positions[i * 3] = (col + x / count) * TILE_WIDTH - WORLD_WIDTH / 2;
    positions[i * 3 + 1] = heightAt(x, y);
    positions[i * 3 + 2] = (row + y / count) * TILE_DEPTH - WORLD_DEPTH / 2;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setIndex(gridIndex(count));
  geometry.computeBoundingSphere();
  return geometry;
}

export function baseGeometry(grid: TerrainGrid, col: number, row: number): BufferGeometry {
  const step = grid.step(col, row);
  const heights = grid.heights(col, row);
  return gridGeometry(col, row, grid.segments / step, (x, y) => heights[(y * (grid.segments + 1) + x) * step]!);
}

/** Quote nel formato di scripts/build-satellite.mjs: differenze dal vicino, byte bassi e alti separati. */
export function unpackHeights(packed: Uint8Array, side: number): Uint16Array {
  const count = side * side;
  if (packed.length !== count * 2) {
    throw new Error("Rilievo ravvicinato di dimensione inattesa");
  }
  const heights = new Uint16Array(count);
  for (let i = 0; i < count; i++) {
    let before = 0;
    if (i % side > 0) {
      before = heights[i - 1]!;
    } else if (i > 0) {
      before = heights[i - side]!;
    }
    heights[i] = before + packed[i]! + packed[count + i]! * 256;
  }
  return heights;
}

/** Superficie ravvicinata; `aBase` riporta la quota di base, da cui il rilievo cresce. */
export function detailGeometry(grid: TerrainGrid, col: number, row: number, elevations: Uint16Array): BufferGeometry {
  const heights = grid.heights(col, row);
  const side = grid.segments + 1;
  const ratio = DETAIL_SEGMENTS / grid.segments;
  const stride = (detail.grid - 1) / DETAIL_SEGMENTS;
  const base = new Float32Array((DETAIL_SEGMENTS + 1) ** 2);
  for (let i = 0; i < base.length; i++) {
    const x = (i % (DETAIL_SEGMENTS + 1)) / ratio;
    const y = Math.floor(i / (DETAIL_SEGMENTS + 1)) / ratio;
    const x0 = Math.min(Math.floor(x), side - 2);
    const y0 = Math.min(Math.floor(y), side - 2);
    const at = (dx: number, dy: number) => heights[(y0 + dy) * side + x0 + dx]!;
    const top = at(0, 0) + (at(1, 0) - at(0, 0)) * (x - x0);
    const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * (x - x0);
    base[i] = top + (bottom - top) * (y - y0);
  }
  const geometry = gridGeometry(col, row, DETAIL_SEGMENTS, (x, y) =>
    Math.min(elevations[(y * detail.grid + x) * stride]! * VERTICAL_SCALE, base[y * (DETAIL_SEGMENTS + 1) + x]! + MAX_RISE),
  );
  geometry.setAttribute("aBase", new BufferAttribute(base, 1));
  return geometry;
}
