export type InboundEmailClass =
  | 'applied_confirmed'
  | 'screening'
  | 'assessment'
  | 'interview'
  | 'offer'
  | 'rejected';

export type ClassifyInput = {
  subject: string;
  body_text: string;
  from_domain?: string;
};

type Rule = { label: InboundEmailClass; patterns: RegExp[] };

const RULES: readonly Rule[] = [
  {
    label: 'rejected',
    patterns: [
      /\bnot (?:be )?moving forward\b/i,
      /\bunfortunately\b/i,
      /\bregret to inform\b/i,
      /\bnot selected\b/i,
      /\bdecided to (?:pursue|move forward with) other\b/i,
      /\bwill not be proceeding\b/i,
    ],
  },
  {
    label: 'offer',
    patterns: [
      /\boffer (?:letter|of employment)\b/i,
      /\bpleased to extend\b/i,
      /\bcompensation package\b/i,
      /\baccept (?:this )?offer\b/i,
    ],
  },
  {
    label: 'interview',
    patterns: [
      /\bschedule (?:a |an )?interview\b/i,
      /\binterview (?:invitation|availability)\b/i,
      /\bcalendar invite\b/i,
      /\bspeak with (?:our |the )?team\b/i,
      /\bvideo interview\b/i,
    ],
  },
  {
    label: 'assessment',
    patterns: [
      /\b(?:take[- ]home|technical) assessment\b/i,
      /\bcodility\b/i,
      /\bhacker\s?rank\b/i,
      /\bskills? (?:test|assessment)\b/i,
      /\bonline (?:test|evaluation)\b/i,
    ],
  },
  {
    label: 'screening',
    patterns: [
      /\bphone screen\b/i,
      /\brecruiter\b/i,
      /\binitial review\b/i,
      /\bscreening (?:call|step)\b/i,
      /\bnext steps in (?:our )?process\b/i,
    ],
  },
  {
    label: 'applied_confirmed',
    patterns: [
      /\bthank you for applying\b/i,
      /\bapplication (?:received|submitted)\b/i,
      /\bwe received your application\b/i,
      /\bsuccessfully (?:applied|submitted)\b/i,
    ],
  },
];

export function classifyInboundEmail(input: ClassifyInput): InboundEmailClass | null {
  const haystack = `${input.subject}\n${input.body_text}\n${input.from_domain ?? ''}`;
  for (const rule of RULES) {
    if (rule.patterns.some((pattern) => pattern.test(haystack))) return rule.label;
  }
  return null;
}