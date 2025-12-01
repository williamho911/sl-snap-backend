import { execSync } from 'child_process';
import * as process from 'process';

setup();

function setup() {
  try {
    // run the existing project scripts sequentially so this file doesn't re-implement logic
    console.log('Running public migrations (yarn migration:run:public)...');
    execSync('yarn migration:run:public', { stdio: 'inherit' });

    console.log('Seeding public-level data (yarn task:seed)...');
    execSync('yarn task:seed', { stdio: 'inherit' });

    console.log('Creating central tenant (yarn tenant:create)...');
    execSync('yarn tenant:create', { stdio: 'inherit' });

    console.log('Creating central tenant superuser (yarn superuser:init)...');
    execSync('yarn superuser:init', { stdio: 'inherit' });

    console.log('Setup initialized successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Setup failed:', err);
    process.exit(1);
  }
}
