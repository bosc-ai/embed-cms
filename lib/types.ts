export type FormState = {
  error?: string;
  ok?: boolean;
  message?: string;
  // Echoed back on auth errors so the form can repopulate without controlled
  // inputs (avoids React 19's form-reset clearing what the user typed).
  email?: string;
  name?: string;
};
