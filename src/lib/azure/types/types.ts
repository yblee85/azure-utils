// Types for Azure API responses
interface Subscription {
	id: string;
	subscriptionId: string;
	displayName: string;
	state: string;
}

interface SubscriptionListResult {
	value: Subscription[];
	nextLink?: string;
}

interface ShortDescription {
	problem?: string;
	solution?: string;
}

interface ResourceMetadata {
	resourceId?: string;
	source?: string;
	singular?: string;
	plural?: string;
}

interface RecommendationProperties {
	category?: string;
	impact?: string;
	impactedField?: string;
	impactedValue?: string;
	lastUpdated?: string;
	shortDescription?: ShortDescription;
	description?: string;
	label?: string;
	learnMoreLink?: string;
	potentialBenefits?: string;
	resourceMetadata?: ResourceMetadata;
	extendedProperties?: Record<string, string>;
}

interface Recommendation {
	id: string;
	name: string;
	type: string;
	properties: RecommendationProperties;
}

interface RecommendationListResult {
	value: Recommendation[];
	nextLink?: string;
}

interface CsvRecommendation {
	subscriptionId: string;
	subscriptionName: string;
	category: string;
	impact: string;
	impactedResource: string;
	problem: string;
	solution: string;
	potentialBenefits: string;
	lastUpdated: string;
	learnMoreLink: string;
}

export {
	Subscription,
	SubscriptionListResult,
	ShortDescription,
	ResourceMetadata,
	RecommendationProperties,
	Recommendation,
	RecommendationListResult,
	CsvRecommendation,
};
