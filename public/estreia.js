// Primeira visita: as letras do nome entram de baixo para cima. Roda antes da pintura, por isso é um arquivo à parte.
try { if (!localStorage.getItem('olmira:visitou')) { document.documentElement.classList.add('estreia'); localStorage.setItem('olmira:visitou', '1'); } } catch { /* sem armazenamento, sem estreia */ }
