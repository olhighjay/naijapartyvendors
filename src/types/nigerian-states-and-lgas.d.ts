declare module "nigerian-states-and-lgas" {
  export function lgas(state: string): string[] | undefined;
  export function states(): string[];
  export function all(): Array<{ state: string; lgas: string[] }>;
}
