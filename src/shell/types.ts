/** How the Player did on the completed Level, in the current Timer Mode. */
export interface CompletedRun {
  readonly beaten: boolean;
  /** The Best Time in Ticks, or undefined once the Best Times are cleared. */
  readonly bestTicks: number | undefined;
  /** This run's time in Ticks: elapsed in Casual, remaining in Countdown. */
  readonly runTicks: number;
}
