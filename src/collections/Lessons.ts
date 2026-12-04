import type { Block, CollectionConfig, Field } from 'payload'

import { defaultLocale } from '@/i18n/config'
import { cardLayouts, lessonAccents, lessonIcons, noteTones } from '@/schemas/lesson'

import { isAdmin, isSignedIn } from './access'
import { validateSlug, validLinkUrl } from './validation'

const label = (en: string, cs: string) => ({ en, cs })
type Label = ReturnType<typeof label>
const block = (en: string, cs: string) => ({ singular: label(en, cs), plural: label(en, cs) })

const text = (name: string, fieldLabel: Label, required = true): Field => ({
  name,
  type: 'text',
  localized: true,
  required,
  label: fieldLabel,
})
const textarea = (name: string, fieldLabel: Label, required = true): Field => ({
  name,
  type: 'textarea',
  localized: true,
  required,
  label: fieldLabel,
})

function select<T extends string>(
  name: string,
  fieldLabel: Label,
  values: readonly T[],
  labels: Record<T, Label>,
  required = true,
): Field {
  return {
    name,
    type: 'select',
    required,
    ...(required ? { defaultValue: values[0] } : {}),
    label: fieldLabel,
    options: values.map((value) => ({ value, label: labels[value] })),
  }
}

const icon = (required = true) =>
  select(
    'icon',
    label('Icon', 'Ikona'),
    lessonIcons,
    {
      calendar: label('Calendar', 'Kalendář'),
      phone: label('Phone', 'Telefon'),
      lock: label('Lock', 'Zámek'),
      users: label('People', 'Lidé'),
      shield: label('Shield', 'Štít'),
      zap: label('Lightning', 'Blesk'),
    },
    required,
  )
const accent = select('accent', label('Colour', 'Barva'), lessonAccents, {
  blue: label('Blue', 'Modrá'),
  amber: label('Amber', 'Jantarová'),
  violet: label('Violet', 'Fialová'),
  green: label('Green', 'Zelená'),
})

const array = (name: string, fieldLabel: Label, fields: Field[], minRows = 1): Field => ({
  name,
  type: 'array',
  label: fieldLabel,
  minRows,
  fields,
})

const sections: Block[] = [
  {
    slug: 'infoCards',
    labels: block('Info cards', 'Informační karty'),
    fields: [
      select('layout', label('Layout', 'Rozložení'), cardLayouts, {
        cards: label('Separate cards', 'Samostatné karty'),
        list: label('One list', 'Jeden seznam'),
      }),
      array('items', label('Items', 'Položky'), [
        icon(false),
        {
          name: 'markText',
          type: 'text',
          maxLength: 3,
          label: label('Short text instead of an icon', 'Krátký text místo ikony'),
        },
        accent,
        text('title', label('Title', 'Název')),
        textarea('body', label('Text (**bold** works)', 'Text (**tučné** funguje)')),
      ]),
    ],
  },
  {
    slug: 'infoColumns',
    labels: block('Columns', 'Sloupce'),
    fields: [
      array('columns', label('Columns', 'Sloupce'), [
        icon(),
        accent,
        text('title', label('Title', 'Název')),
        array('items', label('Items', 'Položky'), [
          text('title', label('Title', 'Název')),
          textarea('body', label('Text', 'Text')),
        ]),
      ]),
    ],
  },
  {
    slug: 'factTable',
    labels: block('Table: range → who', 'Tabulka: rozsah → kdo'),
    fields: [
      array('rows', label('Rows', 'Řádky'), [
        text('range', label('Range', 'Rozsah')),
        text('who', label('Who', 'Kdo')),
        text('note', label('Note', 'Poznámka')),
        { name: 'highlight', type: 'checkbox', label: label('Highlight', 'Zvýraznit') },
      ]),
    ],
  },
  {
    slug: 'checklist',
    labels: block('Checklist', 'Kontrolní seznam'),
    fields: [array('items', label('Items', 'Položky'), [text('text', label('Text', 'Text'))])],
  },
  {
    slug: 'note',
    labels: block('Highlighted note', 'Zvýrazněná poznámka'),
    fields: [
      select('tone', label('Style', 'Styl'), noteTones, {
        tip: label('Tip', 'Tip'),
        timeline: label('Timeline', 'Časová osa'),
      }),
      textarea('text', label('Text', 'Text')),
    ],
  },
]

const explanation = textarea(
  'explanation',
  label('Explanation shown after answering', 'Vysvětlení po odpovědi'),
)

const choiceFields: Field[] = [
  text('prompt', label('Question', 'Otázka')),
  {
    name: 'options',
    type: 'array',
    label: label('Answers (tick the correct one)', 'Odpovědi (zaškrtněte správnou)'),
    minRows: 2,
    validate: (value: unknown) => {
      const rows = Array.isArray(value) ? (value as { correct?: boolean }[]) : []
      if (rows.length < 2) return 'Add at least two answers.'
      return rows.filter((row) => row.correct).length === 1 || 'Tick exactly one correct answer.'
    },
    fields: [
      text('label', label('Answer', 'Odpověď')),
      { name: 'correct', type: 'checkbox', label: label('Correct', 'Správná') },
    ],
  },
  explanation,
]

const trueFalseFields: Field[] = [
  text(
    'statement',
    label('Statement (follows "True or false:")', 'Tvrzení (za „Pravda, nebo ne:“)'),
  ),
  select('correct', label('Correct answer', 'Správná odpověď'), ['isTrue', 'isFalse'] as const, {
    isTrue: label('True', 'Pravda'),
    isFalse: label('False', 'Nepravda'),
  }),
  explanation,
]

interface StepData {
  blockType?: string
  topic?: string
}

const reviewTopic: Field = {
  name: 'reviewTopic',
  type: 'text',
  label: label('Review topic after a miss', 'Téma k zopakování po chybě'),
  admin: {
    description: label(
      'The "Topic key" of a Reading step. Empty shows the first Reading step.',
      '„Klíč tématu“ některého kroku Čtení. Prázdné zobrazí první krok Čtení.',
    ),
  },
  validate: (value: string | null | undefined, { data }: { data: unknown }) => {
    if (!value) return true
    const steps = (data as { steps?: StepData[] } | undefined)?.steps ?? []
    return (
      steps.some((step) => step.blockType === 'content' && step.topic === value) ||
      `No Reading step has the topic key "${value}".`
    )
  },
}

const steps: Block[] = [
  {
    slug: 'overview',
    labels: block('Overview (intro)', 'Přehled (úvod)'),
    fields: [
      { name: 'required', type: 'checkbox', label: label('Required by HR', 'Povinné od HR') },
      text('title', label('Title', 'Název')),
      textarea('intro', label('Introduction', 'Úvod')),
      array(
        'phases',
        label('Phases', 'Fáze'),
        [
          icon(),
          accent,
          text('eyebrow', label('When', 'Kdy')),
          text('title', label('Title', 'Název')),
        ],
        0,
      ),
      {
        name: 'source',
        type: 'group',
        label: label('Source material (optional)', 'Zdrojový materiál (nepovinné)'),
        fields: [
          text('name', label('Name', 'Název'), false),
          text('meta', label('Details', 'Podrobnosti'), false),
          { name: 'href', type: 'text', validate: validLinkUrl, label: label('Link', 'Odkaz') },
        ],
      },
    ],
  },
  {
    slug: 'video',
    labels: block('Video', 'Video'),
    fields: [
      text('title', label('Title', 'Název')),
      textarea('description', label('Description', 'Popis')),
      {
        name: 'video',
        type: 'upload',
        relationTo: 'media',
        localized: true,
        // Required in English only; other languages fall back to it.
        validate: (value: unknown, { req }: { req: { locale?: string | null } }) =>
          Boolean(value) || req.locale !== defaultLocale || 'Add a video.',
        label: label('Video', 'Video'),
        filterOptions: { mimeType: { in: ['video/mp4', 'video/webm'] } },
      },
      {
        name: 'poster',
        type: 'upload',
        relationTo: 'media',
        localized: true,
        label: label('Cover image', 'Úvodní obrázek'),
        filterOptions: { mimeType: { in: ['image/png', 'image/jpeg', 'image/webp'] } },
      },
    ],
  },
  {
    slug: 'content',
    labels: block('Reading', 'Čtení'),
    fields: [
      {
        name: 'topic',
        type: 'text',
        required: true,
        validate: validateSlug,
        label: label('Topic key', 'Klíč tématu'),
        admin: {
          description: label(
            'Short key such as "limits". Recap questions use it to send learners back here.',
            'Krátký klíč, např. „limits“. Otázky v opakování podle něj vracejí sem.',
          ),
        },
      },
      text('title', label('Title', 'Název')),
      textarea('intro', label('Introduction', 'Úvod'), false),
      {
        name: 'sections',
        type: 'blocks',
        label: label('Page sections', 'Části stránky'),
        blocks: sections,
      },
      text('source', label('Source note', 'Poznámka o zdroji'), false),
    ],
  },
  {
    slug: 'singleChoice',
    labels: block('Multiple choice', 'Výběr z možností'),
    fields: choiceFields,
  },
  { slug: 'trueFalse', labels: block('True or false', 'Pravda, nebo ne'), fields: trueFalseFields },
  {
    slug: 'matchPairs',
    labels: block('Matching', 'Přiřazování'),
    fields: [
      text('prompt', label('Task', 'Zadání')),
      array(
        'pairs',
        label(
          'Correct pairs (the player mixes the right side)',
          'Správné dvojice (pravá strana se promíchá)',
        ),
        [text('left', label('Left', 'Vlevo')), text('right', label('Right', 'Vpravo'))],
        2,
      ),
      explanation,
    ],
  },
  {
    slug: 'sortGroups',
    labels: block('Sorting into groups', 'Třídění do skupin'),
    fields: [
      text('prompt', label('Task', 'Zadání')),
      text('hint', label('Hint', 'Nápověda')),
      array(
        'groups',
        label(
          'Groups with the items that belong in them (the player mixes the items)',
          'Skupiny s položkami, které do nich patří (položky se promíchají)',
        ),
        [
          text('label', label('Group name', 'Název skupiny')),
          array('items', label('Items', 'Položky'), [text('label', label('Item', 'Položka'))]),
        ],
        2,
      ),
      explanation,
    ],
  },
  {
    slug: 'recap',
    labels: block('Final recap', 'Závěrečné opakování'),
    fields: [
      {
        name: 'questions',
        type: 'blocks',
        minRows: 1,
        required: true,
        label: label('Questions (all must be correct)', 'Otázky (všechny musí být správně)'),
        blocks: [
          {
            slug: 'recapChoice',
            labels: block('Multiple choice', 'Výběr z možností'),
            fields: [...choiceFields, reviewTopic],
          },
          {
            slug: 'recapTrueFalse',
            labels: block('True or false', 'Pravda, nebo ne'),
            fields: [...trueFalseFields, reviewTopic],
          },
        ],
      },
    ],
  },
]

export const Lessons: CollectionConfig = {
  slug: 'lessons',
  labels: {
    singular: label('Lesson', 'Lekce'),
    plural: label('Lessons', 'Lekce'),
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'unit', 'slug', 'updatedAt'],
    // "Preview" button that opens the saved lesson in the learner app.
    preview: (doc) => (doc?.slug || doc?.id ? `/lessons/${doc.slug ?? doc.id}` : null),
  },
  access: { read: isSignedIn, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    text('title', label('Title', 'Název')),
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      validate: validateSlug,
      label: label('Slug', 'Identifikátor'),
      admin: {
        position: 'sidebar',
        description: label(
          'Gives the lesson the address /lessons/<slug>.',
          'Lekce bude na adrese /lessons/<identifikátor>.',
        ),
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: label('Steps', 'Kroky'),
          description: label(
            'Learners see these in order. The result screen is added automatically.',
            'Studující je uvidí v tomto pořadí. Obrazovka s výsledkem se přidá sama.',
          ),
          fields: [
            {
              name: 'steps',
              type: 'blocks',
              required: true,
              minRows: 1,
              labels: { singular: label('Step', 'Krok'), plural: label('Steps', 'Kroky') },
              label: label('Steps', 'Kroky'),
              admin: { initCollapsed: true },
              blocks: steps,
            },
          ],
        },
        {
          label: label('Settings and rewards', 'Nastavení a odměny'),
          fields: [
            text('unit', label('Unit', 'Celek')),
            {
              name: 'minutes',
              type: 'number',
              min: 1,
              defaultValue: 5,
              required: true,
              label: label('Length in minutes', 'Délka v minutách'),
            },
            {
              name: 'xpPerCorrect',
              type: 'number',
              min: 0,
              defaultValue: 5,
              required: true,
              label: label('XP per correct answer', 'XP za správnou odpověď'),
            },
            {
              name: 'xpForCompletion',
              type: 'number',
              min: 0,
              defaultValue: 10,
              required: true,
              label: label('XP for finishing', 'XP za dokončení'),
            },
            {
              name: 'skippable',
              type: 'checkbox',
              label: label('Practice questions can be skipped', 'Cvičné otázky lze přeskočit'),
            },
            text('disclaimer', label('Footer note on reading steps', 'Poznámka pod čtením'), false),
            array(
              'unlocked',
              label('Tasks shown on the result screen', 'Úkoly na obrazovce s výsledkem'),
              [
                text('title', label('Task', 'Úkol')),
                {
                  name: 'dueInDays',
                  type: 'number',
                  min: 0,
                  required: true,
                  label: label('Due in days', 'Termín za (dní)'),
                },
              ],
              0,
            ),
          ],
        },
      ],
    },
  ],
}
