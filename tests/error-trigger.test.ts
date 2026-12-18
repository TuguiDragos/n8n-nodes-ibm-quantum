import { describe, expect, it } from 'vitest';

import { IbmQuantumErrorTrigger } from '../nodes/IbmQuantum/IbmQuantumErrorTrigger.node';
import { isTerminalStatus } from '../nodes/IbmQuantum/operations';
import {
	extractStateError,
	isErrorStatus,
	withErrorDetails,
} from '../nodes/IbmQuantum/triggerPoll';

describe('isTerminalStatus', () => {
	it('recognises every finished status, including the ran-too-long cancellation', () => {
		for (const s of ['completed', 'failed', 'canceled', 'cancelled', 'cancelled - ran too long']) {
			expect(isTerminalStatus(s)).toBe(true);
		}
	});

	it('does not treat in-progress statuses as terminal', () => {
		for (const s of ['queued', 'running', 'pending', 'in_progress']) {
			expect(isTerminalStatus(s)).toBe(false);
		}
	});
});

describe('isErrorStatus', () => {
	it('matches only failed or canceled, never completed or running', () => {
		expect(isErrorStatus('completed', 'any')).toBe(false);
		expect(isErrorStatus('running', 'any')).toBe(false);
		expect(isErrorStatus('failed', 'any')).toBe(true);
		expect(isErrorStatus('canceled', 'any')).toBe(true);
		expect(isErrorStatus('cancelled - ran too long', 'any')).toBe(true);
	});

	it('honours the failed/canceled filter', () => {
		expect(isErrorStatus('failed', 'failed')).toBe(true);
		expect(isErrorStatus('canceled', 'failed')).toBe(false);
		expect(isErrorStatus('canceled', 'canceled')).toBe(true);
		expect(isErrorStatus('failed', 'canceled')).toBe(false);
	});
});

describe('extractStateError', () => {
	it('pulls the reason, code and solution from the job state', () => {
		const job = {
			id: 'job-1',
			backend: 'ibm_kingston',
			state: {
				status: 'Failed',
				reason: 'Hardware calibration in progress',
				reason_code: 1517,
				reason_solution: 'Resubmit to another backend',
			},
		};
		expect(extractStateError(job)).toEqual({
			jobId: 'job-1',
			backend: 'ibm_kingston',
			status: 'failed',
			reason: 'Hardware calibration in progress',
			reasonCode: 1517,
			reasonSolution: 'Resubmit to another backend',
			job,
		});
	});

	it('returns null details when the job has no state', () => {
		const result = extractStateError({ id: 'job-2' });
		expect(result.status).toBe('');
		expect(result.reason).toBeNull();
		expect(result.reasonCode).toBeNull();
		expect(result.reasonSolution).toBeNull();
	});
});

type ErrorJob = Record<string, unknown>;
type PollResult = Array<Array<{ json: Record<string, unknown> }>> | null;

function makeErrorContext(
	jobs: ErrorJob[],
	errorFilter = 'any',
	mode: 'trigger' | 'manual' = 'manual',
) {
	const defaults: Record<string, unknown> = { errorFilter, tagFilter: '', limit: 20 };
	return {
		getNodeParameter: (name: string) => defaults[name],
		getCredentials: async () => ({ region: 'us-east', apiVersion: '2026-04-15' }),
		getMode: () => mode,
		getNode: () => ({ name: 'IBM Quantum Error Trigger' }),
		getWorkflowStaticData: () => ({}),
		helpers: {
			httpRequestWithAuthentication: async () => ({ jobs }),
			returnJsonArray: (data: ErrorJob[]) => data.map((json) => ({ json })),
		},
	};
}

const errorPoll = (ctx: unknown) =>
	(IbmQuantumErrorTrigger.prototype.poll as () => Promise<PollResult>).call(ctx);

const failedJob = {
	id: 'e1',
	backend: 'ibm_kingston',
	state: {
		status: 'Failed',
		reason: 'Calibration in progress',
		reason_code: 1517,
		reason_solution: 'Resubmit',
	},
};

describe('IbmQuantumErrorTrigger.poll wiring (TEST-08)', () => {
	it('emits a failed job mapped through extractStateError', async () => {
		const result = await errorPoll(makeErrorContext([failedJob]));
		expect(result![0][0].json).toMatchObject({
			jobId: 'e1',
			backend: 'ibm_kingston',
			status: 'failed',
			reason: 'Calibration in progress',
			reasonCode: 1517,
			reasonSolution: 'Resubmit',
		});
	});

	it('never fires on a completed job', async () => {
		const result = await errorPoll(
			makeErrorContext([{ id: 'ok', state: { status: 'Completed' } }]),
		);
		expect(result![0]).toHaveLength(0);
	});

	it('honours the errorFilter', async () => {
		const canceled = [{ id: 'c1', state: { status: 'Cancelled' } }];
		expect((await errorPoll(makeErrorContext(canceled, 'failed')))![0]).toHaveLength(0);
		expect((await errorPoll(makeErrorContext(canceled, 'canceled')))![0][0].json.jobId).toBe('c1');
	});

	// An unknown errorFilter fell through isErrorStatus to "fire on every failure or cancel".
	it('keeps both endings for an empty Trigger On, and refuses one it does not know', async () => {
		const failed = [{ id: 'f1', state: { status: 'Failed' } }];
		for (const errorFilter of [null, '', ' ']) {
			const result = await errorPoll(makeErrorContext(failed, errorFilter as unknown as string));
			expect(result![0][0].json.jobId).toBe('f1');
		}
		for (const errorFilter of ['Failed', 'completed', 1, ['any']]) {
			await expect(
				errorPoll(makeErrorContext(failed, errorFilter as unknown as string)),
			).rejects.toThrow('Trigger On must be one of any, canceled, failed.');
		}
	});

	it('seeds then fires on a newly failed job in trigger mode', async () => {
		// Re-implement a tiny stateful context so the cursor persists across two polls.
		const staticData: Record<string, unknown> = {};
		let jobs: ErrorJob[] = [{ id: 'old', state: { status: 'Completed' } }];
		const defaults: Record<string, unknown> = { errorFilter: 'any', tagFilter: '', limit: 20 };
		const ctx = {
			getNodeParameter: (name: string) => defaults[name],
			getCredentials: async () => ({ region: 'us-east', apiVersion: '2026-04-15' }),
			getMode: () => 'trigger',
			getNode: () => ({ name: 'IBM Quantum Error Trigger' }),
			getWorkflowStaticData: () => staticData,
			helpers: {
				httpRequestWithAuthentication: async () => ({ jobs }),
				returnJsonArray: (data: ErrorJob[]) => data.map((json) => ({ json })),
			},
		};
		expect(await errorPoll(ctx)).toBeNull(); // seed
		jobs = [failedJob, ...jobs];
		const fired = await errorPoll(ctx);
		expect(fired![0][0].json.reasonCode).toBe(1517);
	});
});

describe('withErrorDetails', () => {
	it('keeps every original job field untouched', () => {
		const job = {
			id: 'job-9',
			backend: 'ibm_kingston',
			program: { id: 'sampler' },
			state: { status: 'Failed', reason: 'Gate error', reason_code: 1517 },
		};
		const out = withErrorDetails(job);
		expect(out.id).toBe('job-9');
		expect(out.backend).toBe('ibm_kingston');
		expect(out.program).toEqual({ id: 'sampler' });
		expect(out.state).toBe(job.state);
	});

	// The two triggers shape their output differently, and the README and llms-full.txt now say so.
	// This pins the difference so the documentation cannot drift away from the code: the main
	// trigger spreads IBM's job untouched, so it reports `id` and IBM's own casing, and it adds no
	// `status` of its own. The error trigger computes a lowercased one. Changing either would break
	// the workflows already running on them.
	it('adds no status of its own, unlike the error trigger', () => {
		const job = { id: 'job-9', state: { status: 'Cancelled' } };
		expect(withErrorDetails(job)).not.toHaveProperty('status');
		expect(withErrorDetails({ ...job, status: 'Cancelled' }).status).toBe('Cancelled');
		// Same job, the other node: an id under a different key and a lowercased status.
		const viaError = extractStateError(job);
		expect(viaError.status).toBe('cancelled');
		expect(viaError.jobId).toBe('job-9');
		expect(viaError).not.toHaveProperty('id');
	});

	it('lifts the failure details to the top level', () => {
		const out = withErrorDetails({
			id: 'job-9',
			state: {
				status: 'Failed',
				reason: 'Gate error',
				reason_code: 1517,
				reason_solution: 'Transpile first',
			},
		});
		expect(out.reason).toBe('Gate error');
		expect(out.reasonCode).toBe(1517);
		expect(out.reasonSolution).toBe('Transpile first');
	});

	// A completed job carries no failure fields, and IBM leaves them out for cancellations too.
	it('reports null rather than undefined when the job carries no failure', () => {
		expect(withErrorDetails({ id: 'job-1', state: { status: 'Completed' } })).toMatchObject({
			reason: null,
			reasonCode: null,
			reasonSolution: null,
		});
		expect(withErrorDetails({ id: 'job-1' })).toMatchObject({
			reason: null,
			reasonCode: null,
			reasonSolution: null,
		});
	});

	it('does not mutate the job it is given', () => {
		const job = { id: 'job-1', state: { status: 'Failed', reason: 'boom' } };
		withErrorDetails(job);
		expect(job).toEqual({ id: 'job-1', state: { status: 'Failed', reason: 'boom' } });
	});
});
