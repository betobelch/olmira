const f = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
/** Centavos para "R$ 389,00". */
export const reais = (centavos: number) => f.format(centavos / 100).replace(/\s/g, '\u00a0');
