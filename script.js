// BITEORA website: connect the Submit Interest button to the Google Form.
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
const applicationFormUrl = 'https://forms.gle/ingkSN5sXDZje7ZC6';

if (form) {
  // The website's old fields are only a preview and are not transmitted.
  // Send applicants to the real Google Form instead.
  form.setAttribute('novalidate', 'novalidate');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (status) {
      status.textContent = 'Opening the BITEORA application form. Please complete and submit the Google Form on the next page.';
      status.classList.add('status-visible');
    }
    window.location.href = applicationFormUrl;
  });
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}
