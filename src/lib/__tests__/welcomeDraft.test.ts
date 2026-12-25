import { packWelcomeDraft, readWelcomeDraft, type WelcomeDraft } from '../welcomeDraft';

const draft: WelcomeDraft = {
  step: 2,
  item: { name: 'Shoes', price: '120', link: '', imageUri: 'file:///a.jpg' },
  pay: '18',
  skipped: false,
};

describe('welcome draft', () => {
  it('comes back as it was left', () => expect(readWelcomeDraft(packWelcomeDraft(draft, true), 3)).toEqual(draft));
  it('leaves out a photo that will not be there next time', () => {
    const back = readWelcomeDraft(packWelcomeDraft(draft, false), 3);
    expect(back?.item.name).toBe('Shoes');
    expect(back?.item.imageUri).toBeUndefined();
  });
  it('starts fresh on missing or broken content', () => {
    for (const raw of [
      null,
      '',
      '{',
      'null',
      '{}',
      packWelcomeDraft({ ...draft, step: 9 }, true),
    ])
      expect(readWelcomeDraft(raw, 3)).toBeNull();
  });
});
