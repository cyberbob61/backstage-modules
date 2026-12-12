import { startUp } from './state';

// Runs while the packages are being loaded, before Backstage reads its config and picks the modules.
startUp();

export { default } from './module';
