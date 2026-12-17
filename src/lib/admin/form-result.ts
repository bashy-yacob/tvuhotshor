// What a dashboard form action returns (spec 6.0). Shared by the actions and the forms.
export type FormResult = {
  ok?: boolean;
  /** First message per field name. The form marks the fields and focuses the first one. */
  fieldErrors?: Record<string, string>;
  /** A message for the whole form (above it), when it is not about one field. */
  error?: string;
  /** When the server answered, so a repeated result still shows its toast again. */
  at?: number;
};

export const failed = (fieldErrors: Record<string, string>): FormResult => ({ fieldErrors, at: Date.now() });
export const failedWith = (error: string): FormResult => ({ error, at: Date.now() });
export const succeeded = (): FormResult => ({ ok: true, at: Date.now() });
