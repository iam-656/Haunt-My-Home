/**
 * Performance Monitor & Optimizer
 * Tracks FPS, memory usage, and identifies bottlenecks
 * Provides optimization suggestions for 60fps target
 */

interface PerformanceMetrics {
  fps: number
  frameTime: number
  memoryUsage: number
  ghostRenderTime: number
  effectsRenderTime: number
  totalRenderTime: number
  droppedFrames: number
}

export class PerformanceMonitor {
  private frameCount: number = 0
  private lastSecondTime: number = performance.now()
  private lastFrameTime: number = performance.now()
  private fps: number = 60
  private metrics: PerformanceMetrics = {
    fps: 60,
    frameTime: 16.67,
    memoryUsage: 0,
    ghostRenderTime: 0,
    effectsRenderTime: 0,
    totalRenderTime: 0,
    droppedFrames: 0,
  }
  private renderTimeHistory: number[] = []
  private maxHistoryLength: number = 60 // Track last 60 frames
  private isDebugMode: boolean = false

  constructor(debugMode: boolean = false) {
    this.isDebugMode = debugMode
  }

  /**
   * Record frame start time
   */
  public frameStart(): void {
    this.lastFrameTime = performance.now()
  }

  /**
   * Record frame end time and update FPS
   */
  public frameEnd(): void {
    const currentTime = performance.now()
    const frameTime = currentTime - this.lastFrameTime

    this.metrics.frameTime = frameTime
    this.metrics.totalRenderTime = frameTime

    // Track if frame dropped below 60fps (16.67ms)
    if (frameTime > 16.67) {
      this.metrics.droppedFrames++
    }

    this.renderTimeHistory.push(frameTime)
    if (this.renderTimeHistory.length > this.maxHistoryLength) {
      this.renderTimeHistory.shift()
    }

    // Update FPS every second
    this.frameCount++
    if (currentTime - this.lastSecondTime >= 1000) {
      this.metrics.fps = this.frameCount
      this.lastSecondTime = currentTime
      this.frameCount = 0

      if (this.isDebugMode) {
        this.logMetrics()
      }
    }

    // Update memory usage if available
    const memory = (performance as any).memory
    if (memory) {
      this.metrics.memoryUsage = memory.usedJSHeapSize / 1024 / 1024 // MB
    }
  }

  /**
   * Record render time for ghosts
   */
  public recordGhostRenderTime(time: number): void {
    this.metrics.ghostRenderTime = time
  }

  /**
   * Record render time for effects
   */
  public recordEffectsRenderTime(time: number): void {
    this.metrics.effectsRenderTime = time
  }

  /**
   * Get current metrics
   */
  public getMetrics(): PerformanceMetrics {
    return { ...this.metrics }
  }

  /**
   * Calculate average frame time from history
   */
  public getAverageFrameTime(): number {
    if (this.renderTimeHistory.length === 0) return 0
    const sum = this.renderTimeHistory.reduce((a, b) => a + b, 0)
    return sum / this.renderTimeHistory.length
  }

  /**
   * Calculate 95th percentile frame time (for jank analysis)
   */
  public getP95FrameTime(): number {
    if (this.renderTimeHistory.length === 0) return 0
    const sorted = [...this.renderTimeHistory].sort((a, b) => a - b)
    const index = Math.ceil(sorted.length * 0.95) - 1
    return sorted[index]
  }

  /**
   * Check if performance is good (60fps sustained, <16.67ms avg)
   */
  public isPerformanceGood(): boolean {
    const avgFrameTime = this.getAverageFrameTime()
    const p95FrameTime = this.getP95FrameTime()
    return avgFrameTime < 16.67 && p95FrameTime < 20 // Allow 20ms p95 spike
  }

  /**
   * Check if performance is acceptable (50fps sustained, <20ms avg)
   */
  public isPerformanceAcceptable(): boolean {
    const avgFrameTime = this.getAverageFrameTime()
    return avgFrameTime < 20 // 50fps minimum
  }

  /**
   * Get optimization suggestions based on current metrics
   */
  public getOptimizationSuggestions(): string[] {
    const suggestions: string[] = []
    const avgFrameTime = this.getAverageFrameTime()

    if (avgFrameTime > 20) {
      suggestions.push('⚠️ Frame rate below 50fps - consider reducing ghost count or effect complexity')
    }

    if (this.metrics.ghostRenderTime > 5) {
      suggestions.push('⚠️ Ghost rendering slow - consider reducing ghost visual complexity or count')
    }

    if (this.metrics.effectsRenderTime > 3) {
      suggestions.push('⚠️ Visual effects slow - consider simplifying or reducing active effects')
    }

    if (this.metrics.memoryUsage > 300) {
      suggestions.push('⚠️ Memory usage high (>300MB) - consider reducing image resolution or unloading unused assets')
    }

    if (suggestions.length === 0 && avgFrameTime < 16.67) {
      suggestions.push('✅ Performance excellent - 60fps sustained')
    }

    return suggestions
  }

  /**
   * Log current metrics to console
   */
  private logMetrics(): void {
    const avgFrameTime = this.getAverageFrameTime()
    const p95FrameTime = this.getP95FrameTime()

    console.group('[Haunted Home] Performance Metrics')
    console.log(`FPS: ${this.metrics.fps}`)
    console.log(`Frame Time: ${this.metrics.frameTime.toFixed(2)}ms`)
    console.log(`Avg Frame Time: ${avgFrameTime.toFixed(2)}ms`)
    console.log(`P95 Frame Time: ${p95FrameTime.toFixed(2)}ms`)
    console.log(`Memory: ${this.metrics.memoryUsage.toFixed(1)}MB`)
    console.log(`Dropped Frames: ${this.metrics.droppedFrames}`)
    console.log(`Ghost Render: ${this.metrics.ghostRenderTime.toFixed(2)}ms`)
    console.log(`Effects Render: ${this.metrics.effectsRenderTime.toFixed(2)}ms`)

    const suggestions = this.getOptimizationSuggestions()
    if (suggestions.length > 0) {
      console.log('Suggestions:', suggestions)
    }

    console.groupEnd()
  }

  /**
   * Reset metrics
   */
  public reset(): void {
    this.frameCount = 0
    this.renderTimeHistory = []
    this.metrics.droppedFrames = 0
  }
}

/**
 * FPS Display Component data provider
 * Returns formatted string for HUD display
 */
export function formatPerformanceStats(metrics: PerformanceMetrics): string {
  return `FPS: ${metrics.fps.toFixed(0)} | Frame: ${metrics.frameTime.toFixed(1)}ms`
}

/**
 * Calculate recommended ghost count based on current FPS
 * Returns reduced count if FPS is dropping
 */
export function calculateAdaptiveGhostCount(
  currentCount: number,
  currentFPS: number,
  targetFPS: number = 60
): number {
  if (currentFPS >= targetFPS) {
    return currentCount // Performance is good, no change
  }

  if (currentFPS >= targetFPS * 0.95) {
    return currentCount // Within 95% of target, acceptable
  }

  if (currentFPS >= targetFPS * 0.85) {
    // Reduce by 10%
    return Math.max(1, Math.floor(currentCount * 0.9))
  }

  if (currentFPS >= targetFPS * 0.75) {
    // Reduce by 25%
    return Math.max(1, Math.floor(currentCount * 0.75))
  }

  // Reduce significantly
  return Math.max(1, Math.floor(currentCount * 0.5))
}
