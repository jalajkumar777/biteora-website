// JLJ website preview: application submissions remain disabled until the site and privacy process are reviewed by a responsible adult.
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

toggle?.addEventListener('click', () => {
  const open = nav?.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(Boolean(open)));
});

document.querySelectorAll('.nav a').forEach((a) => {
  a.addEventListener('click', () => {
    nav?.classList.remove('open');
    toggle?.setAttribute('aria-expanded', 'false');
  });
});

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const form = document.getElementById('applicationForm');
const status = document.getElementById('formStatus');
if (form) {
  form.setAttribute('novalidate', 'novalidate');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (status) {
      status.textContent = 'This is a website preview. Applications are not being accepted yet. The form will be enabled after the privacy, data-handling and business details are reviewed.';
      status.classList.add('status-visible');
    }
  });
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}
