import { GoogleAuth } from 'google-auth-library';
import fs from 'fs';
import fetch from 'node-fetch';
import path from 'path';

const PROJECT_ID = 'project-470eec4a-ef6b-4839-8ed';
const LOCATION = 'us-central1';
const MODEL = 'imagen-3.0-capability-001';
const IMAGE_PATH = '/Users/shabnamghadar/Downloads/IMG_3123.jpg';

async function runTest(testName, body) {
    const auth = new GoogleAuth({
        scopes: ['https://www.googleapis.com/auth/cloud-platform']
    });

    const client = await auth.getClient();
    const accessToken = await client.getAccessToken();
    const url = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${MODEL}:predict`;

    console.log(`\n--- Running Test: ${testName} ---`);
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken.token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();
        if (!response.ok) {
            return { testName, status: 'FAIL', code: response.status, error: data };
        }
        return { testName, status: 'SUCCESS', predictions: data.predictions ? data.predictions.length : 0 };
    } catch (error) {
        return { testName, status: 'ERROR', error: error.message };
    }
}

async function startTestSuite() {
    const base64Image = fs.readFileSync(IMAGE_PATH).toString('base64');
    const results = [];

    // Test 3: Dress Edit (Inpainting) - Corrected Structure
    const dressBody = {
        instances: [{
            prompt: "wearing a beautiful pink silk dress in image [0]",
            referenceImages: [{
                referenceId: 0,
                referenceType: "REFERENCE_TYPE_RAW",
                referenceImage: { bytesBase64Encoded: base64Image, mimeType: "image/jpeg" }
            }],
            mask: {
                bytesBase64Encoded: base64Image, // Flattened structure
                mimeType: "image/jpeg"
            }
        }],
        parameters: {
            editMode: "EDIT_MODE_INPAINT_INSERTION",
            sampleCount: 1,
            personGeneration: "allow_all"
        }
    };
    results.push(await runTest("Dress Edit (Flattened Mask)", dressBody));

    console.log("\n--- FINAL TEST RESULTS ---");
    console.table(results);
    fs.writeFileSync('unit-test-results.json', JSON.stringify(results, null, 2));
}

startTestSuite();
