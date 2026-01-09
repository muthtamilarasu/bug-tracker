/**
 * Simple Test Runner for Bug Tracker
 */

/**
 * Simple Test Runner for Bug Tracker
 */

import { Storage } from './storage.js';
import { Auth } from './auth.js';
import { Workflow } from './workflow.js';

export const TestRunner = (function () {
  const output = document.getElementById('output');
  let passes = 0;
  let fails = 0;

  function log(message, type = '') {
    const span = document.createElement('span');
    span.textContent = message + '\n';
    if (type) span.className = type;
    output.appendChild(span);
    output.scrollTop = output.scrollHeight;
  }

  function describe(suiteName, fn) {
    log(`\n[SUITE] ${suiteName}`, 'suite');
    fn();
  }

  async function it(testName, fn) {
    try {
      await fn();
      log(`  ✅ ${testName}`, 'pass');
      passes++;
    } catch (e) {
      log(`  ❌ ${testName} - ${e.message}`, 'fail');
      console.error(e);
      fails++;
    }
  }

  function expect(actual) {
    return {
      toBe: expected => {
        if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`);
      },
      toBeTruthy: () => {
        if (!actual) throw new Error(`Expected truthy, got ${actual}`);
      },
      toContain: item => {
        if (!actual.includes(item)) throw new Error(`Expected ${actual} to contain ${item}`);
      },
    };
  }

  async function runAll() {
    output.innerHTML = '';
    passes = 0;
    fails = 0;
    log('Starting Tests...');

    // Mock Auth for testing
    // We assume we are logged in as Admin for full permissions, or we simulate it.
    if (!Auth.getCurrentUser()) {
      log('⚠️ No active session. Logging in as Admin for tests...');
      // Manually set session for testing since we can't easily reach login UI
      const adminUser = { username: 'admin', role: 'Admin', name: 'Test Admin' };
      localStorage.setItem('bugTrackerUser', JSON.stringify(adminUser));
      Auth.init(); // Reload
    }

    await Storage.init();

    describe('1. Storage Module', async () => {
      await it('should create a bug', async () => {
        const bug = await Storage.createBug({
          title: 'Test Bug ' + Date.now(),
          description: 'Auto-generated test bug',
          severity: 'Minor',
          priority: 'Low',
          stepsToReproduce: '1. Run test',
          expectedResult: 'Pass',
          actualResult: 'Pass',
        });
        expect(bug.status).toBe('New');
        window.testBugId = bug.id; // Save for next tests
      });

      await it('should retrieve the bug by ID', async () => {
        const bug = await Storage.getBugById(window.testBugId);
        expect(bug).toBeTruthy();
        expect(bug.id).toBe(window.testBugId);
      });

      await it('should update the bug', async () => {
        const bug = await Storage.updateBug(window.testBugId, { priority: 'High' });
        expect(bug.priority).toBe('High');
      });
    });

    describe('2. Workflow Module', async () => {
      await it('should validate allowed transition', async () => {
        const check = Workflow.canPerformTransition('New', 'Assigned', 'Admin');
        expect(check.allowed).toBe(true);
      });

      await it('should block invalid transition', async () => {
        const check = Workflow.canPerformTransition('New', 'Closed', 'Developer');
        expect(check.allowed).toBe(false);
      });
    });

    describe('3. Notifications (Integration)', async () => {
      await it('should create a notification', async () => {
        await Storage.createNotification({
          userId: 'admin',
          message: 'Test Notification',
          type: 'system',
        });
        const notifs = await Storage.getUserNotifications('admin');
        const found = notifs.find(n => n.message === 'Test Notification');
        expect(!!found).toBe(true);
      });
    });

    describe('4. Cleanup', async () => {
      await it('should delete the test bug', async () => {
        if (window.testBugId) {
          const deleted = await Storage.deleteBug(window.testBugId);
          expect(deleted).toBe(true);
        }
      });
    });

    log(`\n\nTests Completed. Passes: ${passes}, Fails: ${fails}`);
    if (fails === 0) {
      log('✨ ALL SYSTEMS GO!', 'pass');
    } else {
      log('⚠️ SOME TESTS FAILED.', 'fail');
    }
  }

  const btn = document.getElementById('runTestsBtn');
  if (btn) btn.addEventListener('click', runAll);

  return { runAll };
})();
