import { z } from 'zod'

/**
 * Shared auth contracts. Reused by the login form (react-hook-form +
 * zodResolver) and by any server-side validation of credentials payloads.
 */

export const loginFormSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
})

export type LoginFormValues = z.infer<typeof loginFormSchema>
