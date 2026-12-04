'use client'

import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  addTeamMemberSchema,
  isAddTeamMemberError,
  teamRoles,
  teamTags,
  type AddTeamMemberValues,
} from '@/schemas/team'
import { cn } from '@/lib/utils'

const defaultValues: AddTeamMemberValues = { name: '', role: 'lineOperator', tags: [] }

/**
 * "Add member" button and form. Temporary: the parent keeps added members in
 * memory only, until team membership is stored in Payload.
 */
export function AddMemberDialog({ onAdd }: { onAdd: (values: AddTeamMemberValues) => void }) {
  const t = useTranslations('team')
  const [open, setOpen] = useState(false)
  const form = useForm<AddTeamMemberValues>({
    resolver: zodResolver(addTeamMemberSchema),
    defaultValues,
  })
  const nameError = form.formState.errors.name?.message

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (!next) form.reset(defaultValues)
  }

  const onSubmit = form.handleSubmit((values) => {
    onAdd(values)
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 rounded-full px-5 font-semibold">
          <Plus aria-hidden />
          {t('add.button')}
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="rounded-2xl">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t('add.title')}</DialogTitle>
            <DialogDescription>{t('add.temporary')}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <Label htmlFor="member-name">{t('add.name')}</Label>
            <Input
              id="member-name"
              autoComplete="off"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? 'member-name-error' : undefined}
              {...form.register('name')}
            />
            {nameError && isAddTeamMemberError(nameError) ? (
              <p id="member-name-error" className="text-sm text-destructive">
                {t(`add.errors.${nameError}`)}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="member-role">{t('add.role')}</Label>
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="member-role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {teamRoles.map((role) => (
                      <SelectItem key={role} value={role}>
                        {t(`roles.${role}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm leading-none font-medium">{t('add.tags')}</legend>
            <Controller
              control={form.control}
              name="tags"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {teamTags.map((tag) => {
                    const selected = field.value.includes(tag)
                    return (
                      <Button
                        key={tag}
                        type="button"
                        size="sm"
                        variant={selected ? 'default' : 'outline'}
                        aria-pressed={selected}
                        onClick={() =>
                          field.onChange(
                            selected
                              ? field.value.filter((value) => value !== tag)
                              : [...field.value, tag],
                          )
                        }
                        className={cn('rounded-full', !selected && 'bg-card')}
                      >
                        {t(`tags.${tag}`)}
                      </Button>
                    )
                  })}
                </div>
              )}
            />
          </fieldset>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="rounded-full">
                {t('add.cancel')}
              </Button>
            </DialogClose>
            <Button type="submit" className="rounded-full">
              {t('add.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
