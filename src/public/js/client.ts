(() => {
  document.addEventListener('DOMContentLoaded', () => {
    document.body.addEventListener('click', (ev: MouseEvent) => {
      const target = (ev.target as HTMLElement).closest('a[href^="#"]');
      if (target === null) {
        return;
      }

      const id = target.getAttribute('href').substring(1);
      const details = document.getElementById(id) as HTMLDetailsElement;
      if (!details.open) {
        details.open = true;
      }
      details.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})();