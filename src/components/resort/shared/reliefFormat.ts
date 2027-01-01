/* Separato da drawRelief.ts, che usa node:fs: questo file entra anche nel bundle del browser. */
export const RIDGE_WIDTH = 1600;
export const RIDGE_HEIGHT = 700;
export const CONTOUR_SIZE = 1000;

export interface ReliefDrawing {
  /** Profili pieni da nord (sfondo) a sud (primo piano), come visti guardando verso nord. */
  ridges: string[];
  /** Curve di livello viste dall'alto. */
  contours: string;
}
