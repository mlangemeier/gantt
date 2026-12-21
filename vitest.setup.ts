import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock localStorage with actual storage
const storage: Record<string, string> = {}

const localStorageMock = {
  getItem: vi.fn((key: string) => storage[key] ?? null),
  setItem: vi.fn((key: string, value: string) => { storage[key] = value }),
  removeItem: vi.fn((key: string) => { delete storage[key] }),
  clear: vi.fn(() => { Object.keys(storage).forEach(k => delete storage[k]) }),
  get length() { return Object.keys(storage).length },
  key: vi.fn((index: number) => Object.keys(storage)[index] ?? null),
}
Object.defineProperty(window, 'localStorage', { value: localStorageMock })

// Mock navigator.storage.estimate
Object.defineProperty(navigator, 'storage', {
  value: {
    estimate: vi.fn().mockResolvedValue({ quota: 5_000_000, usage: 1_000_000 }),
  },
  configurable: true,
})

// Mock URL.createObjectURL / revokeObjectURL
Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(), configurable: true })
Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true })

// Mock document.createElement for anchor download
const originalCreateElement = document.createElement.bind(document)
document.createElement = vi.fn((tagName: string) => {
  if (tagName === 'a') {
    return {
      href: '',
      download: '',
      click: vi.fn(),
      setAttribute: vi.fn(),
      getAttribute: vi.fn(),
    } as unknown as HTMLAnchorElement
  }
  return originalCreateElement(tagName)
})

// Reset mocks and storage before each test
beforeEach(() => {
  vi.clearAllMocks()
  Object.keys(storage).forEach(k => delete storage[k])
})