// Formulários da demonstração: validam e respondem, mas nada é enviado nem guardado.
document.querySelectorAll<HTMLFormElement>('form[data-simulado]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault(); const ruim = validar(f); const a = f.querySelector<HTMLElement>('.aviso-form')!; a.textContent = '';
  if (ruim) { ruim.focus(); return; } f.reset(); a.textContent = a.dataset.ok!;
}));
type Campo = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
/** Mostra o erro ao lado de cada campo e devolve o primeiro inválido. */
export function validar(f: HTMLFormElement): Campo | null {
  let primeiro: Campo | null = null;
  f.querySelectorAll<Campo>('input, textarea, select').forEach((c) => {
    if (c.type === 'radio' || c.closest('[hidden]')) return;
    if ('value' in c && c.type !== 'checkbox' && c.required && !c.value.trim()) c.value = '';
    const ok = c.checkValidity(), dono = c.closest('.aceite') ?? c, id = `falta-${c.id || c.name}`; let m = document.getElementById(id);
    if (!m) { m = Object.assign(document.createElement('p'), { id, className: 'falta' }); dono.after(m); c.setAttribute('aria-describedby', id); }
    m.textContent = ok ? '' : c.type === 'checkbox' ? 'É preciso marcar para continuar.' : c.validity.valueMissing ? 'Preencha este campo.' : (c as HTMLElement).dataset.erro ?? (c.type === 'email' ? 'Digite um e-mail como nome@exemplo.com.' : 'Confira este campo.');
    c.setAttribute('aria-invalid', String(!ok)); if (!ok) primeiro ??= c;
  });
  return primeiro;
}
