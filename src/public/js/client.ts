(() => {
  document.addEventListener('DOMContentLoaded', () => {
    document.body.addEventListener('click', (ev: MouseEvent) => {
      const target = (ev.target as HTMLElement).closest('[data-act]');
      if (target === null) {
        return;
      }

      const act = (target as HTMLElement).dataset.act;
      document.querySelectorAll('div[data-act]').forEach((el: HTMLElement) => {
        const selected = el.dataset.act === act;
        el.style.display = selected ? 'block' : 'none';
        if (selected) {
          (document.querySelector(`button[data-act="${el.dataset.act}"]`) as HTMLElement).classList.add('selected');
        }
        else {
          (document.querySelector(`button[data-act="${el.dataset.act}"]`) as HTMLElement).classList.remove('selected');
        }
      });
    });
  });
})();