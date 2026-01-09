/**
 * Test Setup File
 * Configures the test environment and provides global test utilities
 */

// Mock localStorage for tests
const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
};

global.localStorage = localStorageMock;

// Mock crypto for tests (Web Crypto API)
const cryptoMock = {
    subtle: {
        digest: vi.fn(),
        importKey: vi.fn(),
        deriveBits: vi.fn(),
        deriveKey: vi.fn(),
        encrypt: vi.fn(),
        decrypt: vi.fn(),
    },
    getRandomValues: vi.fn(arr => {
        for (let i = 0; i < arr.length; i++) {
            arr[i] = Math.floor(Math.random() * 256);
        }
        return arr;
    }),
};

global.crypto = cryptoMock;

// Global test utilities
global.testUtils = {
    /**
     * Create a mock bug object
     */
    createMockBug: (overrides = {}) => ({
        id: 'BUG-2026-0001',
        title: 'Test Bug',
        description: 'Test description',
        status: 'New',
        severity: 'Major',
        priority: 'High',
        assignedTo: null,
        createdBy: 'tester',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        environment: { browser: 'Chrome', os: 'Windows', device: 'Desktop' },
        attachments: [],
        comments: [],
        history: [],
        ...overrides,
    }),

    /**
     * Create a mock user object
     */
    createMockUser: (overrides = {}) => ({
        id: '1',
        username: 'testuser',
        password: 'hashedpassword',
        salt: 'randomsalt',
        name: 'Test User',
        role: 'Tester',
        status: 'Active',
        createdAt: new Date().toISOString(),
        ...overrides,
    }),

    /**
     * Wait for async operations
     */
    wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
};

// Clear all mocks before each test
beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
});
