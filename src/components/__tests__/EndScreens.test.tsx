import { render, screen } from '@testing-library/react'
import GameOver from '@/components/GameOver'
import VictoryScreen from '@/components/VictoryScreen'
import { GameStats } from '@/game/types'

const stats: GameStats = {
  health: 0,
  maxHealth: 100,
  ghostsRemaining: 3,
  currentRoom: 2,
  totalRooms: 4,
  totalGhostsKilled: 9,
  heldItem: null,
  timeSurvived: 65000,
}

describe('End screens show the real run stats', () => {
  it('GameOver shows remaining ghosts, time, room and kills from the game state', () => {
    render(<GameOver onRestart={() => {}} stats={stats} />)

    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('1:05')).toBeInTheDocument()
    expect(screen.getByText('2 / 4')).toBeInTheDocument()
    expect(screen.getByText('9 ghosts')).toBeInTheDocument()
  })

  it('VictoryScreen shows kills, time and rooms from the game state', () => {
    render(<VictoryScreen onRestart={() => {}} stats={{ ...stats, currentRoom: 4, ghostsRemaining: 0 }} />)

    expect(screen.getByText('9')).toBeInTheDocument()
    expect(screen.getByText('1:05')).toBeInTheDocument()
    expect(screen.getByText('4 / 4')).toBeInTheDocument()
  })
})
