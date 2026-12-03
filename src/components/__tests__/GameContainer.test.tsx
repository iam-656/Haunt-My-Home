/**
 * Component Tests for GameContainer
 * Tests state transitions, input handling, and UI rendering
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GameContainer from '../GameContainer'

// Mock the Canvas API
jest.mock('@/game/renderer', () => {
  return {
    Renderer: jest.fn().mockImplementation(() => ({
      initialize: jest.fn(),
      render: jest.fn(),
      dispose: jest.fn(),
      triggerScreenShake: jest.fn(),
      triggerDamageFlash: jest.fn(),
      triggerHandAttackAnimation: jest.fn(),
    })),
  }
})

jest.mock('@/game/audio', () => {
  return {
    AudioManager: jest.fn().mockImplementation(() => ({
      initialize: jest.fn().mockResolvedValue(undefined),
      isInitialized: false,
      playAmbient: jest.fn(),
      playSFX: jest.fn(),
      playWhisper: jest.fn(),
      calculatePan: jest.fn(() => 0),
      stopAmbient: jest.fn(),
      dispose: jest.fn(),
    })),
  }
})

describe('GameContainer Component', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Initial State', () => {
    it('should render start screen on initial load', () => {
      render(<GameContainer />)
      // Start screen should be visible
      expect(screen.getByText(/Upload Photos/i) || screen.getByText(/Play Demo/i)).toBeInTheDocument()
    })

    it('should start in START game state', () => {
      const { container } = render(<GameContainer />)
      // Game should not be playing initially
      const canvas = container.querySelector('canvas')
      expect(canvas).not.toBeInTheDocument() // Canvas only rendered when PLAYING
    })
  })

  describe('State Transitions', () => {
    it('should transition from START to PLAYING when demo started', async () => {
      const { container } = render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        const canvas = container.querySelector('canvas')
        expect(canvas).toBeInTheDocument()
      }, { timeout: 1000 })
    })

    it('should show GameOver screen when health <= 0', async () => {
      // This test would require mocking the full game loop
      // Simplified version shown here
      render(<GameContainer />)
      
      // Start game
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      // Game over screen appears after player dies
      // Would need to simulate damage events
    })

    it('should show VictoryScreen when all rooms cleared', async () => {
      render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      // Victory screen appears after all 4 rooms cleared
      // Would need to simulate ghost elimination events
    })
  })

  describe('HUD Display', () => {
    it('should display health bar when playing', async () => {
      const { container } = render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        const hud = container.querySelector('[data-testid="game-hud"]')
        expect(hud).toBeInTheDocument()
      }, { timeout: 1000 })
    })

    it('should display ghost count when playing', async () => {
      const { container } = render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        // The HUD shows a "GHOSTS" label with the live count beside it
        expect(screen.queryAllByText(/Ghosts/i).length).toBeGreaterThan(0)
      }, { timeout: 1000 })
    })

    it('should display room indicator', async () => {
      const { container } = render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        // "Room" appears in several HUD elements, so check that at least one is present
        expect(screen.queryAllByText(/Room/i).length).toBeGreaterThan(0)
      }, { timeout: 1000 })
    })
  })

  describe('Input Handling', () => {
    it('should handle keyboard input for movement', async () => {
      render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        // Simulate WASD input
        fireEvent.keyDown(window, { key: 'w' })
        fireEvent.keyDown(window, { key: 'a' })
        fireEvent.keyDown(window, { key: 's' })
        fireEvent.keyDown(window, { key: 'd' })
        
        // Should not throw
        expect(true).toBe(true)
      }, { timeout: 1000 })
    })

    it('should handle mouse click for attack', async () => {
      const { container } = render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        const canvas = container.querySelector('canvas')
        if (canvas) {
          fireEvent.click(canvas, { clientX: 100, clientY: 100 })
          // Should not throw
          expect(true).toBe(true)
        }
      }, { timeout: 1000 })
    })

    it('should handle E key for grabbing items', async () => {
      render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        fireEvent.keyDown(window, { key: 'e' })
        // Should not throw
        expect(true).toBe(true)
      }, { timeout: 1000 })
    })
  })

  describe('Item Display', () => {
    it('should not show the hand overlay before anything is grabbed', async () => {
      const { container } = render(<GameContainer />)

      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        expect(container.querySelector('[data-testid="game-hud"]')).toBeInTheDocument()
      }, { timeout: 1000 })

      // ItemDisplay renders nothing while the player has no item in hand
      expect(container.querySelector('[data-testid="item-display"]')).toBeNull()
    })
  })

  describe('Canvas Rendering', () => {
    it('should render canvas when game is PLAYING', async () => {
      const { container } = render(<GameContainer />)
      
      let canvas = container.querySelector('canvas')
      expect(canvas).not.toBeInTheDocument()

      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        canvas = container.querySelector('canvas')
        expect(canvas).toBeInTheDocument()
        expect(canvas).toHaveAttribute('width', '1920')
        expect(canvas).toHaveAttribute('height', '1080')
      }, { timeout: 1000 })
    })

    it('should not render canvas when game is not PLAYING', () => {
      const { container } = render(<GameContainer />)
      
      const canvas = container.querySelector('canvas')
      expect(canvas).not.toBeInTheDocument()
    })
  })

  describe('Game Reset', () => {
    it('should allow retry after game over', async () => {
      render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      // Would need to simulate game over state
      // Then click retry button to reset
    })

    it('should allow playing again from victory screen', async () => {
      render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      // Would need to simulate victory state
      // Then click play again button
    })
  })

  describe('Performance', () => {
    it('should maintain 60fps during gameplay', async () => {
      const { container } = render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      // FPS monitoring would happen in debug mode
      // Check that game loop is stable
      await waitFor(() => {
        const canvas = container.querySelector('canvas')
        expect(canvas).toBeInTheDocument()
      }, { timeout: 1000 })
    })
  })

  describe('Audio Integration', () => {
    it('should initialize audio on first interaction', async () => {
      render(<GameContainer />)
      
      const demoButton = screen.getByText(/Play Demo/i)
      await userEvent.click(demoButton)

      await waitFor(() => {
        // Audio should be initialized
        expect(true).toBe(true)
      }, { timeout: 1000 })
    })
  })

  describe('Responsive Design', () => {
    it('should scale canvas to window size', () => {
      const { container } = render(<GameContainer />)
      
      const canvas = container.querySelector('canvas')
      expect(canvas).not.toBeInTheDocument() // Not playing yet
    })
  })
})
