/** How the Player did on the completed Level, in the current Timer Mode. */
export interface CompletedRun {
  readonly beaten: boolean;
  /** The Best Time in Ticks. */
  readonly bestTicks: number;
  /** This run's time in Ticks: elapsed in Casual, remaining in Countdown. */
  readonly runTicks: number;
}
