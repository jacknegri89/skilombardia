"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Frustum, Group, Matrix4, Mesh, Vector4, type BufferGeometry, type Camera, type IUniform, type ShaderMaterial, type Sphere } from "three";
import detail from "@/data/map-detail.json";
import { fetchPhoto } from "@/experience/shared/photoTexture";
import { useExperience } from "@/store/experience";
import { WORLD_DEPTH, WORLD_WIDTH } from "./region";
import type { Rig } from "./rig";
import { loadSlopes, slopeMaterials, tileSlopes } from "./slopes";
import { detailGeometry, TILE_DEPTH, TILE_WIDTH, tileName, TILES, unpackHeights, type TerrainGrid } from "./terrainGrid";

/** Più lontano di così la foto di base ha già più punti dello schermo. */
const LOAD_DISTANCE = 48;
const CHECK_SECONDS = 0.25;
const PARALLEL = 3;
const FADE_SPEED = 1.8;
/** Oltre il limite si tengono ancora alcuni riquadri appena usciti dallo schermo. */
const SPARE = 6;
/** Sopra il terreno e sotto la linea del viaggio. */
const SLOPE_ORDER = 2;

interface Tile {
  col: number;
  row: number;
  mesh: Mesh;
  slopes: Mesh[];
  uniforms: { uFade: IUniform<number>; uCorners: IUniform<Vector4>; uClose: IUniform };
}

interface CloseTerrainProps {
  grid: TerrainGrid;
  /** Riquadri di base, in ordine di riga: spariscono dove c'è quello ravvicinato. */
  base: Group;
  uniforms: Record<string, IUniform>;
  rig: Rig;
  limit: number;
  createMaterial: (uniforms: Record<string, IUniform>) => ShaderMaterial;
}

/** Con il risparmio dati, o senza decompressione, la mappa resta quella di base. */
export function hasCloseView(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return "DecompressionStream" in window && connection?.saveData !== true;
}

async function loadElevations(name: string): Promise<Uint16Array> {
  const response = await fetch(`/mappa/${name}.bin`);
  if (!response.ok || !response.body) {
    throw new Error(`Rilievo ravvicinato ${name} non disponibile (HTTP ${response.status})`);
  }
  const packed = await new Response(response.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
  return unpackHeights(new Uint8Array(packed), detail.grid);
}

/** Tiene in scena i riquadri ravvicinati attorno allo sguardo. */
class TileKeeper {
  readonly group = new Group();
  private readonly tiles = new Map<string, Tile>();
  private readonly loading = new Set<string>();
  private readonly failed = new Set<string>();
  private readonly frustum = new Frustum();
  private readonly view = new Matrix4();
  private alive = false;

  constructor(private readonly props: Omit<CloseTerrainProps, "rig">) {}

  start() {
    this.alive = true;
  }

  private distance(col: number, row: number, rig: Rig): number {
    const x = (col + 0.5) * TILE_WIDTH - WORLD_WIDTH / 2;
    const z = (row + 0.5) * TILE_DEPTH - WORLD_DEPTH / 2;
    return Math.hypot(x - rig.focus.x, z - rig.focus.z);
  }

  private baseMesh(col: number, row: number): Mesh {
    return this.props.base.children[row * TILES + col] as Mesh;
  }

  choose(camera: Camera, rig: Rig) {
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const wanted = detail.names
      .map((name) => {
        const [col = 0, row = 0] = name.split("-").map(Number);
        return { name, col, row, distance: this.distance(col, row, rig) };
      })
      .filter(({ name, col, row }) => !this.failed.has(name) && this.frustum.intersectsSphere(this.baseMesh(col, row).geometry.boundingSphere as Sphere))
      .toSorted((a, b) => a.distance - b.distance)
      .slice(0, this.props.limit);
    for (const { name, col, row } of wanted) {
      if (this.loading.size >= PARALLEL) {
        break;
      }
      if (!this.tiles.has(name) && !this.loading.has(name)) {
        void this.load(name, col, row);
      }
    }
    const names = new Set(wanted.map(({ name }) => name));
    const spare = [...this.tiles].filter(([name]) => !names.has(name)).toSorted(([, a], [, b]) => this.distance(b.col, b.row, rig) - this.distance(a.col, a.row, rig));
    for (const [name] of spare.slice(0, Math.max(0, this.tiles.size - this.props.limit - SPARE))) {
      this.remove(name);
    }
  }

  private async load(name: string, col: number, row: number) {
    this.loading.add(name);
    try {
      const [elevations, photo] = await Promise.all([loadElevations(name), fetchPhoto(`/mappa/${name}.webp`, 8)]);
      const lines = await loadSlopes().catch(() => []);
      if (!this.alive) {
        photo.dispose();
        return;
      }
      const uniforms = {
        uFade: { value: 0 },
        uCorners: { value: new Vector4() },
        uClose: { value: photo },
        uTile: { value: new Vector4(col * TILE_WIDTH - WORLD_WIDTH / 2, row * TILE_DEPTH - WORLD_DEPTH / 2, TILE_WIDTH, TILE_DEPTH) },
      };
      const mesh = new Mesh(detailGeometry(this.props.grid, col, row, elevations), this.props.createMaterial({ ...this.props.uniforms, ...uniforms }));
      const slopes = this.drawSlopes(tileSlopes(lines, col, row, mesh.geometry), uniforms);
      this.tiles.set(name, { col, row, mesh, slopes, uniforms });
      this.group.add(mesh, ...slopes);
      this.baseMesh(col, row).visible = false;
    } catch (error) {
      this.failed.add(name);
      console.error("La mappa resta alla risoluzione di base in un riquadro", error);
    } finally {
      this.loading.delete(name);
    }
  }

  private drawSlopes(geometry: BufferGeometry | null, uniforms: Record<string, IUniform>): Mesh[] {
    if (!geometry) {
      return [];
    }
    return slopeMaterials({ ...this.props.uniforms, ...uniforms }, "DETAIL").map((material, i) => {
      const mesh = new Mesh(geometry, material);
      mesh.renderOrder = SLOPE_ORDER + i * 0.1;
      return mesh;
    });
  }

  private remove(name: string) {
    const tile = this.tiles.get(name);
    if (!tile) {
      return;
    }
    this.baseMesh(tile.col, tile.row).visible = true;
    for (const mesh of [tile.mesh, ...tile.slopes]) {
      this.group.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as ShaderMaterial).dispose();
    }
    tile.uniforms.uClose.value.dispose();
    this.tiles.delete(name);
  }

  private fadeAt(col: number, row: number): number {
    return this.tiles.get(tileName(col, row))?.uniforms.uFade.value ?? 0;
  }

  /** Un angolo sale solo quando i quattro riquadri attorno sono pronti: così i bordi combaciano sempre. */
  private corner(col: number, row: number): number {
    return Math.min(this.fadeAt(col - 1, row - 1), this.fadeAt(col, row - 1), this.fadeAt(col - 1, row), this.fadeAt(col, row));
  }

  animate(delta: number) {
    for (const { uniforms } of this.tiles.values()) {
      uniforms.uFade.value = Math.min(1, uniforms.uFade.value + delta * FADE_SPEED);
    }
    for (const { col, row, uniforms } of this.tiles.values()) {
      uniforms.uCorners.value.set(this.corner(col, row), this.corner(col + 1, row), this.corner(col, row + 1), this.corner(col + 1, row + 1));
    }
  }

  dispose() {
    this.alive = false;
    for (const name of this.tiles.keys()) {
      this.remove(name);
    }
  }
}

/** Foto a 14 metri per punto e rilievo a 50, solo da vicino e solo in montagna. */
export function CloseTerrain({ grid, base, uniforms, rig, limit, createMaterial }: CloseTerrainProps) {
  const keeper = useMemo(() => new TileKeeper({ grid, base, uniforms, limit, createMaterial }), [grid, base, uniforms, limit, createMaterial]);
  const enabled = useMemo(() => hasCloseView(), []);
  const wait = useMemo(() => ({ seconds: 0 }), []);

  useEffect(() => {
    keeper.start();
    return () => keeper.dispose();
  }, [keeper]);
  useFrame(({ camera }, delta) => {
    keeper.animate(Math.min(delta, 0.05));
    wait.seconds -= delta;
    if (!enabled || wait.seconds > 0 || rig.distance > LOAD_DISTANCE || useExperience.getState().phase !== "map") {
      return;
    }
    wait.seconds = CHECK_SECONDS;
    keeper.choose(camera, rig);
  });

  return <primitive object={keeper.group} />;
}
