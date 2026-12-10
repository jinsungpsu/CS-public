(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const [preset, count, orientation, font, notes, share] =
    ['preset', 'count', 'orientation', 'font', 'notes', 'share'].map(byId);
  const pages = byId('handout-pages');
  const cards = [...pages.querySelectorAll('.print-card')];
  const slides = cards.map(card => card.querySelector('.print-slide'));
  const pageStyle = document.createElement('style');
  document.head.append(pageStyle);

  function overflowing(slide) {
    return slide.scrollHeight > slide.clientHeight + 1 || slide.scrollWidth > slide.clientWidth + 1;
  }

  function fit() {
    const style = pages.style;
    if (font.value === 'auto') {
      let min = 12;
      let max = 48;
      while (min < max) {
        const size = Math.ceil((min + max) / 2);
        style.setProperty('--slide-font', size / 2 + 'pt');
        if (slides.some(overflowing)) max = size - 1;
        else min = size;
      }
      style.setProperty('--slide-font', min / 2 + 'pt');
    } else {
      style.setProperty('--slide-font', font.value + 'pt');
    }
    const clipped = slides.flatMap((slide, index) => overflowing(slide) ? [index + 1] : []);
    byId('fit-status').textContent = clipped.length
      ? 'Content may be clipped on slides ' + clipped.join(', ') + '. Choose fewer slides per page or smaller text.'
      : '';
  }

  function layout() {
    const perPage = Number(count.value);
    const landscape = orientation.value === 'landscape';
    const columns = perPage === 9 || (perPage === 6 && landscape) ? 3
      : perPage >= 4 || (perPage === 2 && landscape) ? 2 : 1;
    const rows = Math.ceil(perPage / columns);
    const width = landscape ? 10.15 : 7.65;
    const height = landscape ? 7.65 : 10.15;
    const style = pages.style;
    style.setProperty('--columns', columns);
    style.setProperty('--rows', rows);
    style.setProperty('--paper-width', width + 'in');
    style.setProperty('--paper-height', height + 'in');
    const verticalNotes = notes.value === 'top' || notes.value === 'bottom';
    const slideFraction = verticalNotes ? (100 - Number(share.value)) / 100 : 1;
    style.setProperty('--image-height', (height / rows * slideFraction * .64) + 'in');
    style.setProperty('--notes-share', share.value + 'fr');
    style.setProperty('--slide-share', 100 - Number(share.value) + 'fr');
    share.disabled = notes.value === 'none';
    byId('share-value').value = share.value + '%';
    pages.className = share.disabled ? '' : 'has-notes notes-' + notes.value;
    const setting = [count.value, orientation.value, notes.value].join(',');
    preset.value = [...preset.options].some(option => option.value === setting) ? setting : 'custom';
    pageStyle.textContent = '@page { size: letter ' + orientation.value + '; margin: 0.4in; }';
    pages.replaceChildren();
    for (let index = 0; index < cards.length; index += perPage) {
      const sheet = document.createElement('section');
      sheet.className = 'print-sheet';
      sheet.append(...cards.slice(index, index + perPage));
      pages.append(sheet);
    }
    fit();
  }

  preset.addEventListener('change', () => {
    if (preset.value !== 'custom') {
      [count.value, orientation.value, notes.value] = preset.value.split(',');
      layout();
    }
  });
  [count, orientation, notes, share].forEach(control => control.addEventListener('change', layout));
  font.addEventListener('change', fit);
  window.addEventListener('load', fit);
  byId('print').addEventListener('click', () => { fit(); window.print(); });
  layout();
})();
