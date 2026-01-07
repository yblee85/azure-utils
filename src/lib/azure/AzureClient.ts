import { DefaultAzureCredential } from '@azure/identity';
import {
	Subscription,
	SubscriptionListResult,
	Recommendation,
	RecommendationListResult,
	CsvRecommendation,
} from './types/types.js';

// Azure REST API base URL
const AZURE_MANAGEMENT_URL = 'https://management.azure.com';
const ADVISOR_API_VERSION = '2025-01-01';
const SUBSCRIPTIONS_API_VERSION = '2022-12-01';

export class AzureClient {
	private credential: DefaultAzureCredential;

	constructor() {
		this.credential = new DefaultAzureCredential();
	}

	private async getAccessToken(): Promise<string> {
		const tokenResponse = await this.credential.getToken('https://management.azure.com/.default');
		if (!tokenResponse) {
			throw new Error('Failed to get access token');
		}
		return tokenResponse.token;
	}

	private async fetchWithAuth<T>(url: string): Promise<T> {
		const token = await this.getAccessToken();
		const response = await fetch(url, {
			headers: {
				Authorization: `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`API request failed: ${response.status} ${response.statusText} - ${errorText}`);
		}

		return response.json() as Promise<T>;
	}

	async listSubscriptions(): Promise<Subscription[]> {
		const subscriptions: Subscription[] = [];
		let url: string | undefined = `${AZURE_MANAGEMENT_URL}/subscriptions?api-version=${SUBSCRIPTIONS_API_VERSION}`;

		console.log('Fetching subscriptions...');

		while (url) {
			const result: SubscriptionListResult = await this.fetchWithAuth<SubscriptionListResult>(url);
			subscriptions.push(...result.value);
			url = result.nextLink;
		}

		console.log(`Found ${subscriptions.length} subscription(s)`);
		return subscriptions;
	}

	async listCostRecommendations(subscriptionId: string): Promise<Recommendation[]> {
		const recommendations: Recommendation[] = [];
		// Filter for Cost category only
		const filter = encodeURIComponent("Category eq 'Cost'");
		let url: string | undefined =
			`${AZURE_MANAGEMENT_URL}/subscriptions/${subscriptionId}/providers/Microsoft.Advisor/recommendations?api-version=${ADVISOR_API_VERSION}&$filter=${filter}`;

		while (url) {
			const result: RecommendationListResult = await this.fetchWithAuth<RecommendationListResult>(url);
			recommendations.push(...result.value);
			url = result.nextLink;
		}

		return recommendations;
	}

	// async getAllCostRecommendations(): Promise<CsvRecommendation[]> {
	// 	const subscriptions = await this.listSubscriptions();
	// 	const allRecommendations: CsvRecommendation[] = [];

	// 	for (const subscription of subscriptions) {
	// 		// Only process enabled subscriptions
	// 		if (subscription.state !== 'Enabled') {
	// 			console.log(
	// 				`Skipping subscription "${subscription.displayName}" (${subscription.subscriptionId}) - State: ${subscription.state}`,
	// 			);
	// 			continue;
	// 		}

	// 		console.log(
	// 			`Fetching cost recommendations for subscription: ${subscription.displayName} (${subscription.subscriptionId})`,
	// 		);

	// 		try {
	// 			const recommendations = await this.listCostRecommendations(subscription.subscriptionId);
	// 			console.log(`  Found ${recommendations.length} cost recommendation(s)`);

	// 			for (const rec of recommendations) {
	// 				allRecommendations.push({
	// 					subscriptionId: subscription.subscriptionId,
	// 					subscriptionName: subscription.displayName,
	// 					category: rec.properties.category || '',
	// 					impact: rec.properties.impact || '',
	// 					impactedResource: rec.properties.impactedValue || '',
	// 					problem: rec.properties.shortDescription?.problem || '',
	// 					solution: rec.properties.shortDescription?.solution || '',
	// 					potentialBenefits: rec.properties.potentialBenefits || '',
	// 					lastUpdated: rec.properties.lastUpdated || '',
	// 					learnMoreLink: rec.properties.learnMoreLink || '',
	// 				});
	// 			}
	// 		} catch (error) {
	// 			console.error(
	// 				`  Error fetching recommendations for subscription ${subscription.subscriptionId}:`,
	// 				error instanceof Error ? error.message : error,
	// 			);
	// 		}
	// 	}

	// 	return allRecommendations;
	// }
}
