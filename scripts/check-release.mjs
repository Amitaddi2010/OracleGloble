// Stops a release while the legal pages still have unfilled details.
import { readFileSync } from 'node:fs';

const unfilled = ['public/privacy.html', 'public/terms.html'].filter((file) =>
  readFileSync(file, 'utf8').includes('[CONTACT EMAIL]'),
);
if (unfilled.length) {
  console.error(`Not ready to publish: replace [CONTACT EMAIL] in ${unfilled.join(' and ')}.`);
  process.exit(1);
}
console.log('Release check passed.');
