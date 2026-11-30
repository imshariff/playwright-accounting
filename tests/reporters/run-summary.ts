import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';

type Outcome = ReturnType<TestCase['outcome']>;
type SummaryOptions = { outputFile?: string };

export default class RunSummary implements Reporter {
  private suite?: Suite;

  constructor(private readonly options: SummaryOptions = {}) {}

  onBegin(_config: FullConfig, suite: Suite): void {
    this.suite = suite;
  }

  async onEnd(result: FullResult): Promise<void> {
    const counts: Record<Outcome, number> = { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
    const tests = (this.suite?.allTests() ?? []).map((test) => {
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
    const outputFile = this.options.outputFile ?? 'reports/run-summary.json';
    await mkdir(dirname(outputFile), { recursive: true });
    await writeFile(outputFile, JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
}
