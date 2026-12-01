for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-tax-code]')) {
  button.addEventListener('click', () => {
    // Send the choice to the parent form, restricting delivery to the demo's origin.
    window.parent.postMessage({ taxCode: button.dataset.taxCode }, window.location.origin);
  });
  button.disabled = false;
}
