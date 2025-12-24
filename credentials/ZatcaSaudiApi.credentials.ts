import {
	ICredentialType,
	INodeProperties,
	ICredentialTestRequest,
} from 'n8n-workflow';

export class ZatcaSaudiApi implements ICredentialType {
	name = 'zatcaSaudiApi';
	displayName = 'ZATCA Saudi Arabia / E-Invoice Fatoora';
	documentationUrl = 'https://cleartax.com/sa/docs';
	properties: INodeProperties[] = [
		{
			displayName: 'Invoice Provider',
			name: 'provider',
			type: 'options',
			options: [
				{ name: 'Cleartax', value: 'cleartax' },
				{ name: 'ZATCA SDK (Direct)', value: 'zatca_sdk' },
				{ name: 'Local Functions Only (no issuance)', value: 'none' },
			],
			default: 'none',
		},
		{
			displayName: 'Cleartax API Key',
			name: 'cleartaxApiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			displayOptions: { show: { provider: ['cleartax'] } },
		},
		{
			displayName: 'Cleartax Environment',
			name: 'cleartaxEnvironment',
			type: 'options',
			options: [
				{ name: 'Sandbox', value: 'sandbox' },
				{ name: 'Production', value: 'production' },
			],
			default: 'sandbox',
			displayOptions: { show: { provider: ['cleartax'] } },
		},
		{
			displayName: 'ZATCA Username (OTP)',
			name: 'zatcaUsername',
			type: 'string',
			default: '',
			displayOptions: { show: { provider: ['zatca_sdk'] } },
		},
		{
			displayName: 'ZATCA Secret',
			name: 'zatcaSecret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			displayOptions: { show: { provider: ['zatca_sdk'] } },
		},
		{
			displayName: 'Seller VAT Number',
			name: 'sellerVat',
			type: 'string',
			default: '',
			placeholder: '300000000000003',
			displayOptions: { hide: { provider: ['none'] } },
		},
	];

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.exchangerate-api.com',
			url: '/v4/latest/SAR',
			method: 'GET',
		},
	};
}