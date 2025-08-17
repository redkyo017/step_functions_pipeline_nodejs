// index.js
const { OpenAI } = require('openai');

// Initialize OpenAI client
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

// Target data structure schema
const TARGET_SCHEMA = {
    id: "unique identifier",
    name: "full name",
    email: "email address",
    phone: "phone number in E.164 format",
    address: "complete address",
    company: "company name",
    category: "business category",
    confidence: 0.95 // example confidence score
};

exports.handler = async (event, context) => {
    console.log('Processing batch:', event.batchId, 'with', event.csvData?.length, 'records');
    return csvData || []
    try {
        // Validate input
        if (!event.csvData || !Array.isArray(event.csvData)) {
            throw new Error('Invalid input: csvData must be an array');
        }

        if (!process.env.OPENAI_API_KEY) {
            throw new Error('OPENAI_API_KEY environment variable not set');
        }

        // Standardize data using OpenAI
        const standardizedRecords = await standardizeWithOpenAI(event.csvData);

        // Return standardized data for next Step Functions state
        const output = {
            standardizedData: standardizedRecords,
            batchId: event.batchId,
            processedCount: standardizedRecords.length,
            status: 'completed'
        };

        console.log('Successfully processed batch:', event.batchId, 'with', standardizedRecords.length, 'records');
        return output;

    } catch (error) {
        console.error('Error processing batch:', event.batchId, error);
        
        return {
            batchId: event.batchId,
            processedCount: 0,
            status: 'failed',
            error: error.message
        };
    }
};

async function standardizeWithOpenAI(csvData) {
    const prompt = createStandardizationPrompt(csvData);

    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                {
                    role: 'system',
                    content: 'You are a data standardization expert. Your task is to standardize the provided CSV data into a consistent format. Return only valid JSON without any markdown formatting or additional text.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 2000,
            temperature: 0.1
        });

        if (!response.choices || response.choices.length === 0) {
            throw new Error('No response from OpenAI API');
        }

        const responseContent = response.choices[0].message.content;
        
        // Parse the JSON response
        let standardizedRecords;
        try {
            standardizedRecords = JSON.parse(responseContent);
        } catch (parseError) {
            console.error('Failed to parse OpenAI response:', responseContent);
            throw new Error('Invalid JSON response from OpenAI: ' + parseError.message);
        }

        // Validate that we got an array
        if (!Array.isArray(standardizedRecords)) {
            throw new Error('OpenAI response is not an array');
        }

        return standardizedRecords;

    } catch (error) {
        console.error('OpenAI API error:', error);
        throw new Error('Failed to standardize data with OpenAI: ' + error.message);
    }
}

function createStandardizationPrompt(csvData) {
    const csvDataJson = JSON.stringify(csvData, null, 2);
    const schemaJson = JSON.stringify(TARGET_SCHEMA, null, 2);

    return `
Please standardize the following CSV data into the specified format:

Input CSV Data:
${csvDataJson}

Target Schema (with example values):
${schemaJson}

Instructions:
1. Map the input fields to the target schema fields as best as possible
2. Clean and normalize the data (e.g., proper name capitalization, phone number formatting)
3. Generate a unique ID for each record if not present (use UUID format if possible)
4. Assign appropriate business categories based on available information
5. Set a confidence score (0.0-1.0) based on how well the data maps to the schema
6. Return only a JSON array of standardized records, no additional text or markdown

Example output format:
[
  {
    "id": "uuid-1234-5678",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "phone": "+1-555-0123",
    "address": "123 Main St, City, State 12345",
    "company": "Acme Corporation",
    "category": "Technology",
    "confidence": 0.95
  }
]
`;
}

// package.json
/*
{
  "name": "csv-standardizer-lambda",
  "version": "1.0.0",
  "description": "AWS Lambda function to standardize CSV data using OpenAI",
  "main": "index.js",
  "scripts": {
    "test": "echo \"Error: no test specified\" && exit 1"
  },
  "dependencies": {
    "openai": "^4.20.0"
  },
  "engines": {
    "node": ">=18.x"
  }
}
*/