export type LandingInk = {
  resize(width: number, height: number): void;
  setVisible(visible: boolean, animate?: boolean): void;
  setScene(index: number, animate?: boolean): void;
  dispose(): void;
};
export function createLandingInk(
  canvas: HTMLCanvasElement,
  options?: { image?: string; contained?: boolean },
): Promise<LandingInk>;
