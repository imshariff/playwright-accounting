import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';

type Outcome = ReturnType<TestCase['outcome']>;

export default class RunSummary implements Reporter {
  private testCases: TestCase[] = [];
  private readonly outputFile: string;

  constructor(options: { outputFile?: string } = {}) {
    this.outputFile = options.outputFile ?? 'reports/run-summary.json';
  }

  onBegin(_config: FullConfig, suite: Suite): void {
    // Playwright fills the results on these test objects as the run progresses.
    this.testCases = suite.allTests();
  }

  async onEnd(result: FullResult): Promise<void> {
    // Outcomes are final here, so the summary distinguishes flaky tests from individual failed attempts.
    const counts: Record<Outcome, number> = { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
    const tests = this.testCases.map((test) => {
      const outcome = test.outcome();
      counts[outcome] += 1;
      return {
        id: test.id,
        project: test.parent.project()?.name,
        title: test.title,
        tags: test.tags,
        outcome,
        attempts: test.results.map((attempt) => ({
          retry: attempt.retry,
          workerIndex: attempt.workerIndex,
          parallelIndex: attempt.parallelIndex,
          status: attempt.status,
          durationMs: attempt.duration,
          attachments: attempt.attachments.map((attachment) => attachment.name),
        })),
      };
    });

    const report = {
      status: result.status,
      startedAt: result.startTime.toISOString(),
      durationMs: result.duration,
      counts,
      tests,
    };
    await mkdir(dirname(this.outputFile), { recursive: true });
    await writeFile(this.outputFile, JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
}
