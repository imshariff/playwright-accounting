for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-tax-code]')) {
  button.addEventListener('click', () => {
    window.parent.postMessage({ taxCode: button.dataset.taxCode }, window.location.origin);
  });
  button.disabled = false;
}
