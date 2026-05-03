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

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${accessToken.token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await response.json();
        if (!response.ok) return { testName, status: 'FAIL', code: response.status, message: data.error?.message || JSON.stringify(data) };
        return { testName, status: 'SUCCESS' };
    } catch (error) {
        return { testName, status: 'ERROR', message: error.message };
    }
}

async function start() {
    const base64Image = fs.readFileSync(IMAGE_PATH).toString('base64');
    const img = { bytesBase64Encoded: base64Image, mimeType: "image/jpeg" };
    const results = [];

    // Variation 1: Standard Inpainting structure
    results.push(await runTest("Var 1: Standard", {
        instances: [{ prompt: "pink dress", image: img, mask: { image: img } }],
        parameters: { editMode: "EDIT_MODE_INPAINT_INSERTION", sampleCount: 1 }
    }));

    // Variation 2: referenceImages + mask
    results.push(await runTest("Var 2: RefImages + Mask", {
        instances: [{ prompt: "pink dress in image [0]", referenceImages: [{ referenceId: 0, referenceType: "REFERENCE_TYPE_RAW", referenceImage: img }], mask: { image: img } }],
        parameters: { editMode: "EDIT_MODE_INPAINT_INSERTION", sampleCount: 1 }
    }));

    // Variation 3: maskImage field
    results.push(await runTest("Var 3: maskImage field", {
        instances: [{ prompt: "pink dress", image: img, maskImage: img }],
        parameters: { editMode: "EDIT_MODE_INPAINT_INSERTION", sampleCount: 1 }
    }));

    // Variation 4: Flattened mask field
    results.push(await runTest("Var 4: Flattened mask", {
        instances: [{ prompt: "pink dress", image: img, mask: img }],
        parameters: { editMode: "EDIT_MODE_INPAINT_INSERTION", sampleCount: 1 }
    }));

    // Variation 5: editMode: "inpainting-insert" + Standard
    results.push(await runTest("Var 5: inpainting-insert", {
        instances: [{ prompt: "pink dress", image: img, mask: { image: img } }],
        parameters: { editMode: "inpainting-insert", sampleCount: 1 }
    }));

    console.table(results);
}
start();
