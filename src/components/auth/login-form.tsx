'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2, LogIn } from 'lucide-react'

import { isLoginFormFieldError, loginFormSchema, type LoginFormValues } from '@/schemas/auth'
import { loginWithPayload } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * Learner login backed by Payload's native authentication endpoint. Session
 * cookies are established server-side; no client-side fake auth.
 */
export function LoginForm() {
  const t = useTranslations('login')
  const tErrors = useTranslations('login.errors')
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(values: LoginFormValues) {
    setIsSubmitting(true)
    try {
      const result = await loginWithPayload(values.email, values.password)
      if (!result.ok) {
        toast.error(t('failed'))
        return
      }
      toast.success(t('success'))
      // Drop cached identity/admin data so the new session starts fresh.
      queryClient.clear()
      // Re-render server components with the new session, then navigate.
      router.refresh()
      router.replace('/')
    } catch {
      toast.error(t('failed'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          // A submit before hydration must not put the password in the URL.
          method="post"
          onSubmit={form.handleSubmit((values) => void onSubmit(values))}
          className="flex flex-col gap-4"
          noValidate
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">{t('email')}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              {...form.register('email')}
            />
            {form.formState.errors.email &&
            isLoginFormFieldError(form.formState.errors.email.message) ? (
              <p className="text-sm text-destructive">
                {tErrors(form.formState.errors.email.message)}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">{t('password')}</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              {...form.register('password')}
            />
            {form.formState.errors.password &&
            isLoginFormFieldError(form.formState.errors.password.message) ? (
              <p className="text-sm text-destructive">
                {tErrors(form.formState.errors.password.message)}
              </p>
            ) : null}
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                {t('submitting')}
              </>
            ) : (
              <>
                <LogIn aria-hidden />
                {t('submit')}
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
