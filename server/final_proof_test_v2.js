import { GoogleAuth } from 'google-auth-library';
import fs from 'fs';
import fetch from 'node-fetch';

const PROJECT_ID = 'project-470eec4a-ef6b-4839-8ed';
const LOCATION = 'us-central1';
const MODEL = 'imagen-3.0-capability-001';
const IMAGE_PATH = '/Users/shabnamghadar/Downloads/IMG_3123.jpg';

async function generateCartoon() {
  const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
  const client = await auth.getClient();
  const accessToken = await client.getAccessToken();
  const url = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${MODEL}:predict`;

  const base64Image = fs.readFileSync(IMAGE_PATH).toString('base64');

  const body = {
    instances: [{
      // Using an "Instruct" style prompt
      prompt: "Transform image [0] into a beautiful, high-quality 3D Disney-style Pixar cartoon. The person should have large expressive eyes and a cute smile. 3D rendered, vibrant colors, clean lighting.",
      referenceImages: [{
        referenceId: 0,
        referenceType: "REFERENCE_TYPE_RAW",
        referenceImage: { bytesBase64Encoded: base64Image, mimeType: "image/jpeg" }
      }]
    }],
    parameters: { 
      editMode: "EDIT_MODE_DEFAULT", 
      sampleCount: 1, 
      personGeneration: "allow_all"
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const data = await response.json();
  if (response.ok && data.predictions) {
    const output = data.predictions[0].bytesBase64Encoded;
    const outputPath = '/Users/shabnamghadar/dev/repos/dress_melody/tests/CARTOON_SUCCESS.png';
    fs.writeFileSync(outputPath, Buffer.from(output, 'base64'));
    
    const result = {
        testName: "Cartoon Transformation",
        prompt: body.instances[0].prompt,
        status: "SUCCESS",
        outputPath: outputPath
    };
    fs.writeFileSync('/Users/shabnamghadar/dev/repos/dress_melody/tests/unit-test-results.json', JSON.stringify(result, null, 2));
    console.log("SUCCESS! Saved to " + outputPath);
  } else {
    console.log("FAILED:", JSON.stringify(data, null, 2));
  }
}
generateCartoon();
