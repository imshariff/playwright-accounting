import { element, json, showError } from './dom';

const form = element<HTMLFormElement>('form');
const submit = element<HTMLButtonElement>('button[type="submit"]', form);
const errorMessage = element('#login-error');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorMessage.hidden = true;
  submit.disabled = true;

  try {
    await json<{ email: string }>('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    window.location.assign('/workspace');
  } catch (error) {
    showError(errorMessage, error);
    submit.disabled = false;
  }
});

submit.disabled = false;
