#!/usr/bin/env node
// Log of the main "moves" of the latest off-default answers.
//   node moves.mjs                 lists the latest moves
//   node moves.mjs add "poster: x-ray method, deep blue background"
//   node moves.mjs --last 20
// Node port de scripts/moves.py (antialgorithm, MIT, mankidev).
import { pathToFileURL } from 'node:url';
import { add, load } from './history.mjs';

export async function main(argv) {
  const args = [...argv];
  let last = 12;
  const i = args.indexOf('--last');
  if (i !== -1) {
    last = Number(args[i + 1]);
    args.splice(i, 2);
    if (!Number.isInteger(last) || last < 1) {
      console.error('--last must be an integer greater than or equal to 1');
      return 2;
    }
  }
  const action = args[0] === 'add' || args[0] === 'show' ? args.shift() : 'show';
  if (action === 'add') {
    const text = args.join(' ').trim();
    if (!text) {
      console.error('add needs the move, for example: moves.mjs add "poster: x-ray method, deep blue background"');
      return 2;
    }
    try {
      await add({ type: 'move', move: text });
    } catch (e) {
      console.error(`cannot record: ${e.message}`);
      return 1;
    }
    console.log(`recorded: ${text}`);
    return 0;
  }
  const rows = load('move').filter((r) => typeof r.move === 'string').slice(-last);
  if (!rows.length) {
    console.log('no move recorded');
    return 0;
  }
  for (const r of rows.reverse()) console.log(`${r.date ?? '?'}  ${r.move}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(await main(process.argv.slice(2)));
