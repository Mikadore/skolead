import { z } from 'zod'

/**
 * Shared auth contracts. Reused by the login form (react-hook-form +
 * zodResolver) and by any server-side validation of credentials payloads.
 *
 * Zod messages are stable keys, not user-facing text. They are rendered
 * through next-intl under `login.errors` (see src/messages/en.json and
 * cs.json), so validation errors are translated like every UI string.
 */

export const loginFormSchema = z.object({
  email: z.email('invalidEmail'),
  password: z.string().min(1, 'passwordRequired'),
})

export type LoginFormValues = z.infer<typeof loginFormSchema>

/** Translation keys used by the login form schema, under `login.errors`. */
export type LoginFormFieldError = 'invalidEmail' | 'passwordRequired'

/** Narrows a Zod message to a known translation key (type guard, no cast). */
export function isLoginFormFieldError(message: unknown): message is LoginFormFieldError {
  return message === 'invalidEmail' || message === 'passwordRequired'
}
