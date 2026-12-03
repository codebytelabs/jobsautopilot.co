import { describe, expect, it } from 'vitest';
import { classifyInboundEmail, type InboundEmailClass } from '../src/classifier';

type Fixture = { subject: string; body: string; domain?: string; expect: InboundEmailClass };

const FIXTURES: Fixture[] = [
  {
    subject: 'Greenhouse — Application received',
    body: 'Thank you for applying to Acme Corp via Greenhouse. We received your application.',
    domain: 'greenhouse.io',
    expect: 'applied_confirmed',
  },
  {
    subject: 'Lever — Interview availability',
    body: 'Please use Lever to schedule an interview with our engineering team.',
    domain: 'lever.co',
    expect: 'interview',
  },
  {
    subject: 'Ashby — Complete your assessment',
    body: 'Your Ashby profile includes an online skills assessment and take-home exercise.',
    domain: 'ashbyhq.com',
    expect: 'assessment',
  },
  {
    subject: 'Workday — Application update',
    body: 'Unfortunately, we have decided to pursue other candidates for this Workday req.',
    domain: 'workday.com',
    expect: 'rejected',
  },
  {
    subject: 'Re: your application',
    body: 'We would like to schedule an interview at your earliest convenience.',
    expect: 'interview',
  },
  {
    subject: 'Phone screen',
    body: 'Our recruiter would like to book a screening call with you.',
    expect: 'screening',
  },
  {
    subject: 'Offer letter attached',
    body: 'We are pleased to extend an offer of employment with a compensation package.',
    expect: 'offer',
  },
  {
    subject: 'Update',
    body: 'Regret to inform you that we are not moving forward with your candidacy.',
    expect: 'rejected',
  },
  {
    subject: 'Thanks for applying',
    body: 'Your application was successfully submitted to our team.',
    expect: 'applied_confirmed',
  },
  {
    subject: 'Next step',
    body: 'Please complete the HackerRank skills test within five business days.',
    expect: 'assessment',
  },
  {
    subject: 'Acme — Follow up',
    body: 'We are conducting an initial review and a recruiter will reach out soon.',
    expect: 'screening',
  },
  {
    subject: 'Video interview',
    body: 'Join the calendar invite for a video interview with the hiring manager.',
    expect: 'interview',
  },
  {
    subject: 'Status',
    body: 'You were not selected to continue in the process. Thank you for your interest.',
    expect: 'rejected',
  },
  {
    subject: 'Application confirmation',
    body: 'We received your application and will review it shortly.',
    expect: 'applied_confirmed',
  },
  {
    subject: 'Codility',
    body: 'The next step is a technical assessment on Codility.',
    expect: 'assessment',
  },
  {
    subject: 'Congrats',
    body: 'Please review the attached offer letter and let us know if you accept this offer.',
    expect: 'offer',
  },
  {
    subject: 'Hiring process',
    body: 'Next steps in our process include a phone screen with talent acquisition.',
    expect: 'screening',
  },
  {
    subject: 'Invitation',
    body: 'We would love to speak with our team about your background.',
    expect: 'interview',
  },
  {
    subject: 'Thank you',
    body: 'Thank you for applying to the Senior Engineer role.',
    expect: 'applied_confirmed',
  },
  {
    subject: 'Closing the loop',
    body: 'We will not be proceeding with your application at this time.',
    expect: 'rejected',
  },
];

describe('classifyInboundEmail', () => {
  it('classifies ATS fixture samples with >=95% accuracy', () => {
    let correct = 0;
    for (const fixture of FIXTURES) {
      const label = classifyInboundEmail({
        subject: fixture.subject,
        body_text: fixture.body,
        from_domain: fixture.domain,
      });
      if (label === fixture.expect) correct += 1;
    }
    const accuracy = correct / FIXTURES.length;
    expect(accuracy).toBeGreaterThanOrEqual(0.95);
    expect(correct).toBe(FIXTURES.length);
  });

  it('returns null when no rule matches', () => {
    expect(
      classifyInboundEmail({ subject: 'Lunch menu', body_text: 'Cafeteria options for Friday.' }),
    ).toBeNull();
  });
});