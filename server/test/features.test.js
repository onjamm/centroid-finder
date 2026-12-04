import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFeatureFlags } from '../lib/features.js';

test('parseFeatureFlags returns empty set for undefined', () => {
  assert.deepEqual(parseFeatureFlags(undefined), new Set());
});

test('parseFeatureFlags returns empty set for empty string', () => {
  assert.deepEqual(parseFeatureFlags(''), new Set());
});

test('parseFeatureFlags parses a single flag', () => {
  assert.deepEqual(parseFeatureFlags('modes'), new Set(['modes']));
});

test('parseFeatureFlags parses multiple comma-separated flags', () => {
  assert.deepEqual(parseFeatureFlags('modes,depth3d'), new Set(['modes', 'depth3d']));
});

test('parseFeatureFlags trims whitespace around names', () => {
  assert.deepEqual(parseFeatureFlags(' modes , depth3d '), new Set(['modes', 'depth3d']));
});

test('parseFeatureFlags lowercases names', () => {
  assert.deepEqual(parseFeatureFlags('Modes,DEPTH3D'), new Set(['modes', 'depth3d']));
});

test('parseFeatureFlags ignores empty segments from trailing commas', () => {
  assert.deepEqual(parseFeatureFlags('modes,'), new Set(['modes']));
});

test('parseFeatureFlags returns empty set for non-string input', () => {
  assert.deepEqual(parseFeatureFlags(42), new Set());
});
