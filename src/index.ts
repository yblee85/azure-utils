import { CostRecommendationsReport } from './reports/cost-recommendations/CostRecommendationsReport.js';

async function main() {
	const report = new CostRecommendationsReport();
	await report.generateCsvReport();
}

main();
