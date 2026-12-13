import { isValidElement } from 'react';
import { icons } from './icons';

it('has an element for every key', () => {
  expect(Object.keys(icons).length).toBeGreaterThan(0);
  for (const [key, icon] of Object.entries(icons)) {
    expect(key).toMatch(/^(aws|kubernetes|change)-[a-z0-9]+$/);
    expect(isValidElement(icon)).toBe(true);
  }
});
