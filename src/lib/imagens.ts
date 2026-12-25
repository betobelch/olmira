import type { ImageMetadata } from 'astro';
const arquivos = import.meta.glob<{ default: ImageMetadata }>('../imagens/*.webp', { eager: true });
/** Imagem pelo nome do arquivo em src/imagens, sem extensão. */
export function imagem(nome: string): ImageMetadata {
  const a = arquivos[`../imagens/${nome}.webp`];
  if (!a) throw new Error(`Falta a imagem src/imagens/${nome}.webp`);
  return a.default;
}
