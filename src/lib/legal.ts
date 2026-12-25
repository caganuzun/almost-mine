// In-app copies of the privacy policy, terms and help. Plain data so tests can check them
// and the store listing can link to the same words later.

import { SUPPORT_EMAIL } from './appInfo';

export type Section = { title: string; body: string };

export const LEGAL_UPDATED = 'December 25, 2026';

export const PRIVACY: Section[] = [
  {
    title: 'The short version',
    body: 'Almost Mine keeps your list, pay, shifts and spends on your phone. If you sign in, a copy is backed up to your account so it can come back on a new phone. We don\u2019t sell data, and there are no ads or trackers in the app.',
  },
  {
    title: 'What the app stores',
    body: 'Your hourly pay, the share you set for wants, your pay day and what you say you put aside, the things on your list (name, price, photo, link and details), your shifts, spends, skips and what you bought. All of it is saved in the app\u2019s own storage on this device.',
  },
  {
    title: 'Your account',
    body: 'Signing in is optional. If you sign in with Apple, Google or an email link, we keep your email address and a backup copy of the data above, including your item photos, with our hosting provider, Supabase, in the United States. It is private to your account: other users can\u2019t see it. If you use Sign in with Apple and hide your email, we only see Apple\u2019s relay address.',
  },
  {
    title: 'Photos',
    body: 'When you pick a photo, the app copies it into its own folder so it keeps working if you delete the original. If the app guesses what\u2019s in the photo, it does that on your phone with the system\u2019s built-in tools. Without an account, photos are not uploaded. If you sign in, a smaller copy of each photo on your list or in your history is backed up to your private folder, so it can come back on another device. When you remove an item or change its photo, the old copy is removed from the backup the next time the app syncs.',
  },
  {
    title: 'Product links',
    body: 'When you paste a product link, your phone opens that page directly to read its name, price and picture. The store you link to can see that request, just like when you visit it in a browser.',
  },
  {
    title: 'Notifications and widget',
    body: 'Notifications are scheduled on your phone. The home screen widget reads the next item from a shared space on your phone. Nothing goes through our servers.',
  },
  {
    title: 'Subscriptions',
    body: 'If you subscribe to Almost Mine Plus, payment is handled by the App Store or Google Play. We never see your card details.',
  },
  {
    title: 'Your choices',
    body: 'You can download a copy of your data or erase all of it at any time in Settings. Deleting the app deletes its data from your phone. If you signed in, Delete account in Settings removes your account and its backup, photos included, for good.',
  },
  {
    title: 'Children',
    body: 'Almost Mine is not made for children under 13, and we don\u2019t knowingly collect anything from them.',
  },
  {
    title: 'Changes',
    body: 'If this policy changes, the app will show the new version here with a new date.',
  },
  {
    title: 'Contact',
    body: `Questions about your data? Write to ${SUPPORT_EMAIL}.`,
  },
];

export const TERMS: Section[] = [
  {
    title: 'What Almost Mine is',
    body: 'Almost Mine helps you see how close you are to the things you want, based on what you tell it. It is not a bank or a wallet. It doesn\u2019t hold, move or invest money.',
  },
  {
    title: 'Not financial advice',
    body: 'The numbers are estimates from the pay, shares and spends you enter. They are not financial, tax or legal advice. Check the real numbers before you buy something.',
  },
  {
    title: 'Your content',
    body: 'Photos, names and links you add stay yours. Only add things you have the right to use.',
  },
  {
    title: 'Almost Mine Plus',
    body: 'Plus is an optional monthly subscription. The price is shown before you pay. It renews each month until you cancel, and you can cancel any time in your App Store or Google Play account settings.',
  },
  {
    title: 'No guarantees',
    body: 'We work hard to keep the app correct and running, but it is provided as is. Your data lives on your phone, so a lost or reset phone can mean lost data. Use Download my data to keep a copy.',
  },
  {
    title: 'Changes',
    body: 'We may update these terms. The app will show the new version here with a new date.',
  },
];

export const FAQ: Section[] = [
  {
    title: 'How does my item fill up?',
    body: 'While a shift runs, your share for wants is added every second. That money goes to the first item on your list. When it\u2019s full, the rest flows to the next one.',
  },
  {
    title: 'What is the share for wants?',
    body: 'The part of your pay you\u2019re happy to spend on fun things. Rent and bills come out of the rest. You can change it any time under Your pay.',
  },
  {
    title: 'I forgot to start a shift.',
    body: 'No problem. Open History, tap Add work I did before and enter how long you worked.',
  },
  {
    title: 'What do I spent and I saved do?',
    body: 'I spent takes money off your list, so your progress stays honest. I saved does the opposite: the price of something you didn\u2019t buy goes to your list. Made a mistake? Tap it in History to delete it.',
  },
  {
    title: 'How do I change the order?',
    body: 'Tap a picture on the home screen to open it, then tap Fill first or Later. Money always goes to the first one.',
  },
  {
    title: 'Does Almost Mine move my money?',
    body: 'No. It only does the math. Your money stays in your own bank account.',
  },
  {
    title: 'What happens on pay day?',
    body: 'The home screen says how much to put aside, for example in a savings account. Tap I did it when you have. If you skip it, the amount waits for the next pay day. Change the day in Settings under Pay day.',
  },
  {
    title: 'Is my data backed up?',
    body: 'If you sign in, yes: your list, photos, pay and history are backed up to your account and come back when you sign in on a new phone. Without an account, everything is on this phone only; use Download my data in Settings to save a copy. On the website, an iPhone can erase a list you haven\u2019t opened for a week, so sign in to keep it.',
  },
];
