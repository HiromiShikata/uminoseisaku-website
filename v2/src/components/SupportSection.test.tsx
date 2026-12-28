import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SupportSection } from './SupportSection';

const plans = [
  {
    title: 'Plan A',
    description: 'Description A',
    steps: ['Step 1'],
    notes: null,
  },
];

describe('SupportSection', () => {
  it('renders plan cards without a PayPal form', () => {
    render(<SupportSection sectionTitle="Support" plans={plans} />);

    const forms = document.querySelectorAll(
      'form[action="https://www.paypal.com/cgi-bin/webscr"]',
    );
    expect(forms).toHaveLength(0);
  });

  it('renders plan title and description', () => {
    render(<SupportSection sectionTitle="Support" plans={plans} />);

    expect(screen.getByText('Plan A')).toBeInTheDocument();
    expect(screen.getByText('Description A')).toBeInTheDocument();
  });
});
