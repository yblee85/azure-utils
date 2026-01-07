import path from 'path';
import fs from 'fs';
import { AzureClient } from '../../lib/azure/AzureClient.js';
import { CsvRecommendation } from '../../lib/azure/types/types.js';

function escapeCsvField(field: string): string {
	if (field.includes(',') || field.includes('"') || field.includes('\n')) {
		return `"${field.replace(/"/g, '""')}"`;
	}
	return field;
}

function generateCsv(recommendations: CsvRecommendation[]): string {
	const headers = [
		'Subscription ID',
		'Subscription Name',
		'Category',
		'Impact',
		'Impacted Resource',
		'Problem',
		'Solution',
		'Potential Benefits',
		'Last Updated',
		'Learn More Link',
	];

	const rows = recommendations.map((rec) =>
		[
			rec.subscriptionId,
			rec.subscriptionName,
			rec.category,
			rec.impact,
			rec.impactedResource,
			rec.problem,
			rec.solution,
			rec.potentialBenefits,
			rec.lastUpdated,
			rec.learnMoreLink,
		]
			.map(escapeCsvField)
			.join(','),
	);

	return [headers.join(','), ...rows].join('\n');
}

export class CostRecommendationsReport {
	private azureClient: AzureClient;

	constructor() {
		this.azureClient = new AzureClient();
	}

	async getAllCostRecommendations(): Promise<CsvRecommendation[]> {
		const subscriptions = await this.azureClient.listSubscriptions();
		const allRecommendations: CsvRecommendation[] = [];

		for (const subscription of subscriptions) {
			// Only process enabled subscriptions
			if (subscription.state !== 'Enabled') {
				console.log(
					`Skipping subscription "${subscription.displayName}" (${subscription.subscriptionId}) - State: ${subscription.state}`,
				);
				continue;
			}

			console.log(
				`Fetching cost recommendations for subscription: ${subscription.displayName} (${subscription.subscriptionId})`,
			);

			try {
				const recommendations = await this.azureClient.listCostRecommendations(subscription.subscriptionId);
				console.log(`  Found ${recommendations.length} cost recommendation(s)`);

				for (const rec of recommendations) {
					allRecommendations.push({
						subscriptionId: subscription.subscriptionId,
						subscriptionName: subscription.displayName,
						category: rec.properties.category || '',
						impact: rec.properties.impact || '',
						impactedResource: rec.properties.impactedValue || '',
						problem: rec.properties.shortDescription?.problem || '',
						solution: rec.properties.shortDescription?.solution || '',
						potentialBenefits: rec.properties.potentialBenefits || '',
						lastUpdated: rec.properties.lastUpdated || '',
						learnMoreLink: rec.properties.learnMoreLink || '',
					});
				}
			} catch (error) {
				console.error(
					`  Error fetching recommendations for subscription ${subscription.subscriptionId}:`,
					error instanceof Error ? error.message : error,
				);
			}
		}

		return allRecommendations;
	}

	async generateCsvReport(): Promise<void> {
		console.log('Azure Advisor Cost Recommendations Report Generator');
		console.log('====================================================\n');

		try {
			const recommendations = await this.getAllCostRecommendations();

			console.log(`\nTotal cost recommendations found: ${recommendations.length}`);

			if (recommendations.length === 0) {
				console.log('No cost recommendations found. CSV report will not be generated.');
			}

			const csv = generateCsv(recommendations);
			const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
			const filename = `azure-advisor-cost-recommendations-${timestamp}.csv`;
			const outputDir = path.resolve(process.cwd(), 'output');

			// Create output directory if it doesn't exist
			if (!fs.existsSync(outputDir)) {
				fs.mkdirSync(outputDir, { recursive: true });
			}

			const outputPath = path.join(outputDir, filename);
			fs.writeFileSync(outputPath, csv, 'utf-8');
			console.log(`\nCSV report saved to: ${outputPath}`);
		} catch (error) {
			console.error('Error:', error instanceof Error ? error.message : error);
			throw error;
		}
	}
}
