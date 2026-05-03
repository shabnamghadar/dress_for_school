import { GoogleAuth } from 'google-auth-library';
import fs from 'fs';
import fetch from 'node-fetch';

const PROJECT_ID = 'project-470eec4a-ef6b-4839-8ed';
const LOCATION = 'us-central1';
const MODEL = 'imagen-3.0-capability-001';
const IMAGE_PATH = '/Users/shabnamghadar/Downloads/IMG_3123.jpg';

async function runTest(testName, body) {
    const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
    const client = await auth.getClient();
    const accessToken = await client.getAccessToken();
    const url = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${MODEL}:predict`;

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    const data = await response.json();
    return { testName, status: response.ok ? 'SUCCESS' : 'FAIL', message: data.error?.message || JSON.stringify(data) };
}

async function start() {
    const base64Image = fs.readFileSync(IMAGE_PATH).toString('base64');
    const img = { bytesBase64Encoded: base64Image, mimeType: "image/jpeg" };
    
    // Var 10: Nested editConfig
    const res = await runTest("Var 10: Nested editConfig", {
        instances: [{
            prompt: "wearing a pink dress",
            image: img,
            mask: { image: img }
        }],
        parameters: { 
            editConfig: {
                editMode: "EDIT_MODE_INPAINT_INSERTION"
            },
            sampleCount: 1 
        }
    });

    console.table([res]);
}
start();
