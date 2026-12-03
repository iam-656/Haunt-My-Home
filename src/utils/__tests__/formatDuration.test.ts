import { formatDuration } from '@/utils/formatDuration'

describe('formatDuration', () => {
  it('formats milliseconds as m:ss', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(65000)).toBe('1:05')
    expect(formatDuration(59999)).toBe('0:59')
  })

  it('adds hours past one hour', () => {
    expect(formatDuration(3723000)).toBe('1:02:03')
  })

  it('treats negative input as zero', () => {
    expect(formatDuration(-500)).toBe('0:00')
  })
})
