import {
	NodeConnectionTypes,
	type IDataObject,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type IPollFunctions,
} from 'n8n-workflow';

import { extractJobStatus, isTerminalStatus, parseCsvList, requireOption } from './operations';
import { isErrorStatus, pollJobs, STATUS_FILTERS, withErrorDetails } from './triggerPoll';

// Decide whether a job in the given status should fire the trigger.
export function jobMatchesFilter(status: string, statusFilter: string): boolean {
	if (!isTerminalStatus(status)) return false;
	if (statusFilter === 'any') return true;
	if (statusFilter === 'canceled') return status.startsWith('cancel');
	// The defensive 'error' alias counts as failed, matching the error trigger's behavior.
	if (statusFilter === 'failed') return status === 'failed' || status === 'error';
	// Shares the error trigger's matcher so the two can never diverge.
	if (statusFilter === 'failedOrCanceled') return isErrorStatus(status, 'any');
	return status === statusFilter;
}

export class IbmQuantumTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'IBM Quantum (Unofficial) Trigger',
		name: 'ibmQuantumTrigger',
		icon: { light: 'file:ibmQuantum.svg', dark: 'file:ibmQuantum.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle:
			'=Polling for {{ $parameter["statusFilter"] === "failedOrCanceled" ? "failed or canceled" : $parameter["statusFilter"] }} jobs',
		description:
			'Starts a workflow when an IBM Quantum job reaches a terminal state, carrying the failure reason and code when there is one',
		documentationUrl: 'https://github.com/TuguiDragos/n8n-nodes-ibm-quantum#long-running-jobs',
		defaults: { name: 'IBM Quantum Trigger' },
		polling: true,
		// usableAsTool is deliberately absent. The verification ruleset that once required it on
		// every node (0.3.3 shipped it under protest) now forbids it on triggers, and rightly so: a
		// tool variant of a polling trigger can never run, since the class implements poll() and
		// not execute(). See @n8n/eslint-plugin-community-nodes 0.29.0, rule node-usable-as-tool.
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'ibmQuantumApi', required: true }],
		properties: [
			{
				displayName: 'Trigger On',
				name: 'statusFilter',
				type: 'options',
				required: true,
				description:
					'Which finished jobs start the workflow. Only terminal states are considered, so a queued or running job never fires; the poll re-checks it later. Each job fires once, tracked by ID across polls.',
				options: [
					{
						name: 'Any Terminal (Completed, Failed or Canceled)',
						value: 'any',
						action: 'On any terminal state',
					},
					{ name: 'Canceled', value: 'canceled' },
					{ name: 'Completed', value: 'completed' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Failed or Canceled', value: 'failedOrCanceled' },
				],
				default: 'any',
			},
			{
				displayName: 'Jobs to Scan',
				name: 'limit',
				type: 'number',
				// IBM caps GET /jobs at 200 and silently substitutes its own default for anything
				// outside the range, so the ceiling is worth showing in the UI rather than hiding.
				typeOptions: { minValue: 1, maxValue: 200 },
				default: 50,
				description: 'Max number of results to return',
			},
			// Optional on purpose, and kept at the top level: moving it into a collection changes its
			// path, which needs a new trigger version (see AGENTS.md).
			// eslint-disable-next-line @n8n/community-nodes/non-required-fields-in-collection
			{
				displayName: 'Tags',
				name: 'tagFilter',
				type: 'string',
				default: '',
				placeholder: 'e.g. experiment-7, vqe',
				description:
					'Only consider jobs carrying these tags (set tags on the Submit operation). Comma-separated for several, and a job must carry all of them. Leave empty to consider all jobs.',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const statusFilter = requireOption(
			this.getNodeParameter('statusFilter', 'any'),
			'Trigger On',
			STATUS_FILTERS,
			'any',
			this.getNode(),
		);
		// pollJobs clamps this: the UI maxValue is a hint an expression can ignore.
		const limit = this.getNodeParameter('limit', 50);
		const tagFilters = parseCsvList(this.getNodeParameter('tagFilter', ''));
		return pollJobs(
			this,
			limit,
			(job: IDataObject) => jobMatchesFilter(extractJobStatus(job), statusFilter),
			withErrorDetails,
			tagFilters.length > 0 ? { tags: tagFilters } : {},
		);
	}
}
