/* Progressive enhancement of editable DokuWiki content. No external services. */
(() => {
  'use strict';
  const feature = document.querySelector('.wrap_question-feature');
  if (!feature) return;
  const panels = [...feature.querySelectorAll('.wrap_question-panel')];
  if (panels.length < 2 || panels.some(panel => !panel.id || !panel.querySelector('.wrap_question-topic'))) return;

  const list = document.createElement('div');
  list.className = 'wrap_question-tabs';
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Choose a question');
  const buttons = panels.map((panel, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = panel.querySelector('.wrap_question-topic').textContent.trim();
    button.id = `${panel.id}-tab`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    panel.tabIndex = 0;
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', event => {
      const next = event.key === 'ArrowRight' ? (index + 1) % panels.length
        : event.key === 'ArrowLeft' ? (index + panels.length - 1) % panels.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? panels.length - 1 : null;
      if (next === null) return;
      event.preventDefault();
      select(next);
      buttons[next].focus();
    });
    list.append(button);
    return button;
  });

  function select(index) {
    panels.forEach((panel, i) => {
      const active = i === index;
      panel.hidden = !active;
      buttons[i].setAttribute('aria-selected', String(active));
      buttons[i].tabIndex = active ? 0 : -1;
    });
  }
  panels.forEach(panel => {
    const answer = panel.querySelector('.wrap_question-answer');
    const heading = answer?.querySelector('h4, h3, h2');
    if (!answer || !heading) return;
    const details = document.createElement('details');
    details.className = 'wrap_question-reveal';
    const summary = document.createElement('summary');
    summary.textContent = 'Reveal the explanation';
    details.append(summary);
    heading.remove();
    answer.before(details);
    details.append(answer);
  });
  feature.querySelector('.wrap_question-options').before(list);
  feature.classList.add('wrap_question-enhanced');
  function restoreHash() {
    const index = panels.findIndex(panel => `#${panel.id}` === location.hash);
    if (index >= 0) select(index);
  }
  select(0);
  restoreHash();
  window.addEventListener('hashchange', restoreHash);
})();
