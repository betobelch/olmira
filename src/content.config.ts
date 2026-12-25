import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const diario = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/conteudo/diario' }),
  schema: z.object({ titulo: z.string(), resumo: z.string(), data: z.coerce.date(), produto: z.string(), leitura: z.number() }),
});
export const collections = { diario };
