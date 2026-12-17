import { describe, test, expect } from 'vitest';
import {
  formatTime,
  calculatePercentage,
  truncate,
  getInitials,
  formatNumber,
  formatDisplayName,
} from '../../src/utils/helpers';
import { getDashboardRoute, getRedirectAfterLogin } from '../../src/routes/roleGuards';
import { generateQrMatrix } from '../../src/components/ui/QrCode';

describe('Client Utilities', () => {
  test('formatTime formats mm:ss and guards negative/zero values', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(-5)).toBe('0:00');
    expect(formatTime(125)).toBe('2:05');
  });

  test('calculatePercentage handles zero total and rounds correctly', () => {
    expect(calculatePercentage(5, 0)).toBe(0);
    expect(calculatePercentage(18, 20)).toBe(90);
  });

  test('truncate shortens long strings with ellipsis', () => {
    expect(truncate('Short', 10)).toBe('Short');
    expect(truncate('Hello Quizify Platform', 10)).toBe('Hello Quiz...');
  });

  test('getInitials extracts up to two initials', () => {
    expect(getInitials('Ada Lovelace')).toBe('AL');
    expect(getInitials('')).toBe('?');
  });

  test('formatNumber formats K and M suffixes', () => {
    expect(formatNumber(500)).toBe('500');
    expect(formatNumber(1500)).toBe('1.5K');
    expect(formatNumber(2500000)).toBe('2.5M');
  });
});

describe('Role Route Guards', () => {
  test('getDashboardRoute returns role-specific home route', () => {
    expect(getDashboardRoute('student')).toBe('/dashboard');
    expect(getDashboardRoute('host')).toBe('/host/dashboard');
    expect(getDashboardRoute('admin')).toBe('/admin');
  });

  test('getRedirectAfterLogin respects explicit from route or falls back to /home', () => {
    expect(getRedirectAfterLogin('host', '/host/quizzes')).toBe('/host/quizzes');
    expect(getRedirectAfterLogin('student', null)).toBe('/home');
    expect(getRedirectAfterLogin('host', null)).toBe('/home');
    expect(getRedirectAfterLogin('admin', null)).toBe('/home');
  });
});

describe('QR Code Generator', () => {
  test('generateQrMatrix produces a valid square QR matrix with corner finder patterns', () => {
    const matrix = generateQrMatrix('http://localhost:5173/live/join/123456');
    expect(matrix.length).toBe(matrix[0].length);
    expect(matrix.length).toBeGreaterThanOrEqual(29);
    // Top-left 7x7 finder outer border corners must be dark (1)
    expect(matrix[0][0]).toBe(1);
    expect(matrix[0][6]).toBe(1);
    expect(matrix[6][0]).toBe(1);
    expect(matrix[3][3]).toBe(1);
    // Top-right finder top-right corner dark
    const n = matrix.length;
    expect(matrix[0][n - 1]).toBe(1);
    expect(matrix[3][n - 4]).toBe(1);
    // Bottom-left finder bottom-left corner dark
    expect(matrix[n - 1][0]).toBe(1);
    expect(matrix[n - 4][3]).toBe(1);
  });

  test('formatDisplayName capitalizes first letter of each word and falls back when empty', () => {
    expect(formatDisplayName('ram')).toBe('Ram');
    expect(formatDisplayName('  john doe  ')).toBe('John Doe');
    expect(formatDisplayName('hemanth Kumar')).toBe('Hemanth Kumar');
    expect(formatDisplayName('', 'Student')).toBe('Student');
  });
});
