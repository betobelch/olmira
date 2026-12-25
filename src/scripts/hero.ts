import { scroll } from 'motion';
const raiz = document.querySelector<HTMLElement>('[data-hero]')!, calmo = matchMedia('(prefers-reduced-motion: reduce)');
if (!calmo.matches) {
  const tampa = raiz.querySelector<HTMLElement>('[data-tampa]')!, num = raiz.querySelector('[data-etapa]')!, txt = raiz.querySelector<HTMLElement>('[data-etapa-texto]')!;
  const textos: string[] = JSON.parse(txt.dataset.textos!); let atual = 0;
  // a tampa gira e se afasta conforme a rolagem
  scroll((p: number) => {
    const v = Math.min(1, p * 1.05), s = v * v * (3 - 2 * v);
    tampa.style.transform = `translate(${s * 17}%, ${s * -13}%) rotate(${s * 26}deg)`;
    const e = v < 0.28 ? 0 : v < 0.7 ? 1 : 2; if (e !== atual) { atual = e; num.textContent = `0${e + 1}`; txt.textContent = textos[e]; }
  }, { target: raiz, offset: ['start start', matchMedia('(min-width: 64rem)').matches ? 'end end' : 'end start'] });

  // paralaxe do mouse: só roda enquanto há movimento a completar
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const alvo = raiz.querySelector<HTMLElement>('[data-paralaxe]')!; let x = 0, y = 0, tx = 0, ty = 0, q = 0;
    const passo = () => { x += (tx - x) * 0.07; y += (ty - y) * 0.07; alvo.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${x * 0.06}deg)`; q = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(passo) : 0; };
    raiz.addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth - 0.5) * 26; ty = (e.clientY / innerHeight - 0.5) * 18; q ||= requestAnimationFrame(passo); });
  }
}
