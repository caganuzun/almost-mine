import { guessFromVision } from '../vision';

describe('guessFromVision', () => {
  it('uses the Apple model guess when there is one', () => {
    expect(
      guessFromVision({
        labels: [{ text: 'shoes', confidence: 0.9 }],
        guess: { name: ' White leather sneakers ', brand: '', kind: 'Sneakers', about: 'Low-top sneakers.' },
      }),
    ).toEqual({ name: 'White leather sneakers', kind: 'Sneakers', about: 'Low-top sneakers.' });
  });

  it('skips colors, materials and scenes and tidies the label', () => {
    expect(
      guessFromVision({
        labels: [
          { text: 'White', confidence: 0.95 },
          { text: 'Leather', confidence: 0.9 },
          { text: 'running_shoe', confidence: 0.7 },
          { text: 'Bag', confidence: 0.6 },
        ],
      }),
    ).toEqual({ name: 'Running shoe', kind: 'Running shoe' });
  });

  it('gives nothing when unsure', () => {
    expect(guessFromVision({ labels: [{ text: 'Room', confidence: 0.9 }, { text: 'Lamp', confidence: 0.1 }] })).toEqual({});
    expect(guessFromVision(null)).toEqual({});
    expect(guessFromVision({ guess: { name: '', kind: '  ' } })).toEqual({});
  });
});
