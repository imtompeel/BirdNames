import { nameToMorse } from '../js/morse.js';

const cases = ['Tom', 'Mary Jane', 'JOHN', 'Alice'];

console.log('Morse parity check (compare with: python -c "from src.bird_tweeter import name_to_morse; ...")');
for (const name of cases) {
  console.log(`${JSON.stringify(name)} → ${JSON.stringify(nameToMorse(name))}`);
}
