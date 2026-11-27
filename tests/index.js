import { readdirSync } from 'node:fs';

const directory = new URL('./', import.meta.url);
for (const name of readdirSync(directory).filter(file => file.endsWith('.test.js')).sort()) {
  await import(new URL(name, directory));
}
