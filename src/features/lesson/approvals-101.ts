/** "Approvals 101" demo lesson. Sample content: the limits are not real Škoda limits. */
import type { Lesson, Localized } from './types'

const you: Localized = { en: 'You', cs: 'Vy' }
const departmentHead: Localized = { en: 'Your department head', cs: 'Vedoucí vašeho oddělení' }
const plantManagement: Localized = { en: 'Plant management', cs: 'Vedení závodu' }
const purchasing: Localized = { en: 'Purchasing department', cs: 'Oddělení nákupu' }

export const approvals101: Lesson = {
  title: { en: 'Approvals 101', cs: 'Schvalování 101' },
  unit: { en: 'Unit 2: Processes & tools', cs: 'Lekce 2: Procesy a nástroje' },
  xpPerCorrect: 5,
  xpForCompletion: 5,
  skippable: true,
  resultInProgress: true,
  unlocked: [
    {
      title: {
        en: 'Approve your first purchase request',
        cs: 'Schvalte svůj první nákupní požadavek',
      },
      dueInDays: 7,
    },
  ],
  steps: [
    {
      kind: 'learn',
      topic: 'limits',
      title: { en: 'Who signs what', cs: 'Kdo co podepisuje' },
      intro: {
        en: 'Every purchase request in SAP is routed to an approver based on its value.',
        cs: 'Každý nákupní požadavek v SAP putuje ke schvalovateli podle své hodnoty.',
      },
      limits: [
        {
          range: { en: 'Up to €5,000', cs: 'Do 5 000 €' },
          who: you,
          note: { en: 'Approve directly in SAP', cs: 'Schvalujete přímo v SAP' },
          highlight: true,
        },
        {
          range: { en: '€5,000 – €25,000', cs: '5 000 – 25 000 €' },
          who: departmentHead,
          note: { en: 'You review first, then forward', cs: 'Nejdřív zkontrolujete, pak předáte' },
        },
        {
          range: { en: 'Over €25,000', cs: 'Nad 25 000 €' },
          who: plantManagement,
          note: { en: 'Plus a check by purchasing', cs: 'Navíc kontrola oddělením nákupu' },
        },
      ],
      tip: {
        en: 'Tip: attach a quote to every request. Without one, it gets sent back.',
        cs: 'Tip: ke každému požadavku přiložte nabídku. Bez ní se vrátí zpět.',
      },
    },
    {
      kind: 'question',
      question: {
        kind: 'choice',
        id: 'tool-kit',
        prompt: {
          en: 'A team member needs a new tool kit for €3,200. Who approves it?',
          cs: 'Člen týmu potřebuje novou sadu nářadí za 3 200 €. Kdo ji schvaluje?',
        },
        options: [
          { id: 'you', label: { en: 'You, directly in SAP', cs: 'Vy, přímo v SAP' } },
          { id: 'head', label: departmentHead },
          { id: 'plant', label: plantManagement },
          { id: 'purchasing', label: purchasing },
        ],
        correct: 'you',
        explanation: {
          en: 'Anything up to €5,000 you can approve yourself in SAP.',
          cs: 'Cokoli do 5 000 € můžete schválit sami v SAP.',
        },
      },
    },
    {
      kind: 'question',
      question: {
        kind: 'match',
        id: 'match-approvers',
        prompt: {
          en: 'Match each request to the person who approves it',
          cs: 'Přiřaďte ke každému požadavku toho, kdo ho schvaluje',
        },
        left: [
          { id: 'parts', label: { en: '€800 · spare parts', cs: '800 € · náhradní díly' } },
          {
            id: 'conveyor',
            label: { en: '€12,000 · conveyor repair', cs: '12 000 € · oprava dopravníku' },
          },
          {
            id: 'robot',
            label: { en: '€40,000 · new robot cell', cs: '40 000 € · nová robotická buňka' },
          },
        ],
        right: [
          { id: 'plant', label: plantManagement },
          { id: 'you', label: you },
          { id: 'head', label: departmentHead },
        ],
        pairs: { parts: 'you', conveyor: 'head', robot: 'plant' },
        explanation: {
          en: 'Up to €5,000 is yours, up to €25,000 goes to your department head, anything above to plant management.',
          cs: 'Do 5 000 € schvalujete vy, do 25 000 € vedoucí oddělení, nad tuto částku vedení závodu.',
        },
      },
    },
    {
      kind: 'question',
      question: {
        kind: 'choice',
        id: 'eighteen-thousand',
        prompt: {
          en: 'A €18,000 request lands in your SAP inbox. What do you do?',
          cs: 'Do vaší schránky v SAP přijde požadavek za 18 000 €. Co uděláte?',
        },
        options: [
          { id: 'approve', label: { en: 'Approve it yourself', cs: 'Sami ho schválíte' } },
          {
            id: 'forward',
            label: {
              en: 'Review it, then forward it to your department head',
              cs: 'Zkontrolujete ho a předáte vedoucímu oddělení',
            },
          },
          {
            id: 'plant',
            label: {
              en: 'Send it straight to plant management',
              cs: 'Pošlete ho rovnou vedení závodu',
            },
          },
          {
            id: 'split',
            label: { en: 'Split it into four smaller requests', cs: 'Rozdělíte ho na čtyři menší' },
          },
        ],
        correct: 'forward',
        explanation: {
          en: 'Between €5,000 and €25,000 you review first, then forward to your department head.',
          cs: 'Mezi 5 000 a 25 000 € požadavek nejdřív zkontrolujete a pak předáte vedoucímu oddělení.',
        },
      },
    },
    {
      kind: 'learn',
      topic: 'requests',
      title: { en: 'A request that gets approved', cs: 'Požadavek, který projde' },
      intro: {
        en: 'Approvers send back incomplete requests. Check these before you submit.',
        cs: 'Schvalovatelé neúplné požadavky vracejí. Před odesláním zkontrolujte tyto body.',
      },
      checklist: [
        { en: 'Attach a supplier quote.', cs: 'Přiložte nabídku dodavatele.' },
        { en: 'Choose the right cost centre.', cs: 'Zvolte správné nákladové středisko.' },
        {
          en: 'Add one sentence on why it is needed.',
          cs: 'Přidejte jednu větu, proč je to potřeba.',
        },
        {
          en: 'Never split an order to stay under a limit.',
          cs: 'Nikdy nedělte objednávku, abyste se vešli pod limit.',
        },
        {
          en: 'Urgent requests follow the same limits — call the approver instead.',
          cs: 'Urgentní požadavky mají stejné limity – raději schvalovateli zavolejte.',
        },
      ],
    },
    {
      kind: 'recap',
      questions: [
        {
          kind: 'choice',
          id: 'gloves',
          prompt: {
            en: 'Who approves a €900 order of safety gloves?',
            cs: 'Kdo schvaluje objednávku ochranných rukavic za 900 €?',
          },
          options: [
            { id: 'you', label: you },
            { id: 'head', label: departmentHead },
            { id: 'plant', label: plantManagement },
          ],
          correct: 'you',
          explanation: {
            en: 'It is under €5,000, so you approve it in SAP.',
            cs: 'Je to pod 5 000 €, takže ho schválíte v SAP.',
          },
          review: 'limits',
        },
        {
          kind: 'trueFalse',
          id: 'mid-range',
          statement: {
            en: 'requests between €5,000 and €25,000 go straight to plant management.',
            cs: 'požadavky mezi 5 000 a 25 000 € jdou rovnou vedení závodu.',
          },
          correct: false,
          explanation: {
            en: 'They go to your department head, after your review.',
            cs: 'Jdou po vaší kontrole vedoucímu oddělení.',
          },
          review: 'limits',
        },
        {
          kind: 'trueFalse',
          id: 'urgent',
          statement: {
            en: 'if a €6,000 request is urgent, you can approve it yourself.',
            cs: 'pokud je požadavek za 6 000 € urgentní, můžete ho schválit sami.',
          },
          correct: false,
          explanation: {
            en: 'Urgency does not change the limits. Call your department head instead.',
            cs: 'Naléhavost limity nemění. Zavolejte raději vedoucímu oddělení.',
          },
          review: 'requests',
        },
        {
          kind: 'choice',
          id: 'quote',
          prompt: {
            en: 'What should every purchase request include?',
            cs: 'Co by měl obsahovat každý nákupní požadavek?',
          },
          options: [
            { id: 'photo', label: { en: 'A photo of the old part', cs: 'Fotku starého dílu' } },
            { id: 'quote', label: { en: 'A supplier quote', cs: 'Nabídku dodavatele' } },
            {
              id: 'phone',
              label: { en: "Your manager's phone number", cs: 'Telefon na nadřízeného' },
            },
          ],
          correct: 'quote',
          explanation: {
            en: 'Without a quote the request is sent back.',
            cs: 'Bez nabídky se požadavek vrátí zpět.',
          },
          review: 'requests',
        },
        {
          kind: 'trueFalse',
          id: 'split',
          statement: {
            en: 'splitting a €9,000 order into two €4,500 requests saves time.',
            cs: 'rozdělit objednávku za 9 000 € na dva požadavky po 4 500 € ušetří čas.',
          },
          correct: false,
          explanation: {
            en: 'Splitting an order to stay under a limit is not allowed.',
            cs: 'Dělit objednávku, abyste se vešli pod limit, není dovoleno.',
          },
          review: 'requests',
        },
      ],
    },
    { kind: 'result' },
  ],
}
