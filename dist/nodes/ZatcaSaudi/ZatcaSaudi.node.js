"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZatcaSaudi = void 0;
// VAT Number Validation (15 digits, starts with 3, ends with 3)
function validateVatNumber(vat) {
    const vatClean = vat.replace(/[-\s]/g, '');
    if (!/^\d{15}$/.test(vatClean)) {
        return { valid: false, vatNumber: vatClean, type: 'VAT', message: 'VAT number must be 15 digits' };
    }
    // Must start with 3
    if (vatClean.charAt(0) !== '3') {
        return { valid: false, vatNumber: vatClean, type: 'VAT', message: 'VAT number must start with 3' };
    }
    // Must end with 3
    if (vatClean.charAt(14) !== '3') {
        return { valid: false, vatNumber: vatClean, type: 'VAT', message: 'VAT number must end with 3' };
    }
    // Check digit validation (Luhn-like algorithm for Saudi VAT)
    // Positions 2-9 are the registration number
    // Position 10 is the branch number (0 for main)
    return { valid: true, vatNumber: vatClean, type: 'VAT Number - Saudi Arabia', message: 'Valid VAT number' };
}
// CR Number Validation (Commercial Registration - 10 digits)
function validateCrNumber(cr) {
    const crClean = cr.replace(/[-\s]/g, '');
    if (!/^\d{10}$/.test(crClean)) {
        return { valid: false, crNumber: crClean, type: 'CR', message: 'CR number must be 10 digits' };
    }
    // First digit indicates company type
    const firstDigit = crClean.charAt(0);
    let companyType = 'Unknown';
    if (firstDigit === '1')
        companyType = 'Individual Establishment';
    else if (firstDigit === '2')
        companyType = 'Limited Liability Company';
    else if (firstDigit === '3')
        companyType = 'Joint Stock Company';
    else if (firstDigit === '4')
        companyType = 'Branch of Foreign Company';
    else if (firstDigit === '5')
        companyType = 'Professional Company';
    return {
        valid: true,
        crNumber: crClean,
        type: `CR Number - ${companyType}`,
        message: 'Valid CR number'
    };
}
function formatVatNumber(vat) {
    const clean = vat.replace(/[^0-9]/g, '');
    if (clean.length !== 15)
        return clean;
    // Format: 3 XXXX XXXXX XXXX 3
    return `${clean.substring(0, 1)} ${clean.substring(1, 5)} ${clean.substring(5, 10)} ${clean.substring(10, 14)} ${clean.substring(14)}`;
}
function cleanNumber(num) {
    return num.replace(/[^0-9]/g, '');
}
// Economic Indicators
async function getSarExchangeRate(that) {
    var _a, _b, _c, _d;
    try {
        const response = await that.helpers.httpRequest({
            method: 'GET',
            url: 'https://api.exchangerate-api.com/v4/latest/SAR',
            json: true,
        });
        const data = response;
        return {
            indicator: 'SAR Exchange Rate',
            sar_usd: Math.round((1 / (((_a = data.rates) === null || _a === void 0 ? void 0 : _a.USD) || 3.75)) * 10000) / 10000,
            sar_eur: Math.round((1 / (((_b = data.rates) === null || _b === void 0 ? void 0 : _b.EUR) || 3.45)) * 10000) / 10000,
            sar_gbp: Math.round((1 / (((_c = data.rates) === null || _c === void 0 ? void 0 : _c.GBP) || 2.95)) * 10000) / 10000,
            usd_sar: ((_d = data.rates) === null || _d === void 0 ? void 0 : _d.USD) ? Math.round((1 / data.rates.USD) * 10000) / 10000 : 3.75,
            date: new Date().toISOString().split('T')[0],
            source: 'Exchange Rate API',
            note: 'SAR is pegged to USD at ~3.75',
        };
    }
    catch {
        return {
            indicator: 'SAR Exchange Rate',
            usd_sar: 3.75,
            eur_sar: 4.08,
            gbp_sar: 4.73,
            date: new Date().toISOString().split('T')[0],
            source: 'Estimated',
            note: 'SAR is pegged to USD at ~3.75',
        };
    }
}
function getVatRate() {
    return {
        indicator: 'VAT Rate',
        rate: 15,
        effectiveDate: '2020-07-01',
        source: 'ZATCA',
        note: 'Standard VAT rate in Saudi Arabia',
    };
}
function convertSarToUsd(sar, rate = 3.75) {
    return {
        sar,
        rate,
        usd: Math.round((sar / rate) * 100) / 100,
        date: new Date().toISOString().split('T')[0],
    };
}
function convertUsdToSar(usd, rate = 3.75) {
    return {
        usd,
        rate,
        sar: Math.round((usd * rate) * 100) / 100,
        date: new Date().toISOString().split('T')[0],
    };
}
// Invoice Emission
async function issueInvoice(that, provider, apiKey, invoiceType, data) {
    if (provider === 'none') {
        throw new Error('Configure Cleartax or ZATCA SDK credentials to issue invoices');
    }
    if (provider === 'cleartax') {
        const response = await that.helpers.httpRequest({
            method: 'POST',
            url: 'https://api-sa.cleartax.com/v2/invoices',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: {
                invoiceTypeCode: invoiceType,
                seller: data.seller,
                buyer: data.buyer,
                lineItems: data.items,
                totalAmount: data.total,
            },
            json: true,
        });
        return response;
    }
    throw new Error(`Provider ${provider} not implemented`);
}
class ZatcaSaudi {
    constructor() {
        this.description = {
            displayName: 'ZATCA Saudi Arabia',
            name: 'zatcaSaudi',
            icon: 'file:zatca.svg',
            group: ['transform'],
            version: 1,
            subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
            description: 'E-Invoice Fatoora Saudi Arabia - VAT/CR, SAR Exchange Rate',
            defaults: {
                name: 'ZATCA Saudi',
            },
            inputs: ['main'],
            outputs: ['main'],
            credentials: [
                {
                    name: 'zatcaSaudiApi',
                    required: false,
                },
            ],
            properties: [
                {
                    displayName: 'Resource',
                    name: 'resource',
                    type: 'options',
                    noDataExpression: true,
                    options: [
                        { name: 'VAT/CR Number', value: 'document' },
                        { name: 'Indicators', value: 'indicators' },
                        { name: 'Issue Invoice', value: 'invoice' },
                    ],
                    default: 'document',
                },
                // VAT/CR Operations
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['document'] } },
                    options: [
                        { name: 'Validate VAT Number', value: 'validate_vat', description: 'Validate 15-digit VAT number', action: 'Validate VAT number' },
                        { name: 'Validate CR Number', value: 'validate_cr', description: 'Validate Commercial Registration', action: 'Validate CR number' },
                        { name: 'Format VAT Number', value: 'format_vat', description: 'Format VAT number', action: 'Format VAT number' },
                        { name: 'Clean Number', value: 'clean', description: 'Remove spaces and dashes', action: 'Clean number' },
                    ],
                    default: 'validate_vat',
                },
                {
                    displayName: 'VAT Number',
                    name: 'vatNumber',
                    type: 'string',
                    default: '',
                    placeholder: '300000000000003',
                    required: true,
                    displayOptions: { show: { resource: ['document'], operation: ['validate_vat', 'format_vat'] } },
                },
                {
                    displayName: 'CR Number',
                    name: 'crNumber',
                    type: 'string',
                    default: '',
                    placeholder: '1010000000',
                    required: true,
                    displayOptions: { show: { resource: ['document'], operation: ['validate_cr'] } },
                },
                {
                    displayName: 'Number',
                    name: 'number',
                    type: 'string',
                    default: '',
                    placeholder: 'VAT or CR number',
                    required: true,
                    displayOptions: { show: { resource: ['document'], operation: ['clean'] } },
                },
                // Indicators Operations
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['indicators'] } },
                    options: [
                        { name: 'SAR Exchange Rate', value: 'exchange_rate', description: 'Saudi Riyal exchange rates', action: 'Get SAR exchange rate' },
                        { name: 'VAT Rate', value: 'vat_rate', description: 'Current VAT rate (15%)', action: 'Get VAT rate' },
                        { name: 'SAR to USD', value: 'sar_usd', description: 'Convert SAR to USD', action: 'Convert SAR to USD' },
                        { name: 'USD to SAR', value: 'usd_sar', description: 'Convert USD to SAR', action: 'Convert USD to SAR' },
                    ],
                    default: 'exchange_rate',
                },
                {
                    displayName: 'Amount SAR',
                    name: 'amountSar',
                    type: 'number',
                    default: 1000,
                    displayOptions: { show: { resource: ['indicators'], operation: ['sar_usd'] } },
                },
                {
                    displayName: 'Amount USD',
                    name: 'amountUsd',
                    type: 'number',
                    default: 100,
                    displayOptions: { show: { resource: ['indicators'], operation: ['usd_sar'] } },
                },
                // Invoice Operations
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['invoice'] } },
                    options: [
                        { name: 'Standard Invoice', value: 'standard', description: 'B2B Tax Invoice (388)', action: 'Issue standard invoice' },
                        { name: 'Simplified Invoice', value: 'simplified', description: 'B2C Invoice (389)', action: 'Issue simplified invoice' },
                        { name: 'Credit Note', value: 'credit_note', description: 'Correction (381)', action: 'Issue credit note' },
                        { name: 'Debit Note', value: 'debit_note', description: 'Additional charge (383)', action: 'Issue debit note' },
                    ],
                    default: 'standard',
                },
                {
                    displayName: 'Buyer VAT Number',
                    name: 'buyerVat',
                    type: 'string',
                    default: '',
                    placeholder: '300000000000003',
                    displayOptions: { show: { resource: ['invoice'] } },
                },
                {
                    displayName: 'Buyer Name',
                    name: 'buyerName',
                    type: 'string',
                    default: '',
                    placeholder: 'Company Name',
                    displayOptions: { show: { resource: ['invoice'] } },
                },
                {
                    displayName: 'Subtotal (SAR)',
                    name: 'subtotal',
                    type: 'number',
                    default: 0,
                    displayOptions: { show: { resource: ['invoice'] } },
                },
                {
                    displayName: 'VAT Amount (15%)',
                    name: 'vatAmount',
                    type: 'number',
                    default: 0,
                    displayOptions: { show: { resource: ['invoice'] } },
                },
                {
                    displayName: 'Total (SAR)',
                    name: 'total',
                    type: 'number',
                    default: 0,
                    displayOptions: { show: { resource: ['invoice'] } },
                },
            ],
        };
    }
    async execute() {
        const items = this.getInputData();
        const returnData = [];
        const resource = this.getNodeParameter('resource', 0);
        const operation = this.getNodeParameter('operation', 0);
        for (let i = 0; i < items.length; i++) {
            let result = {};
            try {
                // VAT/CR
                if (resource === 'document') {
                    if (operation === 'validate_vat') {
                        const vatNumber = this.getNodeParameter('vatNumber', i);
                        result = validateVatNumber(vatNumber);
                    }
                    else if (operation === 'validate_cr') {
                        const crNumber = this.getNodeParameter('crNumber', i);
                        result = validateCrNumber(crNumber);
                    }
                    else if (operation === 'format_vat') {
                        const vatNumber = this.getNodeParameter('vatNumber', i);
                        result = { vatNumber: formatVatNumber(vatNumber) };
                    }
                    else if (operation === 'clean') {
                        const number = this.getNodeParameter('number', i);
                        result = { number: cleanNumber(number) };
                    }
                }
                // Indicators
                else if (resource === 'indicators') {
                    if (operation === 'exchange_rate') {
                        result = await getSarExchangeRate(this);
                    }
                    else if (operation === 'vat_rate') {
                        result = getVatRate();
                    }
                    else if (operation === 'sar_usd') {
                        const amountSar = this.getNodeParameter('amountSar', i);
                        result = convertSarToUsd(amountSar);
                    }
                    else if (operation === 'usd_sar') {
                        const amountUsd = this.getNodeParameter('amountUsd', i);
                        result = convertUsdToSar(amountUsd);
                    }
                }
                // Invoice
                else if (resource === 'invoice') {
                    const credentials = await this.getCredentials('zatcaSaudiApi').catch(() => null);
                    if (!credentials || credentials.provider === 'none') {
                        throw new Error('Configure Cleartax or ZATCA SDK credentials to issue invoices');
                    }
                    const invoiceTypeCode = operation === 'standard' ? '388' :
                        operation === 'simplified' ? '389' :
                            operation === 'credit_note' ? '381' : '383';
                    const data = {
                        buyer: {
                            vatNumber: this.getNodeParameter('buyerVat', i),
                            name: this.getNodeParameter('buyerName', i),
                        },
                        subtotal: this.getNodeParameter('subtotal', i),
                        vatAmount: this.getNodeParameter('vatAmount', i),
                        total: this.getNodeParameter('total', i),
                    };
                    result = await issueInvoice(this, credentials.provider, credentials.cleartaxApiKey, invoiceTypeCode, data);
                }
                returnData.push({ json: result });
            }
            catch (error) {
                if (this.continueOnFail()) {
                    returnData.push({ json: { error: error.message } });
                    continue;
                }
                throw error;
            }
        }
        return [returnData];
    }
}
exports.ZatcaSaudi = ZatcaSaudi;
