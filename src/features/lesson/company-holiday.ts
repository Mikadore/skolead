/**
 * "Company-wide holiday" lesson, based on the onboarding deck that the
 * knowledge base article "Prepare for a team shutdown" also summarises.
 */
import type { Lesson, Localized } from './types'

const bySpring: Localized = { en: 'By end of Q1 / start of Q2', cs: 'Do konce Q1 / začátku Q2' }
const finalWeek: Localized = { en: 'Final week before', cs: 'Poslední týden předem' }
const firstDays: Localized = { en: 'First days back', cs: 'První dny po návratu' }
const source = (slide: number): Localized => ({
  en: `Source: Company-wide holiday deck, slide ${slide}`,
  cs: `Zdroj: prezentace Celozávodní dovolená, snímek ${slide}`,
})

export const companyHoliday: Lesson = {
  title: { en: 'Company-wide holiday', cs: 'Celozávodní dovolená' },
  unit: { en: 'Unit 1: People & team', cs: 'Lekce 1: Lidé a tým' },
  minutes: 6,
  xpPerCorrect: 5,
  xpForCompletion: 10,
  skippable: false,
  resultInProgress: false,
  unlocked: [
    {
      title: {
        en: 'Enter your team’s vacation plans in the HR system',
        cs: 'Zadejte plány dovolených týmu do HR systému',
      },
      dueInDays: 30,
    },
    {
      title: { en: 'Name the on-call people', cs: 'Určete lidi na pohotovosti' },
      dueInDays: 30,
    },
    {
      title: {
        en: 'Arrange site access for external contractors',
        cs: 'Zajistěte přístup do areálu pro externí dodavatele',
      },
      dueInDays: 45,
    },
  ],
  steps: [
    {
      kind: 'overview',
      required: true,
      title: {
        en: 'Getting your team ready for the Company-wide holiday',
        cs: 'Připravte tým na celozávodní dovolenou',
      },
      intro: {
        en: 'Every summer the whole company takes its holiday at the same time. As a leader, you plan for it early, close down safely and get your team back up to speed.',
        cs: 'Každé léto si celá firma bere dovolenou ve stejnou dobu. Jako vedoucí ji plánujete včas, bezpečně uzavřete provoz a pomůžete týmu rychle se rozjet.',
      },
      phases: [
        {
          icon: 'calendar',
          accent: 'blue',
          eyebrow: { en: 'End of Q1 / start of Q2', cs: 'Konec Q1 / začátek Q2' },
          title: { en: 'Plan capacity', cs: 'Naplánujte kapacity' },
        },
        {
          icon: 'shield',
          accent: 'amber',
          eyebrow: finalWeek,
          title: { en: 'Close down safely', cs: 'Bezpečně uzavřete' },
        },
        {
          icon: 'zap',
          accent: 'green',
          eyebrow: firstDays,
          title: { en: 'Ramp up smoothly', cs: 'Plynule se rozjeďte' },
        },
      ],
      source: {
        name: {
          en: 'Onboarding – Company-wide holiday.pptx',
          cs: 'Onboarding – Celozávodní dovolená.pptx',
        },
        meta: { en: 'Presentation · 2 slides', cs: 'Prezentace · 2 snímky' },
        href: '/knowledge-base/prepare-for-a-team-shutdown',
      },
    },
    {
      kind: 'watch',
      title: { en: 'Vacation basics', cs: 'Základy dovolené' },
      description: {
        en: 'An AI-generated presenter walks through how much vacation people get, who schedules it and how it is planned.',
        cs: 'Prezentátorka vytvořená pomocí AI vysvětluje, kolik dovolené lidé mají, kdo ji určuje a jak se plánuje.',
      },
      video: { src: '/lesson/onboarding.mp4', poster: '/lesson/onboarding-poster.jpg' },
    },
    {
      kind: 'learn',
      topic: 'rules',
      title: { en: 'The rules behind it', cs: 'Pravidla v pozadí' },
      intro: {
        en: 'Two things decide how the Company-wide holiday works: the law and the collective agreement.',
        cs: 'O tom, jak celozávodní dovolená funguje, rozhodují dvě věci: zákon a kolektivní smlouva.',
      },
      cards: [
        {
          mark: { text: '14' },
          accent: 'blue',
          title: { en: '14 days in a row', cs: '14 dní v kuse' },
          body: {
            en: 'Under the Labour Code, at least one part of a person’s vacation must be **14 calendar days in a row** — unless the employee and manager agree otherwise in writing. The summer Company-wide holiday covers this for most people.',
            cs: 'Podle zákoníku práce musí alespoň jedna část dovolené trvat **14 kalendářních dní v kuse** – pokud se zaměstnanec a vedoucí písemně nedohodnou jinak. U většiny lidí to pokryje letní celozávodní dovolená.',
          },
        },
        {
          mark: { icon: 'users' },
          accent: 'violet',
          title: { en: 'Agreed with the KOVO union', cs: 'Dohodnuto s odbory KOVO' },
          body: {
            en: 'The date is **agreed in advance with the KOVO union** through collective bargaining. Managers respect that decision and build their plans around it.',
            cs: 'Termín se **předem dohaduje s odbory KOVO** v kolektivním vyjednávání. Vedoucí toto rozhodnutí respektují a plánují podle něj.',
          },
        },
      ],
      source: source(2),
    },
    {
      kind: 'question',
      question: {
        kind: 'choice',
        id: 'fourteen-days',
        prompt: {
          en: 'Under the Labour Code, how long must at least one part of a person’s vacation be?',
          cs: 'Jak dlouhá musí být podle zákoníku práce alespoň jedna část dovolené?',
        },
        options: [
          { id: 'five', label: { en: '5 working days', cs: '5 pracovních dní' } },
          { id: 'ten', label: { en: '10 calendar days', cs: '10 kalendářních dní' } },
          { id: 'fourteen', label: { en: '14 calendar days', cs: '14 kalendářních dní' } },
          { id: 'twentyOne', label: { en: '21 calendar days', cs: '21 kalendářních dní' } },
        ],
        correct: 'fourteen',
        explanation: {
          en: 'At least one part must be 14 calendar days in a row, unless agreed otherwise in writing.',
          cs: 'Alespoň jedna část musí trvat 14 kalendářních dní v kuse, pokud se písemně nedohodnete jinak.',
        },
      },
    },
    {
      kind: 'learn',
      topic: 'capacity',
      title: { en: 'Plan capacity early', cs: 'Plánujte kapacity včas' },
      intro: {
        en: 'Finish these **by the end of Q1 / beginning of Q2**.',
        cs: 'Tohle dokončete **do konce Q1 / začátku Q2**.',
      },
      list: [
        {
          mark: { icon: 'calendar' },
          accent: 'blue',
          title: { en: 'Vacation plans', cs: 'Plány dovolených' },
          body: {
            en: 'Enter your team’s plans into the HR systems on time, and check that everyone has enough leave balance to cover the whole holiday.',
            cs: 'Včas zadejte plány týmu do HR systémů a ověřte, že každý má dost dovolené na celé období.',
          },
        },
        {
          mark: { icon: 'phone' },
          accent: 'amber',
          title: { en: 'On-call duty', cs: 'Pohotovost' },
          body: {
            en: 'Name the key people who stay reachable for emergencies — for example technical, IT or logistics issues.',
            cs: 'Určete klíčové lidi, kteří zůstanou k zastižení pro mimořádné situace – třeba technické, IT nebo logistické.',
          },
        },
        {
          mark: { icon: 'lock' },
          accent: 'violet',
          title: { en: 'External contractors', cs: 'Externí dodavatelé' },
          body: {
            en: 'If your team manages contractors, arrange all site access permissions and approvals in advance.',
            cs: 'Pokud váš tým řídí dodavatele, zajistěte všechna povolení ke vstupu a schválení předem.',
          },
        },
      ],
      callout: {
        en: 'When you pass this lesson, these three go straight into your timeline with deadlines.',
        cs: 'Až lekci splníte, tyto tři úkoly se i s termíny objeví ve vaší časové ose.',
      },
      source: source(2),
    },
    {
      kind: 'learn',
      topic: 'shutdown',
      title: {
        en: 'Close down safely, restart smoothly',
        cs: 'Bezpečně uzavřete, plynule se vraťte',
      },
      columns: [
        {
          icon: 'shield',
          accent: 'amber',
          title: { en: 'Final week before you leave', cs: 'Poslední týden před odchodem' },
          items: [
            {
              title: { en: 'Clean desk & safety', cs: 'Čistý stůl a bezpečnost' },
              body: {
                en: 'Tidy the workplace by 5S, switch off equipment you don’t need, and lock away sensitive documents and data.',
                cs: 'Ukliďte pracoviště podle 5S, vypněte nepotřebná zařízení a zamkněte citlivé dokumenty a data.',
              },
            },
            {
              title: { en: 'Handover', cs: 'Předání práce' },
              body: {
                en: 'Hand unfinished tasks clearly to the colleagues on on-call duty or to partner departments.',
                cs: 'Nedokončené úkoly jasně předejte kolegům na pohotovosti nebo partnerským oddělením.',
              },
            },
            {
              title: { en: 'Deputies & Out-of-Office', cs: 'Zástupci a nepřítomnost' },
              body: {
                en: 'Set Out-of-Office in Outlook and Teams with your deputy’s contacts or the emergency line.',
                cs: 'Nastavte v Outlooku a Teams automatickou odpověď s kontaktem na zástupce nebo nouzovou linku.',
              },
            },
          ],
        },
        {
          icon: 'zap',
          accent: 'green',
          title: { en: 'When you come back', cs: 'Po návratu' },
          items: [
            {
              title: { en: 'Ramp-up', cs: 'Rozjezd' },
              body: {
                en: 'The first 2–3 days back are critical. Don’t schedule major strategic meetings then.',
                cs: 'První 2–3 dny po návratu jsou klíčové. Neplánujte na ně velké strategické porady.',
              },
            },
            {
              title: { en: 'Welcome-back check-in', cs: 'Úvodní porada po návratu' },
              body: {
                en: 'A short morning meeting on day one: is everyone back safely, what happened during the shutdown, what are the priorities?',
                cs: 'Krátká ranní porada první den: jsou všichni v pořádku zpět, co se během odstávky stalo, jaké jsou priority?',
              },
            },
            {
              title: { en: 'Review new topics', cs: 'Projděte nová témata' },
              body: {
                en: 'Go through incidents and requests that came up, or were handled, during the holiday.',
                cs: 'Projděte incidenty a požadavky, které během dovolené vznikly nebo se řešily.',
              },
            },
          ],
        },
      ],
      source: source(3),
    },
    {
      kind: 'question',
      question: {
        kind: 'sort',
        id: 'sort-tasks',
        prompt: { en: 'When does each task happen?', cs: 'Kdy který úkol přichází na řadu?' },
        hint: {
          en: 'Tap a task, then tap when it happens.',
          cs: 'Klepněte na úkol a pak na to, kdy se dělá.',
        },
        items: [
          {
            id: 'plans',
            label: {
              en: 'Enter vacation plans in the HR system',
              cs: 'Zadat plány dovolených do HR systému',
            },
          },
          {
            id: 'ooo',
            label: {
              en: 'Set Out-of-Office with your deputy',
              cs: 'Nastavit nepřítomnost se zástupcem',
            },
          },
          {
            id: 'welcome',
            label: {
              en: 'Welcome-back check-in with the team',
              cs: 'Úvodní porada s týmem po návratu',
            },
          },
          {
            id: 'oncall',
            label: { en: 'Name the on-call people', cs: 'Určit lidi na pohotovosti' },
          },
          {
            id: 'handover',
            label: { en: 'Hand over unfinished tasks', cs: 'Předat nedokončené úkoly' },
          },
          {
            id: 'incidents',
            label: {
              en: 'Review incidents from the holiday',
              cs: 'Projít incidenty z dovolené',
            },
          },
        ],
        buckets: [
          { id: 'spring', label: bySpring },
          { id: 'final', label: finalWeek },
          { id: 'back', label: firstDays },
        ],
        placement: {
          plans: 'spring',
          oncall: 'spring',
          ooo: 'final',
          handover: 'final',
          welcome: 'back',
          incidents: 'back',
        },
        explanation: {
          en: 'Plan early (vacation plans, on-call), close down in the final week (handover, Out-of-Office), then check in and review when you are back.',
          cs: 'Plánujte včas (dovolené, pohotovost), v posledním týdnu uzavřete (předání, nepřítomnost) a po návratu se sejděte a projděte, co se stalo.',
        },
      },
    },
    {
      kind: 'recap',
      questions: [
        {
          kind: 'choice',
          id: 'who-sets-date',
          prompt: {
            en: 'Who sets the date of the Company-wide holiday?',
            cs: 'Kdo určuje termín celozávodní dovolené?',
          },
          options: [
            {
              id: 'manager',
              label: { en: 'Each manager, for their own team', cs: 'Každý vedoucí pro svůj tým' },
            },
            { id: 'hr', label: { en: 'HR, on its own', cs: 'HR samo' } },
            {
              id: 'kovo',
              label: {
                en: 'It is agreed in advance with the KOVO union',
                cs: 'Dohaduje se předem s odbory KOVO',
              },
            },
            { id: 'vote', label: { en: 'The team votes on it', cs: 'Tým o něm hlasuje' } },
          ],
          correct: 'kovo',
          explanation: {
            en: 'The date is agreed in advance with the KOVO union through collective bargaining.',
            cs: 'Termín se předem dohaduje s odbory KOVO v kolektivním vyjednávání.',
          },
          review: 'rules',
        },
        {
          kind: 'trueFalse',
          id: 'fourteen-written',
          statement: {
            en: 'the 14-day rule can be changed only by a written agreement between employee and manager.',
            cs: 'pravidlo 14 dní lze změnit jen písemnou dohodou zaměstnance a vedoucího.',
          },
          correct: true,
          explanation: {
            en: 'Right: 14 calendar days in a row, unless both agree otherwise in writing.',
            cs: 'Ano: 14 kalendářních dní v kuse, pokud se obě strany písemně nedohodnou jinak.',
          },
          review: 'rules',
        },
        {
          kind: 'choice',
          id: 'plans-deadline',
          prompt: {
            en: 'By when should your team’s vacation plans be in the HR system?',
            cs: 'Do kdy mají být plány dovolených týmu v HR systému?',
          },
          options: [
            { id: 'spring', label: bySpring },
            { id: 'final', label: { en: 'In the final week before', cs: 'V posledním týdnu' } },
            {
              id: 'back',
              label: { en: 'On the first day back', cs: 'První den po návratu' },
            },
          ],
          correct: 'spring',
          explanation: {
            en: 'Capacity is planned by the end of Q1 / beginning of Q2.',
            cs: 'Kapacity se plánují do konce Q1 / začátku Q2.',
          },
          review: 'capacity',
        },
        {
          kind: 'trueFalse',
          id: 'strategy-meeting',
          statement: {
            en: 'the first day back is a good time for a major strategy meeting.',
            cs: 'první den po návratu je vhodný na velkou strategickou poradu.',
          },
          correct: false,
          explanation: {
            en: 'The first 2–3 days are for ramping up. Keep big strategy meetings for later.',
            cs: 'První 2–3 dny slouží k rozjezdu. Velké strategické porady nechte na později.',
          },
          review: 'shutdown',
        },
        {
          kind: 'choice',
          id: 'before-leaving',
          prompt: {
            en: 'What do you set up in Outlook and Teams before you leave?',
            cs: 'Co nastavíte v Outlooku a Teams před odchodem?',
          },
          options: [
            {
              id: 'ooo',
              label: {
                en: 'Out-of-Office with your deputy’s contacts',
                cs: 'Automatickou odpověď s kontaktem na zástupce',
              },
            },
            {
              id: 'forward',
              label: { en: 'Forward all mail to HR', cs: 'Přeposílání veškeré pošty na HR' },
            },
            { id: 'nothing', label: { en: 'Nothing', cs: 'Nic' } },
          ],
          correct: 'ooo',
          explanation: {
            en: 'Out-of-Office with your deputy or the emergency line tells people where to go.',
            cs: 'Automatická odpověď se zástupcem nebo nouzovou linkou lidem řekne, na koho se obrátit.',
          },
          review: 'shutdown',
        },
      ],
    },
    { kind: 'result' },
  ],
}
