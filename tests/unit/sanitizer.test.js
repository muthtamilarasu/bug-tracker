import { describe, it, expect } from 'vitest';
import { sanitizeHTML, sanitizeText, validate, sanitizeBugData, sanitizeComment } from '../../src/utils/sanitizer.js';

describe('Sanitizer Utils', () => {
    describe('sanitizeHTML', () => {
        it('should allow safe HTML tags', () => {
            const input = '<p>This is <strong>bold</strong> and <em>italic</em></p>';
            const result = sanitizeHTML(input);

            expect(result).toContain('<strong>');
            expect(result).toContain('<em>');
        });

        it('should remove dangerous HTML tags', () => {
            const input = '<script>alert("XSS")</script><p>Safe content</p>';
            const result = sanitizeHTML(input);

            expect(result).not.toContain('<script>');
            expect(result).not.toContain('alert');
            expect(result).toContain('Safe content');
        });

        it('should remove event handlers', () => {
            const input = '<img src="test.jpg" onerror="alert(1)">';
            const result = sanitizeHTML(input);

            expect(result).not.toContain('onerror');
        });
    });

    describe('sanitizeText', () => {
        it('should strip all HTML', () => {
            const input = '<div><p>Text with <strong>HTML</strong></p></div>';
            const result = sanitizeText(input);

            expect(result).toBe('Text with HTML');
            expect(result).not.toContain('<');
            expect(result).not.toContain('>');
        });
    });

    describe('validate', () => {
        it('should validate required fields', () => {
            const result = validate('', { required: true });

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('This field is required');
        });

        it('should validate minLength', () => {
            const result = validate('abc', { minLength: 5 });

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Minimum length is 5 characters');
        });

        it('should validate maxLength', () => {
            const result = validate('abcdefghijk', { maxLength: 5 });

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Maximum length is 5 characters');
        });

        it('should validate email format', () => {
            const invalid = validate('notanemail', { email: true });
            const valid = validate('test@example.com', { email: true });

            expect(invalid.valid).toBe(false);
            expect(valid.valid).toBe(true);
        });

        it('should validate username format', () => {
            const invalid = validate('ab', { username: true }); // Too short
            const valid = validate('testuser123', { username: true });

            expect(invalid.valid).toBe(false);
            expect(valid.valid).toBe(true);
        });

        it('should handle custom validators', () => {
            const customRule = value => (value === 'specific' ? true : 'Must be "specific"');
            const result = validate('other', { custom: customRule });

            expect(result.valid).toBe(false);
            expect(result.errors).toContain('Must be "specific"');
        });
    });

    describe('sanitizeBugData', () => {
        it('should sanitize bug title and description', () => {
            const input = {
                title: '<script>alert(1)</script>Bug Title',
                description: '<p>Description with <strong>formatting</strong></p>',
            };
            const result = sanitizeBugData(input);

            expect(result.title).not.toContain('<script>');
            expect(result.description).toContain('<strong>');
        });

        it('should truncate long titles', () => {
            const input = {
                title: 'a'.repeat(300),
            };
            const result = sanitizeBugData(input);

            expect(result.title.length).toBeLessThanOrEqual(200);
        });

        it('should sanitize environment fields', () => {
            const input = {
                environment: {
                    browser: '<script>Chrome</script>',
                    os: 'Windows 10',
                },
            };
            const result = sanitizeBugData(input);

            expect(result.environment.browser).not.toContain('<script>');
        });
    });

    describe('sanitizeComment', () => {
        it('should allow basic formatting', () => {
            const input = 'This is <strong>important</strong> and <code>technical</code>';
            const result = sanitizeComment(input);

            expect(result).toContain('<strong>');
            expect(result).toContain('<code>');
        });

        it('should remove dangerous tags from comments', () => {
            const input = 'Safe <script>alert(1)</script> text';
            const result = sanitizeComment(input);

            expect(result).not.toContain('<script>');
            expect(result).toContain('Safe');
        });
    });
});
