/** Participant-facing text. Kept short and light: the artwork explains itself. */
export const COPY = {
  title: 'Collective Music',
  consentTitle: 'Help improve this artwork',
  consentBody: 'Totally anonymous: no name, email or account. We only save how the walk went (like where you started, how long it took and how the signal was), never where you are on a map. Your live location is only used during the walk and is cleared when you leave or the session ends.',
  consentLabel: 'Sure, count me in (optional)',
  begin: 'Begin your journey', beginNote: "I'll play some music for you.",
  about: 'We might meet… is a participatory multimedia installation that explores encounters and their possibilities within our everyday journeys.',
  questions: ['What?', 'When?', 'Where?', 'How?'],
  permTitle: 'What this will ask for',
  permIntro: 'After you tap the button below, your phone will ask for a few permissions:',
  perms: [
    ['Location', 'to follow the light as you walk and sense others nearby'],
    ['Motion & orientation', 'so the light can point the way (iPhone asks; Android may not)'],
    ['Sound', 'plays through your phone. Headphones are welcome, and turn the volume up'],
    ['Screen on', 'we keep the screen awake while you walk'],
  ] as [string, string][],
  reassure: 'No tracking, no account, no name or email. Your location is only used while you walk, shown to others only as light, and cleared when you leave. You can decline any prompt, but the walk works best with all of them.',
  /** Which poster opens the page: the OPPOSITE layer's poster (scan poster 1 / layer A → poster 2, and vice versa). */
  posterFor: ['/posters/poster2.jpg', '/posters/poster1.jpg'] as [string, string], waiting: 'The experience has not begun yet.', ended: 'The session has ended.', left: 'You have left the experience.',
  leave: 'Leave', notFound: 'This link is not valid.',
};
